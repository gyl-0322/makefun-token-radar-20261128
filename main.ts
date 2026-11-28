import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildBoard,validateBoard} from './dashboard/model.js';
import {buildDossier} from './vendor/makefun-board.ts';
const option=(name,fallback)=>{const i=process.argv.indexOf(name);return i<0?fallback:process.argv[i+1];};
const root=dirname(fileURLToPath(import.meta.url));
const input=option('--input','/input/snapshot.json');
const out=option('--output','/output');
const snapshot=JSON.parse(readFileSync(input,'utf8'));
const board=buildBoard(snapshot);
validateBoard(board,snapshot);
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'board.json'),JSON.stringify(board)+'\n');
writeFileSync(join(out,'data.js'),'window.RADAR='+JSON.stringify(board).replaceAll('<','\\u003c')+';\n');
cpSync(join(root,'dashboard'),join(out,'dashboard'),{recursive:true});
if(process.argv.includes('--preview')) {console.log('Preview generated');}
else {
  if(!existsSync(join(root,'screenshots/1-board.png')))throw Error('Capture the real dashboard before packaging');
  cpSync(join(root,'screenshots'),join(out,'screenshots'),{recursive:true});
  writeFileSync(join(out,'dossier.json'),buildDossier(out,{text_max_bytes:65536,screenshots:{max:4,max_bytes:524288},dashboard:{max_files:400,max_bytes:4194304}}));
  console.log(JSON.stringify({rows:board.rows.length,watchlist:board.watchlist.length,peers:board.peer_count}));
}
