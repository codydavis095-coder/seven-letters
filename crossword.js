/* Daily Mini: a 5x5 crossword, one per day, same for everyone. Non-competitive: no timer pressure, no score.
   Loaded after the main game script. Talks to it only through window.SevenLetters (home, screen, zip, dayIndex).
   Puzzles live in crosswords.json. Only add new ones at the end; never reorder (puzzle No. = position). */
(function(){
'use strict';
var STORE='seven-letters-xw-v1';
var SL=window.SevenLetters||{};
var list=null,P=null;           // all puzzles, today's puzzle
var X={day:0,idx:0,sol:[],cells:[],num:[],across:[],down:[],sel:0,dir:'A',wrong:{},rev:{},done:false,revealArm:false};
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function load(){try{return JSON.parse(localStorage.getItem(STORE))||{}}catch(e){return {}}}
function save(o){try{localStorage.setItem(STORE,JSON.stringify(o))}catch(e){}}
function mod(n,m){return ((n%m)+m)%m}
function dayIndex(){if(SL.dayIndex)return SL.dayIndex();var d=new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,11,9))/864e5)}

/* ---------- puzzle model (pure, also used by tests) ---------- */
function analyse(rows){
  var sol=[],num=[],across=[],down=[],n=0,r,c,i;
  for(r=0;r<5;r++)for(c=0;c<5;c++)sol.push(rows[r][c]==='#'?null:rows[r][c]);
  var open=function(r,c){return r>=0&&r<5&&c>=0&&c<5&&sol[r*5+c]!==null};
  for(r=0;r<5;r++)for(c=0;c<5;c++){
    num.push(0);if(!open(r,c))continue;
    var a=!open(r,c-1)&&open(r,c+1)&&open(r,c+2),d=!open(r-1,c)&&open(r+1,c)&&open(r+2,c);
    if(!a&&!d)continue;
    n++;num[r*5+c]=n;
    if(a){var ca=[];for(i=c;open(r,i);i++)ca.push(r*5+i);across.push({n:n,cells:ca,ans:ca.map(function(k){return sol[k]}).join('')})}
    if(d){var cd=[];for(i=r;open(i,c);i++)cd.push(i*5+c);down.push({n:n,cells:cd,ans:cd.map(function(k){return sol[k]}).join('')})}
  }
  return {sol:sol,num:num,across:across,down:down};
}
window.SevenLettersCrossword={analyse:analyse};

/* ---------- UI ---------- */
var CSS=''+
'#xword{gap:10px}'+
'#xword .top .brand{font-size:clamp(26px,8vw,34px)}'+
'#xword .xw-hello{display:flex;align-items:center;gap:10px;margin:-2px 0}'+
'.xw-th{color:#c2410c}'+
'#xword .xw-hello .zip{width:48px;height:48px;margin:0}'+
'#xword .xw-hello .bubble{font-size:13px;padding:6px 12px}'+
'.xw-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:6px;border-radius:18px;background:#2a0f78;width:100%;max-width:min(330px,44vh);margin:0 auto;box-shadow:0 6px 0 rgba(0,0,0,.25)}'+
'.xw-cell{position:relative;aspect-ratio:1;border:0;border-radius:8px;background:#fff;color:var(--tile-ink);font-family:var(--display);font-weight:700;font-size:clamp(20px,min(8vw,4.6vh),34px);text-transform:uppercase;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;touch-action:manipulation;-webkit-user-select:none;user-select:none}'+
'.xw-cell.blk{background:transparent;cursor:default}'+
'.xw-cell.xw-on{background:#e4dbff}'+
'.xw-cell.sel{background:var(--accent);color:var(--on-accent)}'+
'.xw-cell.wrong{color:#d6336c;background-image:linear-gradient(to top right,transparent 46%,#d6336c 47%,#d6336c 53%,transparent 54%)}'+
'.xw-cell.rev{color:#1c7ed6}'+
'.xw-cell .n{position:absolute;left:4px;top:2px;font-family:var(--body);font-size:11px;font-weight:800;line-height:1;color:var(--tile-ink);opacity:.75}'+
'.xw-cell.sel .n{color:var(--on-accent)}'+
'#xword.solved .xw-cell:not(.blk){background:var(--good);color:#0d2a20}'+
'.xw-clue{display:flex;align-items:center;gap:8px;min-height:52px;padding:6px 8px;border-radius:16px;background:#fff;color:var(--tile-ink);box-shadow:0 4px 0 var(--tile-edge)}'+
'.xw-clue button{flex:none;width:36px;height:40px;border:0;border-radius:12px;background:#efe9ff;color:var(--tile-ink);font-size:20px;font-weight:800;cursor:pointer;touch-action:manipulation}'+
'.xw-clue .txt{flex:1;min-width:0;font-weight:700;font-size:16px;line-height:1.25;cursor:pointer}'+
'.xw-clue .txt b{font-family:var(--display);margin-right:6px}'+
'.xw-kb{display:flex;flex-direction:column;gap:6px}'+
'.xw-kb div{display:flex;gap:5px;justify-content:center}'+
'.xw-kb button{flex:1;max-width:40px;height:min(46px,5.6vh);min-height:38px;border:0;border-radius:10px;background:rgba(255,255,255,.92);color:var(--tile-ink);font-family:var(--display);font-weight:700;font-size:19px;padding:0;cursor:pointer;box-shadow:0 3px 0 var(--tile-edge);touch-action:manipulation;-webkit-user-select:none;user-select:none}'+
'.xw-kb button:active{transform:translateY(2px);box-shadow:0 1px 0 var(--tile-edge)}'+
'.xw-kb button.wide{max-width:64px;flex:1.6;font-size:15px}'+
'.xw-tools{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}'+
'.xw-tools .btn{padding:0 6px;font-size:14px}'+
'.xw-msg{min-height:20px;margin:-4px 0;text-align:center;font-family:var(--display);font-weight:700;font-size:17px}'+
'.xw-msg.good{color:var(--good)}.xw-msg.bad{color:var(--bad)}'+
'.xw-done{align-items:center;text-align:center}'+
'.xw-done .big{font-family:var(--display);font-weight:700;font-size:40px;line-height:1;color:var(--accent)}'+
'.xw-lists{display:grid;grid-template-columns:1fr;gap:14px}'+
'.xw-lists h3{font-family:var(--display);font-size:18px;margin:0 0 6px}'+
'.xw-lists ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}'+
'.xw-lists li{padding:6px 10px;border-radius:10px;font-size:15px;cursor:pointer;color:var(--muted)}'+
'.xw-lists li b{color:var(--ink);margin-right:8px;font-family:var(--display)}'+
'.xw-lists li.on{background:var(--panel);color:var(--ink)}'+
'.xw-lists li.ok{text-decoration:line-through;opacity:.6}';

var HTML=''+
'<div class="top"><div><h1 class="brand">Daily<span>/</span>Mini</h1><div class="sub" id="xwSub"></div></div><button class="btn small" id="xwBack" type="button">Home</button></div>'+
'<div class="xw-hello"><div class="zip" id="xwZip" aria-hidden="true"></div><div class="bubble" id="xwSays"></div></div>'+
'<div class="card xw-done" id="xwDone" hidden></div>'+
'<div class="xw-grid" id="xwGrid" role="grid" aria-label="Crossword grid"></div>'+
'<div class="xw-clue" id="xwClue"><button type="button" id="xwPrev" aria-label="Previous clue">‹</button><div class="txt" id="xwClueTxt" role="button" tabindex="0" aria-live="polite"></div><button type="button" id="xwNext" aria-label="Next clue">›</button></div>'+
'<div class="xw-msg" id="xwMsg" aria-live="polite"></div>'+
'<div class="xw-kb" id="xwKb"></div>'+
'<div class="xw-tools" id="xwTools"><button class="btn small" id="xwCheck" type="button">Check</button><button class="btn small" id="xwRevL" type="button">Reveal letter</button><button class="btn small" id="xwRevAll" type="button">Reveal all</button></div>'+
'<div class="xw-lists" id="xwLists"></div>';

function mount(){
  if($('xword'))return;
  var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  var s=document.createElement('section');s.className='screen';s.id='xword';s.hidden=true;s.innerHTML=HTML;
  $('app').appendChild(s);
  var kb='';['qwertyuiop','asdfghjkl','zxcvbnm'].forEach(function(row,i){
    kb+='<div>'+(i===2?'<button type="button" class="wide" data-k="dir" aria-label="Switch across or down">⇄</button>':'')+
      row.split('').map(function(ch){return '<button type="button" data-k="'+ch+'">'+ch.toUpperCase()+'</button>'}).join('')+
      (i===2?'<button type="button" class="wide" data-k="del" aria-label="Delete">⌫</button>':'')+'</div>';
  });
  $('xwKb').innerHTML=kb;
  $('xwKb').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var k=b.dataset.k;
    if(k==='del')back();else if(k==='dir')toggleDir();else type(k)});
  $('xwGrid').addEventListener('click',function(e){var b=e.target.closest('.xw-cell');if(!b||b.classList.contains('blk'))return;tapCell(+b.dataset.i)});
  $('xwClueTxt').addEventListener('click',toggleDir);
  $('xwPrev').addEventListener('click',function(){jump(-1)});
  $('xwNext').addEventListener('click',function(){jump(1)});
  $('xwCheck').addEventListener('click',check);
  $('xwRevL').addEventListener('click',revealLetter);
  $('xwRevAll').addEventListener('click',revealAll);
  $('xwBack').addEventListener('click',function(){if(SL.home)SL.home()});
  $('xwLists').addEventListener('click',function(e){var li=e.target.closest('li');if(!li)return;X.dir=li.dataset.d;X.sel=firstEmpty(entry(li.dataset.d,+li.dataset.n));render()});
  document.addEventListener('keydown',onKey);
}

function entries(){return X.across.concat(X.down)}
function entry(d,n){var L=d==='A'?X.across:X.down;for(var i=0;i<L.length;i++)if(L[i].n===n)return L[i];return null}
function entryAt(i,d){var L=d==='A'?X.across:X.down;for(var k=0;k<L.length;k++)if(L[k].cells.indexOf(i)>-1)return L[k];return null}
function cur(){return entryAt(X.sel,X.dir)||entryAt(X.sel,X.dir==='A'?'D':'A')}
function firstEmpty(e){for(var i=0;i<e.cells.length;i++)if(!X.cells[e.cells[i]])return e.cells[i];return e.cells[0]}
function filled(){for(var i=0;i<25;i++)if(X.sol[i]&&!X.cells[i])return false;return true}
function correct(){for(var i=0;i<25;i++)if(X.sol[i]&&X.cells[i]!==X.sol[i])return false;return true}
function entryOk(e){return e.cells.every(function(k){return X.cells[k]===X.sol[k]})}

function persist(){
  var st=load();
  st.day=X.day;st.idx=X.idx;st.cells=X.cells.map(function(c){return c||'.'}).join('');
  st.rev=Object.keys(X.rev).map(Number);st.done=X.done;st.helped=!!X.helped;
  if(!st.startedAt)st.startedAt=Date.now();
  save(st);
}

function open(){
  if(!list){fetchList(open);return}
  mount();
  X.day=dayIndex();X.idx=mod(X.day,list.length);P=list[X.idx];
  var a=analyse(P.rows);X.sol=a.sol;X.num=a.num;X.across=a.across;X.down=a.down;
  X.cells=[];X.wrong={};X.rev={};X.done=false;X.helped=false;X.revealArm=false;
  var st=load();
  if(st.day===X.day&&st.idx===X.idx&&st.cells){
    for(var i=0;i<25;i++)X.cells[i]=(st.cells[i]&&st.cells[i]!=='.'&&X.sol[i])?st.cells[i]:'';
    (st.rev||[]).forEach(function(k){X.rev[k]=1});X.done=!!st.done;X.helped=!!st.helped;
  }else{for(var j=0;j<25;j++)X.cells[j]='';save({day:X.day,idx:X.idx,startedAt:Date.now()})}
  X.dir='A';X.sel=firstEmpty(X.across[0]);
  if(SL.screen)SL.screen('xword');else{$('xword').hidden=false}
  var d=new Date();$('xwSub').textContent='No. '+(X.day+1)+' · '+d.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
  zip(X.done?'win':'idle',X.done?'Solved! A new mini shows up tomorrow.':(P.theme?'':'No timer here. Tap a square and take your time.'));
  if(P.theme&&!X.done)$('xwSays').innerHTML='Today’s theme: <b class="xw-th">'+esc(P.theme)+'</b>. Some answers fit it.';
  render();
  if(X.done)showDone();
}
function fetchList(cb){
  fetch('crosswords.json').then(function(r){return r.json()}).then(function(j){list=j;cb()})
  .catch(function(){if(SL.home)SL.home()});
}

var zipT;
function zip(m,says,ms){
  if(SL.zip)SL.zip('xwZip',m);
  if(says!=null)$('xwSays').textContent=says;
  clearTimeout(zipT);
  if(ms)zipT=setTimeout(function(){if(SL.zip)SL.zip('xwZip',X.done?'win':'idle')},ms);
}
var msgT;
function msg(t,k){var m=$('xwMsg');m.textContent=t;m.className='xw-msg '+(k||'');clearTimeout(msgT);msgT=setTimeout(function(){m.textContent='';m.className='xw-msg'},2600)}

function render(){
  var e=cur(),g=$('xwGrid'),h='';
  for(var i=0;i<25;i++){
    if(!X.sol[i]){h+='<div class="xw-cell blk" aria-hidden="true"></div>';continue}
    var cls='xw-cell'+(i===X.sel&&!X.done?' sel':(e&&e.cells.indexOf(i)>-1&&!X.done?' xw-on':''))+(X.wrong[i]?' wrong':'')+(X.rev[i]?' rev':'');
    h+='<button type="button" class="'+cls+'" data-i="'+i+'" aria-label="'+(X.num[i]?X.num[i]+', ':'')+'row '+(Math.floor(i/5)+1)+' column '+(i%5+1)+(X.cells[i]?', '+X.cells[i].toUpperCase():', empty')+'">'+
      (X.num[i]?'<span class="n">'+X.num[i]+'</span>':'')+esc(X.cells[i]||'')+'</button>';
  }
  g.innerHTML=h;
  $('xword').classList.toggle('solved',X.done);
  if(e)$('xwClueTxt').innerHTML='<b>'+e.n+(X.dir==='A'?'A':'D')+'</b>'+esc(clueText(X.dir,e.n));
  ['xwClue','xwKb','xwTools'].forEach(function(id){$(id).hidden=X.done});
  $('xwRevAll').textContent=X.revealArm?'Sure? Tap again':'Reveal all';
  var lists='';
  [['A','Across',X.across],['D','Down',X.down]].forEach(function(x){
    lists+='<div><h3>'+x[1]+'</h3><ol>'+x[2].map(function(en){
      var on=!X.done&&e&&x[0]===X.dir&&en.n===e.n;
      return '<li data-d="'+x[0]+'" data-n="'+en.n+'" class="'+(on?'on':'')+(entryOk(en)?' ok':'')+'"><b>'+en.n+'</b>'+esc(clueText(x[0],en.n))+'</li>'}).join('')+'</ol></div>';
  });
  $('xwLists').innerHTML=lists;
}
function clueText(d,n){var c=(d==='A'?P.across:P.down)||{};return c[n]||''}

/* ---------- input ---------- */
function tapCell(i){
  if(X.done)return;
  if(i===X.sel){toggleDir();return}
  X.sel=i;if(!entryAt(i,X.dir))X.dir=X.dir==='A'?'D':'A';X.revealArm=false;render();
}
function toggleDir(){if(X.done)return;var o=X.dir==='A'?'D':'A';if(entryAt(X.sel,o)){X.dir=o;render()}}
function type(ch){
  if(X.done)return;
  var e=cur();if(!e)return;X.dir=entryAt(X.sel,X.dir)?X.dir:(X.dir==='A'?'D':'A');
  if(!X.rev[X.sel]){X.cells[X.sel]=ch;delete X.wrong[X.sel]}
  X.revealArm=false;
  // move to the next empty square in this answer, else the next square, else the next answer
  var k=e.cells.indexOf(X.sel),nx=null,j;
  if(entryFull(e))nx=k<e.cells.length-1?e.cells[k+1]:nextOpen(e);
  else{
    for(j=k+1;j<e.cells.length&&nx===null;j++)if(!X.cells[e.cells[j]])nx=e.cells[j];
    for(j=0;j<k&&nx===null;j++)if(!X.cells[e.cells[j]])nx=e.cells[j];
  }
  if(nx!=null)X.sel=nx;
  persist();render();afterInput();
}
function entryFull(e){return e.cells.every(function(k){return X.cells[k]})}
function nextOpen(e){
  var all=entries(),start=all.indexOf(e);
  for(var s=1;s<=all.length;s++){var n=all[(start+s)%all.length];if(!entryFull(n)){X.dir=all.indexOf(n)<X.across.length?'A':'D';return firstEmpty(n)}}
  return X.sel;
}
function back(){
  if(X.done)return;var e=cur();if(!e)return;X.revealArm=false;
  if(X.cells[X.sel]&&!X.rev[X.sel]){X.cells[X.sel]='';delete X.wrong[X.sel]}
  else{var k=e.cells.indexOf(X.sel);if(k>0){X.sel=e.cells[k-1];if(!X.rev[X.sel]){X.cells[X.sel]='';delete X.wrong[X.sel]}}}
  persist();render();
}
function jump(step){
  if(X.done)return;var all=entries(),e=cur(),i=all.indexOf(e),n=all[mod(i+step,all.length)];
  X.dir=mod(i+step,all.length)<X.across.length?'A':'D';X.sel=firstEmpty(n);X.revealArm=false;render();
}
function move(dr,dc){
  var r=Math.floor(X.sel/5),c=X.sel%5;
  for(var s=0;s<5;s++){r+=dr;c+=dc;if(r<0||r>4||c<0||c>4)return;if(X.sol[r*5+c]){X.sel=r*5+c;render();return}}
}
function onKey(e){
  if(!$('xword')||$('xword').hidden||X.done)return;
  var tg=e.target&&e.target.tagName;if(tg==='TEXTAREA'||tg==='INPUT')return;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  var k=e.key;
  if(/^[a-zA-Z]$/.test(k)){e.preventDefault();type(k.toLowerCase())}
  else if(k==='Backspace'){e.preventDefault();back()}
  else if(k===' '){e.preventDefault();toggleDir()}
  else if(k==='Enter'||k==='Tab'){e.preventDefault();jump(e.shiftKey?-1:1)}
  else if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();if(X.dir!=='A'&&entryAt(X.sel,'A')){X.dir='A';render()}else move(0,k==='ArrowLeft'?-1:1)}
  else if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();if(X.dir!=='D'&&entryAt(X.sel,'D')){X.dir='D';render()}else move(k==='ArrowUp'?-1:1,0)}
}

/* ---------- helpers: check / reveal ---------- */
function check(){
  if(X.done)return;var bad=0;
  for(var i=0;i<25;i++)if(X.sol[i]&&X.cells[i]&&X.cells[i]!==X.sol[i]){X.wrong[i]=1;bad++}
  X.revealArm=false;render();
  if(bad){msg(bad+(bad>1?' squares look':' square looks')+' wrong','bad');zip('bad',null,1200)}
  else{msg('Everything so far is right','good');zip('word',null,900)}
}
function revealLetter(){
  if(X.done)return;var i=X.sel;X.revealArm=false;
  if(X.cells[i]===X.sol[i]){var e=cur();for(var k=0;k<e.cells.length;k++)if(X.cells[e.cells[k]]!==X.sol[e.cells[k]]){i=e.cells[k];break}}
  if(X.cells[i]===X.sol[i]){render();return}
  X.cells[i]=X.sol[i];X.rev[i]=1;delete X.wrong[i];X.helped=true;
  persist();render();afterInput();
}
function revealAll(){
  if(X.done)return;
  if(!X.revealArm){X.revealArm=true;render();return}
  for(var i=0;i<25;i++)if(X.sol[i]&&X.cells[i]!==X.sol[i]){X.cells[i]=X.sol[i];X.rev[i]=1}
  X.wrong={};X.helped=true;X.revealArm=false;persist();finish(true);
}
function afterInput(){
  if(!filled())return;
  if(correct())finish(false);
  else{msg('Not quite. Something is off.','bad');zip('bad','So close! Try Check to spot it.',1400)}
}

/* ---------- done ---------- */
function finish(gaveUp){
  X.done=true;clearTimeout(msgT);$('xwMsg').textContent='';$('xwMsg').className='xw-msg';
  var st=load();st.done=true;st.helped=!!X.helped;st.gaveUp=!!gaveUp;st.solvedAt=st.solvedAt||Date.now();
  var reward=0;
  if(!gaveUp&&!st.awarded){reward=awardSparks();if(reward)st.awarded=reward}
  save(st);
  try{if(window.Analytics)window.Analytics.track(gaveUp?'crossword-reveal-all':'crossword-solve')}catch(e){}
  render();showDone(gaveUp);
  zip('win',gaveUp?'All revealed. Fresh mini tomorrow!':'You solved it! See you tomorrow.');
}
function awardSparks(){
  // Sparks (sparks.js) sets the amount (SPARKS_CONFIG.earn.crossword) and pays once per day via the key.
  // Only call it if it is there. Reveal all earns nothing; revealing a few letters still counts as a solve.
  try{
    if(typeof window.awardSparks==='function'){
      var key='crossword:'+(window.Sparks&&window.Sparks.today?window.Sparks.today():X.day);
      return window.awardSparks('crossword',null,key)||0;
    }
  }catch(e){}
  return 0;
}
function showDone(){
  var st=load(),box=$('xwDone'),secs=st.solvedAt&&st.startedAt?Math.max(1,Math.round((st.solvedAt-st.startedAt)/1000)):0;
  var nRev=Object.keys(X.rev).length,t='';
  if(secs&&secs<3600*6)t=(secs>=60?Math.floor(secs/60)+'m ':'')+(secs%60)+'s';
  var n=new Date(),nx=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),ms=nx-n;
  box.innerHTML='<div class="big">'+(st.gaveUp?'All revealed':'Solved!')+'</div>'+
    '<div class="rl">'+(t&&!st.gaveUp?'Finished in '+t:'')+(nRev?(t&&!st.gaveUp?' · ':'')+nRev+' letter'+(nRev>1?'s':'')+' revealed':'')+'</div>'+
    (st.awarded?'<div class="rl">+'+st.awarded+' ✨ Sparks</div>':'')+
    (P.themed&&P.themed.length?'<div class="rl">Theme answers: <b>'+P.themed.map(function(w){return esc(w.toUpperCase())}).join(', ')+'</b></div>':'')+
    '<div class="rl">Next mini in '+Math.floor(ms/36e5)+'h '+Math.floor(ms%36e5/6e4)+'m</div>';
  box.hidden=false;
}

/* ---------- home screen hook ---------- */
function homeStatus(){
  var el=$('xwDesc');if(!el)return;
  var st=load(),t=dayIndex();
  if(st.day===t&&st.done)el.textContent='Solved today. New one tomorrow.';
  else if(st.day===t&&st.cells&&/[a-z]/.test(st.cells))el.textContent='In progress. Tap to keep going.';
  else el.textContent='A 5x5 crossword. No timer, no pressure.';
}
window.SevenLettersCrossword.open=open;
window.SevenLettersCrossword.homeStatus=homeStatus;
var go=$('goXword');if(go)go.addEventListener('click',open);
homeStatus();
})();
