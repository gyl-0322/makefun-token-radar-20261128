import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBoard,tokenStatus,peerModel,valueProtocol} from '../dashboard/model.js';
const p=(slug,extra={})=>({slug,name:slug,category:'Lending',chains:['Example'],tvl_usd:10000000,change_7d:null,mcap_usd:null,listed_at:null,symbol:null,gecko_id:null,...extra});
const snapshot={as_of:'2026-11-14',watchlist:['research'],protocols:[p('research'),p('peer',{symbol:'P',mcap_usd:20000000}),p('lower',{tvl_usd:5000000})]};
test('deterministic unique ranking, watchlist retained, richer TVL scales value',()=>{const a=buildBoard(snapshot),b=buildBoard(snapshot);assert.deepEqual(a,b);assert.deepEqual(a.rows.map(r=>r.rank),[1,2,3]);assert.ok(a.rows.find(r=>r.slug==='research').watchlist);assert.ok(a.rows.find(r=>r.slug==='research').implied_value_usd>a.rows.find(r=>r.slug==='lower').implied_value_usd);});
test('nulls stay unknown and scenarios contain central value',()=>{const b=buildBoard(snapshot);for(const r of b.rows){assert.equal(r.growth,null);assert.equal(r.age_days,null);assert.ok(r.low<=r.implied_value_usd&&r.high>=r.implied_value_usd);assert.ok(r.farm_steps.length>=3);assert.ok(r.farm_steps.every(s=>s.length>=20&&s.length<=600));}});
test('mcap or identifiers prevent tokenless classification',()=>{assert.equal(tokenStatus(p('x',{mcap_usd:1})),'Recorded token');assert.equal(tokenStatus(p('Wrapped asset')),'Product / review');});
test('extreme growth is bounded and sparse categories shrink',()=>{const peers=peerModel(snapshot.protocols);const a=valueProtocol(p('x',{change_7d:1e12}),snapshot,peers);const b=valueProtocol(p('x',{change_7d:-1e12}),snapshot,peers);assert.ok(a.momentum<=1.18);assert.ok(b.momentum>=0.82);assert.ok(a.shrink_weight<0.2);});
