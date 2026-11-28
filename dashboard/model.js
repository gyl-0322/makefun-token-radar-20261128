// Snapshot-only relative valuation. Ratios estimate circulating market capitalization,
// not FDV, an airdrop allocation, token existence, or a launch probability.
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export function quantile(values, q) {
  const a = values.toSorted((x,y)=>x-y);
  if (!a.length) return null;
  const i=(a.length-1)*q, j=Math.floor(i);
  return a[j]+(a[Math.ceil(i)]-a[j])*(i-j);
}
export function tokenStatus(p) {
  if (p.symbol || p.gecko_id || p.mcap_usd > 0) return 'Recorded token';
  const excluded=['Bridge','Canonical Bridge','Cross Chain Bridge','Liquid Staking','Liquid Restaking','Restaked BTC','CEX','Stablecoin Wrapper'];
  if (excluded.includes(p.category) || /\b(wrapped|staked|staking)\b/i.test(p.name) || /\s(v?\d+(\.\d+)?)$/i.test(p.name)) return 'Product / review';
  return 'No token recorded';
}
export function peerModel(protocols) {
  const peers=protocols.filter(p=>p.mcap_usd>0 && p.tvl_usd>0);
  const ratio=p=>clamp(p.mcap_usd/p.tvl_usd,0.02,8);
  const logs=peers.map(p=>Math.log(ratio(p)));
  const global=quantile(logs,0.5)??Math.log(0.5);
  const categories=new Map();
  for(const p of peers){const a=categories.get(p.category)??[];a.push(Math.log(ratio(p)));categories.set(p.category,a);}
  return {peers:peers.length,global,logs,categories};
}
export function valueProtocol(p, snapshot, peers) {
  const samples=peers.categories.get(p.category)??[];
  const weight=samples.length/(samples.length+8);
  const local=quantile(samples,0.5)??peers.global;
  const multiple=Math.exp(weight*local+(1-weight)*peers.global);
  const age=p.listed_at?Math.max(0,(Date.parse(snapshot.as_of)-Date.parse(p.listed_at))/86400000):null;
  const days=Number.isFinite(age)?age:null;
  const growth=Number.isFinite(p.change_7d)?p.change_7d:null;
  // Compress a single noisy growth week; never compound it into a yearly forecast.
  const momentum=1+0.18*Math.tanh((growth??0)/25);
  // Tracking age is a durability proxy, not a founding date or tokenless duration.
  const maturity=days===null?0.85:0.72+0.28*(1-Math.exp(-days/365));
  const base=p.tvl_usd*multiple*momentum*maturity;
  const dispersion=Math.max(0.45,((quantile(samples.length>=4?samples:peers.logs,0.75)??peers.global)-(quantile(samples.length>=4?samples:peers.logs,0.25)??peers.global))/2);
  const missing=(days===null?0.2:0)+(growth===null?0.15:0);
  const uncertainty=dispersion+(1-weight)*0.35+missing;
  return {implied_value_usd:Math.max(1,Math.round(base)),low:Math.max(1,Math.round(base*Math.exp(-uncertainty))),high:Math.max(1,Math.round(base*Math.exp(uncertainty))),multiple,peer_count:samples.length,shrink_weight:weight,momentum,maturity,age_days:days,growth,confidence: samples.length>=8&&days!==null&&growth!==null?'Medium':'Low'};
}
export function farmPlan(p,status) {
  const chain=p.chains?.[0]??'the supported chain';
  const category=p.category??'Unclassified';
  const intro=`Research ${p.name}'s official documentation and verify the ${chain} deployment independently. Spend 20–30 minutes; cost $0. The snapshot contains no verified URL, rewards rules, or eligibility evidence.`;
  if(status==='Recorded token')return [intro,`Review the existing token's emissions, unlocks and current rewards rules for ${p.name}; allow 30 minutes at $0. Do not treat this row as a future token or a confirmed airdrop.`,`Model a small position on paper for 14 days, including fees and exit slippage. Cost $0; pursue no activity until the current program and its risks are independently verified.`];
  if(status==='Product / review')return [intro,`Check whether ${p.name} is a wrapper, bridge, versioned deployment or product of an already-tokenized parent. Allow 30 minutes at $0; exclude from launch hunting if confirmed.`,`Keep a $0 research watch for 30 days. Record official eligibility evidence and exit constraints before considering any funds; no launch or allocation is established by this snapshot.`];
  let activity='model one supported action on paper, documenting its fees and exit route';
  let risk='smart-contract loss and uncertain reward eligibility';
  if(/Lending|CDP|Collateral/.test(category)){activity='simulate supplying $50–$100 of one supported asset without borrowing, and record the withdrawal steps';risk='liquidation if borrowing is later added, oracle failures and contract loss';}
  else if(/Dexs|Liquidity|Derivatives|Options/.test(category)){activity='quote one $20–$50 spot swap and its reverse without executing it; compare fees and price impact';risk='slippage, impermanent loss for LP positions and liquidation for leveraged products';}
  else if(/Yield|Farm|Restak|Staking/.test(category)){activity='simulate a $50–$100 deposit and full redemption, checking lockups and all fees';risk='strategy loss, slashing, lockups and contract failures';}
  else if(/RWA|CeDeFi|Uncollateral/.test(category)){activity='review access, jurisdiction and redemption terms, then simulate a $50 position if eligible';risk='custodian, credit and redemption restrictions';}
  return [intro,`For ${p.name}, ${activity}. Spend 30–45 minutes; the planning exercise costs $0. Any later real activity would require separate approval; capital and gas are not reward estimates.`,`Track ${p.name} weekly for 4 weeks in a research journal ($0, 10 minutes/week). Look for official program terms, genuine usage needs and changes in TVL; avoid repetitive transactions for presumed points.`,`Exit criterion: stop if fees or ${risk} outweigh the use case. For a hypothetical test, cap fees at $5 and capital at the planned amount; airdrop value and launch timing remain unknown.`];
}
export function buildBoard(snapshot) {
  if(!Array.isArray(snapshot.protocols)||!Array.isArray(snapshot.watchlist))throw Error('Invalid snapshot');
  const peers=peerModel(snapshot.protocols), watch=new Set(snapshot.watchlist);
  const rows=snapshot.protocols.map(p=>{const status=tokenStatus(p);return {...p,...valueProtocol(p,snapshot,peers),status,watchlist:watch.has(p.slug),farm_steps:farmPlan(p,status)};});
  rows.sort((a,b)=>b.implied_value_usd-a.implied_value_usd||(a.slug<b.slug?-1:1));
  rows.forEach((r,i)=>r.rank=i+1);
  return {rows,as_of:snapshot.as_of,watchlist:snapshot.watchlist,source:snapshot.source,peer_count:peers.peers,version:'1.0.0'};
}

export function validateBoard(board, snapshot) {
  const slugs=new Set(snapshot.protocols.map(p=>p.slug));
  const seen=new Set();
  if(board.rows.length<100||board.rows.length>4000)throw Error('Board needs 100–4000 rows');
  let last=Infinity;
  for(const [i,r] of board.rows.entries()){
    if(!slugs.has(r.slug)||seen.has(r.slug))throw Error('Unknown or duplicate protocol');
    seen.add(r.slug);
    if(r.rank!==i+1||!Number.isSafeInteger(r.implied_value_usd)||r.implied_value_usd<=0||r.implied_value_usd>1e14||r.implied_value_usd>last)throw Error('Invalid rank or value');
    if(!r.name||!Array.isArray(r.farm_steps)||r.farm_steps.length<3||r.farm_steps.length>12||r.farm_steps.some(s=>s.trim().length<20||s.trim().length>600))throw Error('Invalid farm plan');
    last=r.implied_value_usd;
  }
  if(snapshot.watchlist.some(s=>!seen.has(s)))throw Error('Incomplete watchlist');
  if(new Set(board.rows.map(r=>r.implied_value_usd)).size<2)throw Error('Constant valuation');
}
