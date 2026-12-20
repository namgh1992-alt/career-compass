(function(){
'use strict';
var D = window.CAREER_DATA;
var ORDER = ['R','I','A','S','E','C'];
var HEX = {R:'#ffa15c',I:'#6fc3ff',A:'#c79bff',S:'#ffd84d',E:'#ff7a8a',C:'#5fe0b8'};
var LEVELS = {e:'초등 4~6학년', m:'중학생', h:'고등학생'};
var AI_TXT = {
  '상':'일의 상당 부분이 문서, 데이터, 코드, 디지털 콘텐츠를 다루는 일이라 AI 도구가 일하는 방식을 직접 바꾸고 있어요.',
  '중':'기록, 분석, 자료 만들기 같은 일부 업무에 AI가 쓰이지만 사람을 직접 만나거나 현장에서 하는 일이 핵심이에요.',
  '하':'몸을 쓰는 일, 현장 대응, 직접 돌봄, 손기술이 중심이라 AI는 도와주는 도구로 쓰여요.'
};
var CALM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var S = Store.load();
var view = document.getElementById('view');

if(location.hash === '#new'){
  var keep = S.saved, lvl = S.level;
  S = Store.blank(); S.saved = keep; S.level = lvl;
  Store.save(S);
  history.replaceState(null,'',location.pathname);
}

/* ---------- 도우미 ---------- */
function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function answered(){ return S.answers.filter(function(a){return a!==null;}).length; }
function save(){
  Store.save(S);
  document.getElementById('savedCount').textContent = S.saved.length;
  var sn = document.getElementById('starNav');
  if(answered()===36){ sn.textContent = D.stars[ranked()[0]][0]; sn.classList.remove('hidden'); } else sn.classList.add('hidden');
}
function toast(m){ var t=document.getElementById('toast'); t.textContent=m; t.classList.add('show'); clearTimeout(toast._t); toast._t=setTimeout(function(){t.classList.remove('show');},2000); }
function isJob(id){ return /^F\d\d-\d\d$/.test(id); }
/* 그림 조각: 아이콘·직업군 아이콘·대분야 행성 */
function ui(n, cls, alt){ return '<img class="'+(cls||'uic')+'" src="assets/skin/ui/'+n+'.webp" alt="'+(alt||'')+'"'+(alt?'':' aria-hidden="true"')+'>'; }
function famIcon(f, cls){ return '<img class="'+(cls||'famic')+'" src="assets/skin/fam/'+f+'.webp" alt="" aria-hidden="true">'; }
var NFAM = {};
function nodeFam(id){
  if(id in NFAM) return NFAM[id];
  if(isJob(id)) return (NFAM[id] = id.slice(0,3));
  var n = D.nodes[id], set = {};
  NFAM[id] = null;
  if(n) n[3].forEach(function(o){ var f = nodeFam(o[1]); set[f===null?'*':f] = 1; });
  var ks = Object.keys(set);
  return (NFAM[id] = (ks.length===1 && ks[0]!=='*') ? ks[0] : null);
}
var PLANET = {T1:'planet-1',T2:'planet-2',T3:'planet-3',T4:'planet-4',T5:'planet-5'};
var LVICON = {e:'grow-1', m:'grow-2', h:'grow-3'};
function brightIcon(v){ return ui(v>=10?'lv-4':v>=7?'lv-3':v>=4?'lv-2':'lv-1','lvic', v>=10?'아주 밝음':v>=7?'밝음':v>=4?'은은함':'희미함'); }
function top(){ window.scrollTo({top:0,behavior:CALM?'auto':'smooth'}); }
function later(fn, ms){ if(CALM) fn(); else setTimeout(fn, ms); }
/* 학생이 누른 뒤의 화면 전환에만 미끄러지는 효과 */
function go(){ view.classList.remove('swap'); void view.offsetWidth; view.classList.add('swap'); route(); }

function scores(){
  var sc = {R:0,I:0,A:0,S:0,E:0,C:0};
  D.items.forEach(function(it,i){ if(S.answers[i]!==null) sc[it[0]] += S.answers[i]; });
  return sc;
}
function ranked(){ var sc = scores(); return ORDER.slice().sort(function(a,b){ return sc[b]-sc[a] || ORDER.indexOf(a)-ORDER.indexOf(b); }); }
function myTop(){ var r = ranked(); return [r[0], r[1]]; }

var memo = {};
function jobsUnder(id){
  if(isJob(id)) return [id];
  if(memo[id]) return memo[id];
  var out = [];
  D.nodes[id][3].forEach(function(o){ out = out.concat(jobsUnder(o[1])); });
  return (memo[id] = out);
}
function matchShare(id, tops){
  var js = jobsUnder(id), n = 0;
  js.forEach(function(j){ if(tops.indexOf(D.jobs[j][4][0]) >= 0) n++; });
  return js.length ? n/js.length : 0;
}
function curNode(){
  var cur = 'START';
  for(var k=0;k<S.path.length;k++){
    var p = S.path[k], node = D.nodes[p.q];
    if(!node || !node[3][p.i]){ S.path = S.path.slice(0,k); break; }
    cur = node[3][p.i][1];
  }
  return cur;
}
/* 별 조각이 터지는 효과(담기 버튼 등) */
function sparks(el){
  if(CALM) return;
  var r = el.getBoundingClientRect(), cx = r.left + r.width/2, cy = r.top + r.height/2;
  for(var i=0;i<12;i++){
    var s = document.createElement('i'); s.className='spark';
    var a = Math.PI*2*i/12, d = 46 + Math.random()*30;
    s.style.left = cx+'px'; s.style.top = cy+'px';
    s.style.background = HEX[ORDER[i%6]];
    s.style.setProperty('--dx', Math.cos(a)*d+'px'); s.style.setProperty('--dy', Math.sin(a)*d+'px');
    document.body.appendChild(s);
    setTimeout(function(n){ return function(){ n.remove(); }; }(s), 750);
  }
}

/* ---------- 화면: 학교급 ---------- */
function vLevel(){
  view.innerHTML =
   '<section class="sky"><h2>지금 몇 학년인가요?</h2><p class="sub">직업마다 <b>지금 해 볼 수 있는 일</b>을 학년에 맞게 골라 보여 줄게요.</p>'+
   '<div class="choices">'+Object.keys(LEVELS).map(function(k){ return '<button class="choice lvchoice" data-l="'+k+'">'+ui(LVICON[k],'growic')+'<span>'+LEVELS[k]+'</span></button>'; }).join('')+'</div></section>';
  view.querySelectorAll('[data-l]').forEach(function(b){ b.onclick=function(){ b.classList.add('comet'); S.level=b.dataset.l; later(function(){ save(); go(); }, 320); }; });
}

/* ---------- 화면: 흥미검사 (답할 때마다 나선 별자리에 별이 켜짐) ---------- */
/* 실제 별자리 6개(별 36개): 문항에 답할 때마다 별자리의 별이 하나씩 켜짐 */
/* 별 위치는 별자리 그림(cons-1~6)의 별과 똑같이 맞춤 — 그림 상자(가로 170+40, 세로 140+32) 기준 */
var CONS = [
  {n:'북두칠성', s:[[4.4,13.7],[30.2,20.7],[48.8,38.3],[63.5,59.4],[98.3,67.6],[89.6,93.4],[61.1,85.2]], e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]},
  {n:'카시오페이아자리', s:[[11.6,59.4],[33.8,91.0],[51.2,72.3],[69.8,88.7],[89.6,59.4]], e:[[0,1],[1,2],[2,3],[3,4]]},
  {n:'오리온자리', s:[[31.4,32.4],[47.6,28.9],[43.7,58.2],[48.8,57.0],[53.6,57.0],[41.3,86.3],[67.4,77.0]], e:[[0,1],[0,2],[1,4],[2,3],[3,4],[2,5],[4,6]]},
  {n:'백조자리', s:[[58.7,6.1],[42.5,45.3],[15.5,11.3],[73.4,55.9],[30.2,77.0],[20.3,99.2]], e:[[0,1],[1,2],[1,3],[1,4],[4,5]]},
  {n:'사자자리', s:[[81.1,14.0],[73.2,39.2],[84.7,64.1],[26.8,52.1],[10.4,74.0],[28.0,72.3]], e:[[0,1],[1,2],[1,3],[3,4],[4,5],[5,2]]},
  {n:'거문고자리', s:[[38.4,14.0],[67.9,21.6],[61.1,50.6],[34.1,74.9],[54.1,84.6]], e:[[0,1],[1,2],[2,3],[3,4],[0,3]]}
];
var CSTART = []; (function(){ var t=0; CONS.forEach(function(c){ CSTART.push(t); t+=c.s.length; }); })();
function consOf(q){ for(var c=CONS.length-1;c>=0;c--) if(q>=CSTART[c]) return c; return 0; }
function consDone(c){ for(var k=0;k<CONS[c].s.length;k++) if(S.answers[CSTART[c]+k]===null) return false; return true; }
function starSVG(c, ox, oy, w, h, lit, big){
  var C = CONS[c], out = '';
  var P = C.s.map(function(p){ return [ox+p[0]/100*w, oy+p[1]/100*h]; });
  C.e.forEach(function(e){
    var a = S.answers[CSTART[c]+e[0]], b = S.answers[CSTART[c]+e[1]], on = a!==null && b!==null;
    out += '<line class="cl'+(on?' on':'')+'" x1="'+P[e[0]][0].toFixed(1)+'" y1="'+P[e[0]][1].toFixed(1)+'" x2="'+P[e[1]][0].toFixed(1)+'" y2="'+P[e[1]][1].toFixed(1)+'"/>';
  });
  P.forEach(function(p,k){
    var q = CSTART[c]+k, v = S.answers[q];
    var r = big==='mid' ? (v===null?1.8:v===2?4.6:v===1?3.6:2.6) : v===null ? (big?2.6:1.4) : big ? (v===2?7:v===1?5:3.4) : (v===2?2.6:v===1?2:1.5);
    var fill = v===null?'#ffffff':(v===2?'#fff4c2':v===1?'#ffe9a8':'#c3c6f0');
    if(big===true && v===2) out += '<circle class="glow'+(q===lit?' pop':'')+'" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="14"/>';
    out += '<circle class="s'+(v!==null?' on':'')+(q===lit?' pop':'')+'" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+r+'" style="fill:'+fill+'"/>';
  });
  return out;
}
/* 검사 무대: 가운데에서 별자리를 그리고, 완성되면 오각형 꼭짓점 자리로 옮겨 가 반짝임 */
var STAGE = {w:600, h:360, cx:300, cy:185, bw:170, bh:140, sw:112, sh:88};
function consArt(i, x, y, w, h, cls){ return '<image class="'+(cls||'consart')+'" href="assets/skin/cons/cons-'+(i+1)+'.webp" x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid meet"/>'; }
var PENTA = (function(){ var out=[], rx=232, ry=138; for(var k=0;k<5;k++){ var a=-Math.PI/2 + k*2*Math.PI/5; out.push([STAGE.cx+rx*Math.cos(a), STAGE.cy+ry*Math.sin(a)]); } return out; })();
function slotSVG(i, cur){
  if(i>4) return '';
  var p = PENTA[i], x = p[0]-STAGE.sw/2, y = p[1]-STAGE.sh/2;
  if(i!==cur && consDone(i))
    return '<g class="pslot done" style="--d:'+(i*0.45).toFixed(2)+'s"><title>'+CONS[i].n+'</title>'+consArt(i, x, y, STAGE.sw, STAGE.sh)+
      '<text class="plab" x="'+p[0].toFixed(1)+'" y="'+(p[1]+STAGE.sh/2+16).toFixed(1)+'" text-anchor="middle">'+CONS[i].n+'</text></g>';
  return '<g class="pslot empty"><circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="16"/></g>';
}
function skySVG(lit, qi, arrive){
  var c = consOf(qi), C = CONS[c], got = 0, n = 0;
  for(var k=0;k<C.s.length;k++) if(S.answers[CSTART[c]+k]!==null) got++;
  for(var j=0;j<6;j++) if(consDone(j)) n++;
  var ox = STAGE.cx-STAGE.bw/2, oy = STAGE.cy-STAGE.bh/2;
  /* 다섯 꼭짓점을 잇는 희미한 오각형 길 */
  var ring = '<polygon class="pring" points="'+PENTA.map(function(p){ return p[0].toFixed(1)+','+p[1].toFixed(1); }).join(' ')+'"/>';
  return '<div class="skybox stage">'+
    '<p class="consname">지금 그리는 별자리 <b>'+C.n+'</b> '+got+' / '+C.s.length+'<span class="cdone"> · 완성 '+n+' / 6</span></p>'+
    '<svg class="stagesvg" id="stage" viewBox="0 0 '+STAGE.w+' '+STAGE.h+'" role="img" aria-label="'+C.n+' 별자리, '+got+'개 별이 켜짐. 완성한 별자리 '+n+'개">'+
      ring+
      CONS.map(function(m,i){ return '<g class="'+(i===arrive?'arrive':'')+'">'+slotSVG(i, c)+'</g>'; }).join('')+
      '<g id="bigSky" class="cur'+(c===5&&consDone(5)?' final':'')+'">'+(consDone(c)?consArt(c, ox-20, oy-16, STAGE.bw+40, STAGE.bh+32, 'consart behind'):'')+starSVG(c, ox, oy, STAGE.bw, STAGE.bh, lit, true)+'</g>'+
    '</svg>'+
  '</div>';
}
function vTest(lit, arrive){
  var i = Math.min(S.qIndex, 35), n = answered(), it = D.items[i];
  view.innerHTML =
   '<section class="sky narrow testwrap">'+
   '<div class="meta"><span>나의 별 찾기</span><span>'+(i+1)+' / 36</span></div>'+
   '<div class="progress"><i style="width:'+(n/36*100)+'%"></i></div>'+
   skySVG(lit, i, arrive)+
   '<div class="card qbox">'+
     '<p class="qnum">문장 '+(i+1)+'</p>'+
     '<p class="qtext" id="qt">'+esc(it[1])+'</p>'+
     '<div class="scale">'+
       [[2,'lv-4','나와 같아요'],[1,'lv-3','조금 그래요'],[0,'fx-moon','나와 달라요']].map(function(o){
         return '<button class="choice'+(S.answers[i]===o[0]?' picked':'')+'" data-v="'+o[0]+'"><span class="emo">'+ui(o[1],'emoic')+'</span>'+o[2]+'</button>';
       }).join('')+
     '</div>'+
     '<div class="row" style="margin-top:14px">'+
       (i>0?'<button class="btn ghost sm" id="prev">이전 문장</button>':'')+
       (n===36?'<button class="btn sm" id="toResult">결과 보기</button>':'')+
     '</div>'+
     '<p class="small sub" style="margin-top:10px">정답은 없어요. 요즘의 나와 가장 가까운 것을 골라요. 밝게 빛나는 답일수록 별이 크게 켜져요.</p>'+
   '</div></section>';
  var busy = false;
  view.querySelectorAll('[data-v]').forEach(function(b){
    b.onclick = function(){
      if(busy) return; busy = true;
      b.classList.add('picked');
      var c0 = consOf(i), was = consDone(c0);
      S.answers[i] = +b.dataset.v;
      document.getElementById('qt').classList.add('out');
      var finished = !was && consDone(c0);
      function next(){
        if(i < 35){ S.qIndex = i+1; save(); vTest(finished?null:i, finished?c0:null); }
        else { S.view='result'; save(); go(); top(); }
      }
      if(finished && !CALM){
        /* 가운데에서 완성된 별자리를 보여 준 뒤, 오각형 꼭짓점 자리로 작아지며 이동 */
        var big = document.getElementById('bigSky');
        big.innerHTML = consArt(c0, STAGE.cx-STAGE.bw/2-20, STAGE.cy-STAGE.bh/2-16, STAGE.bw+40, STAGE.bh+32, 'consart behind reveal') + starSVG(c0, STAGE.cx-STAGE.bw/2, STAGE.cy-STAGE.bh/2, STAGE.bw, STAGE.bh, i, true);
        big.classList.add('complete');
        document.querySelector('.consname').innerHTML = '<b>'+CONS[c0].n+'</b> 완성!';
        if(c0 < 5) setTimeout(function(){
          var p = PENTA[c0];
          big.style.transform = 'translate('+(p[0]-STAGE.cx).toFixed(1)+'px,'+(p[1]-STAGE.cy).toFixed(1)+'px) scale('+(STAGE.sw/STAGE.bw).toFixed(3)+')';
          big.classList.add('fly');
        }, 560);
        setTimeout(next, 1250);
      } else later(next, 200);
    };
  });
  var pv = document.getElementById('prev'); if(pv) pv.onclick=function(){ S.qIndex=i-1; save(); vTest(); };
  var tr = document.getElementById('toResult'); if(tr) tr.onclick=function(){ S.view='result'; save(); go(); top(); };
}

/* ---------- 화면: 검사 결과 (타로 카드처럼 별의 이야기를 읽어 줌) ---------- */
function radarSVG(sc, t1){
  var cx=160, cy=150, R=104, pt=function(k,f){ var a=-Math.PI/2+k*Math.PI/3; return [(cx+R*f*Math.cos(a)).toFixed(1),(cy+R*f*Math.sin(a)).toFixed(1)]; };
  var g = [1,.66,.33].map(function(f){ return '<polygon class="grid" points="'+ORDER.map(function(t,k){return pt(k,f).join(',');}).join(' ')+'"/>'; }).join('');
  var axes = ORDER.map(function(t,k){ var p=pt(k,1); return '<line class="grid" x1="'+cx+'" y1="'+cy+'" x2="'+p[0]+'" y2="'+p[1]+'"/>'; }).join('');
  var shape = ORDER.map(function(t,k){ return pt(k, Math.max(.06, sc[t]/12)).join(','); }).join(' ');
  var dots = ORDER.map(function(t,k){ var p=pt(k, Math.max(.06, sc[t]/12)); return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(t===t1?7:4.5)+'" fill="'+HEX[t]+'" style="transform-origin:160px 150px;animation:grow 1s cubic-bezier(.2,.8,.2,1.2) both .15s"/>'; }).join('');
  var labs = ORDER.map(function(t,k){ var p=pt(k,1.22); return '<text class="lab'+(t===t1?' top':'')+'" x="'+p[0]+'" y="'+(+p[1]+5)+'" text-anchor="middle">'+esc(D.stars[t][0])+'</text>'; }).join('');
  return '<svg class="radar" viewBox="0 0 320 300" role="img" aria-label="여섯 별의 점수">'+g+axes+'<polygon class="shape" points="'+shape+'"/>'+dots+labs+'</svg>';
}

function starImg(t, cls){ return '<img class="'+(cls||'stchar')+'" src="assets/skin/stars/star-'+t+'.webp" alt="'+esc(D.stars[t][0])+' 캐릭터" loading="lazy">'; }
var TAROT = {
  R:{card:'장인의 카드',
     core:'당신은 말보다 손이 먼저 움직이는 사람이에요. 머릿속 계획보다 직접 해 보면서 답을 찾을 때 마음이 편해지죠. 겉으로는 담담해 보여도, 한번 시작한 일은 끝까지 해내는 단단한 힘이 있어요. 설명이 너무 길면 "그냥 해 보면 되잖아!" 하고 답답했던 적, 있지 않나요?',
     likes:['블록이나 과학 키트를 조립하기','고장 난 물건을 뜯어보고 고쳐 보기','운동이나 야외에서 몸을 움직이기','식물이나 동물을 기르고 돌보기','요리·공작처럼 결과가 눈에 보이는 활동'],
     traits:['실용적이에요','끈기가 있어요','솔직하고 담백해요','몸으로 익히는 게 빨라요','결과로 보여 줘요'],
     hidden:'마음 깊은 곳에 생각만 하던 일을 실제로 만들어 내는 힘이 숨어 있어요. 친구들이 아이디어만 말할 때, 당신은 그걸 진짜로 만들어 낼 수 있는 사람이에요.',
     sleep:'작은 것 하나를 직접 만들어 보세요. 생각보다 손끝 감각이 좋다는 걸 발견할지도 몰라요.',
     advice:'만든 것을 사진이나 글로 남겨 보세요. 실력이 쌓이는 게 눈에 보이면 자신감도 함께 자라요.'},
  I:{card:'탐구자의 카드',
     core:'당신은 "왜?"라는 질문을 쉽게 놓지 못하는 사람이에요. 남들이 그냥 지나치는 것에서도 이상한 점을 발견하곤 하죠. 혼자 생각에 잠기는 시간이 필요하고, 그 시간에 좋은 아이디어가 떠올라요. 궁금한 걸 찾아보다가 시간이 훌쩍 지나간 경험, 분명 있을 거예요.',
     likes:['과학 실험과 자연 관찰','퍼즐·추리·수학 문제 풀기','다큐멘터리와 지식 책 보기','궁금한 것을 끝까지 찾아보기','모으고 분류하고 비교하기'],
     traits:['호기심이 많아요','논리적이에요','차분하게 관찰해요','혼자 집중하는 걸 좋아해요','근거를 중요하게 여겨요'],
     hidden:'당신 안에는 이유를 따져 보고 더 나은 방법을 찾아내는 눈이 숨어 있어요. 모두가 "원래 그래"라고 할 때, 당신은 "정말 그럴까?"를 떠올릴 수 있어요.',
     sleep:'오늘 하루 "왜 그럴까?" 질문 하나를 끝까지 찾아보세요. 그 별이 조금씩 깨어나요.',
     advice:'궁금한 것과 찾은 답을 노트에 기록해 보세요. 그 노트가 나만의 탐구 지도가 돼요.'},
  A:{card:'예술가의 카드',
     core:'당신 안에는 남들과 다른 색깔이 있어요. 똑같이 따라 하기보다 나만의 방식으로 바꿔 보고 싶은 마음이 들죠. 감정을 섬세하게 느끼고, 그걸 그림이나 글, 음악으로 표현할 때 가장 나다워져요. 정해진 틀이 유난히 답답하게 느껴졌던 순간, 떠오르지 않나요?',
     likes:['그림 그리기와 꾸미기','이야기나 노래 만들기','연기·춤처럼 무대에서 표현하기','사진이나 영상 찍기','상상 속 세계와 캐릭터 만들기'],
     traits:['상상력이 풍부해요','감수성이 섬세해요','자유로운 걸 좋아해요','독창적이에요','아름다운 것에 민감해요'],
     hidden:'당신 안에는 평범한 것도 특별하게 바꾸는 표현의 힘이 숨어 있어요. 같은 이야기도 당신이 전하면 더 생생해져요.',
     sleep:'낙서 한 장, 짧은 글 한 줄도 괜찮아요. 표현해 보는 순간 그 별이 반짝이기 시작해요.',
     advice:'떠오른 아이디어를 작게라도 끝까지 완성해 보세요. 완성한 작품 하나가 열 개의 아이디어보다 큰 힘이 돼요.'},
  S:{card:'치유자의 카드',
     core:'당신 곁에 있으면 사람들이 편안해져요. 친구의 표정만 봐도 무슨 일이 있는지 알아차리고, 먼저 다가가 손을 내밀곤 하죠. 누군가에게 도움이 됐을 때 가장 큰 보람을 느끼지만, 가끔은 남을 챙기느라 내 마음을 뒤로 미루기도 해요. 그래서 혼자 지쳤던 날도 있었을 거예요.',
     likes:['친구의 고민을 들어 주기','동생이나 친구에게 가르쳐 주기','봉사와 나눔 활동','모둠 활동에서 분위기 살리기','어린아이나 동물 돌보기'],
     traits:['다정하고 따뜻해요','공감을 잘해요','협동을 중요하게 여겨요','배려심이 깊어요','마음을 말로 잘 전해요'],
     hidden:'당신 안에는 다른 사람의 마음을 알아주는 힘이 숨어 있어요. 말하지 않아도 먼저 알아채 주는 그 따뜻함은 누구에게나 큰 위로가 돼요.',
     sleep:'친구에게 작은 도움 하나를 건네 보세요. 생각보다 따뜻한 마음이 내 안에 있다는 걸 알게 될 거예요.',
     advice:'남을 돕는 만큼 나에게도 친절해 주세요. 내 마음이 충전되어야 햇살도 오래 빛나요.'},
  E:{card:'개척자의 카드',
     core:'당신은 가만히 있기보다 무언가를 시작하고 싶은 사람이에요. 모두가 망설일 때 "해 보자!"라고 먼저 말하고, 사람들을 움직이는 에너지가 있죠. 목표가 생기면 눈빛이 달라지고, 지는 걸 싫어하는 마음도 숨어 있어요. 내 생각대로 일이 풀리지 않아 속상했던 적도 있을 거예요.',
     likes:['반장·모둠장처럼 대표 맡기','발표와 토론','대회나 게임에서 겨루기','행사와 프로젝트 기획하기','물건을 팔아 보거나 홍보하기'],
     traits:['자신감이 있어요','추진력이 강해요','말을 잘해요','도전을 즐겨요','앞장서서 이끌어요'],
     hidden:'당신 안에는 앞장서는 용기가 숨어 있어요. 꼭 필요한 순간, 당신의 한마디가 모두를 움직이게 할 수 있어요.',
     sleep:'작은 모임이나 놀이 하나를 내가 먼저 제안해 보세요. 그 불씨가 살아나요.',
     advice:'앞서 달리다가도 가끔 뒤를 돌아보세요. 함께하는 사람의 이야기를 들을 때 불꽃은 더 크게 타올라요.'},
  C:{card:'수호자의 카드',
     core:'당신은 길을 잃지 않는 사람이에요. 계획을 세우고 차근차근 해내는 걸 좋아하고, 맡은 일은 끝까지 책임지려고 하죠. 정리된 책상과 잘 지켜진 약속에서 마음의 안정을 느껴요. 갑자기 계획이 바뀌면 괜히 마음이 불편했던 경험, 있지 않나요?',
     likes:['계획표와 일정표 만들기','물건과 자료 정리하기','기록하고 표로 정리하기','규칙이 분명한 게임','계산하고 꼼꼼히 확인하기'],
     traits:['꼼꼼해요','책임감이 강해요','성실해요','믿음직해요','차분하고 안정적이에요'],
     hidden:'당신 안에는 흔들리지 않는 힘이 숨어 있어요. 모두가 우왕좌왕할 때, 당신은 차분히 다음 할 일을 정리할 수 있어요.',
     sleep:'내일 할 일을 세 줄만 적어 보세요. 작은 계획이 마음을 든든하게 해 줘요.',
     advice:'계획대로 안 되는 날도 괜찮아요. 길을 조금 돌아가도 북극성은 늘 그 자리에서 방향을 알려 줘요.'}
};
function tarotFace(n, title, t, body, eb){
  return '<div class="tcard" tabindex="0" role="button" aria-label="'+n+'번째 카드 뒤집기">'+
    '<div class="tinner">'+
      '<div class="tback"><div class="tframe"><span class="tnum">'+['Ⅰ','Ⅱ','Ⅲ'][n-1]+'</span>'+
        (eb ? '<img class="tsym emblem" src="assets/skin/stars/emblem-'+eb+'.webp" alt="" aria-hidden="true">' : '<svg viewBox="0 0 100 100" class="tsym" aria-hidden="true"><circle cx="50" cy="50" r="30" fill="none" stroke="#fff4c2" stroke-width="1.5"/><path d="M50 22l7 18 19 1-15 12 5 19-16-11-16 11 5-19-15-12 19-1z" fill="#fff4c2"/></svg>')+
        '<span class="tlabel">'+title+'</span><span class="ttap">눌러서 뒤집기</span></div></div>'+
      '<div class="tfront"><div class="tframe">'+
        '<p class="tlabel">'+title+'</p>'+(t?starImg(t,'tchar'):'')+body+'</div></div>'+
    '</div></div>';
}
function vResult(){
  var sc = scores(), r = ranked(), t1=r[0], t2=r[1], low=r[5], st1 = D.stars[t1], st2 = D.stars[t2], T1 = TAROT[t1], T2 = TAROT[t2];
  var letters = Array.from(st1[0]).map(function(ch,k){ return '<span style="animation-delay:'+(0.7+k*0.09)+'s">'+(ch===' '?'&nbsp;':esc(ch))+'</span>'; }).join('');
  view.innerHTML =
   '<div class="resgrid">'+
   '<div class="rescol left">'+
   '<section class="revealcard">'+
     '<div class="rframe">'+
       '<img class="rmed" src="assets/skin/stars/emblem-'+t1+'.webp" alt="" aria-hidden="true">'+
       '<p class="rsub">당신을 비추는 별</p>'+
       starImg(t1,'rchar')+
       '<div class="starname" style="color:'+HEX[t1]+'" aria-label="'+esc(st1[0])+'">'+letters+'</div>'+
       '<p class="rcard">'+esc(T1.card)+'</p>'+
       '<p class="rline">'+esc(st1[1])+'  ·  흥미코드 <b>'+t1+t2+'</b></p>'+
       '<p class="rdesc">'+esc(st1[2])+'</p>'+
       '<p class="rpair">'+starImg(t2,'mini')+'<span>함께 빛나는 별 <b style="color:'+HEX[t2]+'">'+esc(st2[0])+'</b></span></p>'+
     '</div>'+
   '</section>'+
   '<div id="zRadar" class="zchart"></div>'+
   '</div>'+
   '<div class="rescol right">'+
   '<section class="card starcard"><h3 style="margin-top:0">여섯 별의 밝기와 특징</h3><div class="starlist">'+
     ORDER.map(function(t){
       var mine = t===t1||t===t2;
       return '<div class="srow'+(mine?' mine':'')+'">'+starImg(t,'sicon')+
         '<div class="sbody"><p class="sname"><img class="semb" src="assets/skin/stars/emblem-'+t+'.webp" alt="" aria-hidden="true"><b>'+esc(D.stars[t][0])+'</b> <span class="small sub">'+esc(D.stars[t][1])+'</span>'+(t===t1?' <span class="badge">나를 비추는 별</span>':t===t2?' <span class="badge mint">함께 빛나는 별</span>':'')+'</p>'+
         '<div class="bar"><div class="track"><div class="fill" data-w="'+(sc[t]/12*100)+'" style="background:'+HEX[t]+'"></div></div><b class="bv">'+brightIcon(sc[t])+sc[t]+'</b></div>'+
         '<p class="small sub">'+esc(D.stars[t][2])+'</p></div></div>';
     }).join('')+'</div></section>'+
   '</div></div>'+
   '<section class="tarot">'+
     '<h2>별의 카드 읽기</h2><p class="sub">세 장의 카드를 한 장씩 뒤집어 보세요. 나의 별이 들려주는 이야기예요.</p>'+
     '<div class="tcards">'+
       tarotFace(1,'지금의 나', t1,
         '<p class="tname" style="color:'+HEX[t1]+'">'+esc(st1[0])+'  '+esc(T1.card)+'</p><p class="tread">'+gloss(T1.core)+'</p>'+
         '<p class="tsub">이런 성격이에요</p><p>'+T1.traits.map(function(x){ return '<span class="chip">'+esc(x)+'</span>'; }).join(' ')+'</p>'+
         '<p class="tsub">이런 활동을 좋아해요</p><ul class="easy">'+T1.likes.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>', t1)+
       tarotFace(2,'숨은 힘', t2,
         '<p class="tname" style="color:'+HEX[t2]+'">'+esc(st2[0])+'  '+esc(T2.card)+'</p><p class="tread">'+gloss(T2.hidden)+'</p>'+
         '<p class="tsub">이런 성격도 함께 있어요</p><p>'+T2.traits.slice(0,3).map(function(x){ return '<span class="chip">'+esc(x)+'</span>'; }).join(' ')+'</p>'+
         '<p class="tsub">이런 활동에서도 힘이 나요</p><ul class="easy">'+T2.likes.slice(0,3).map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>', t2)+
       tarotFace(3,'앞으로의 길', null,
         '<p class="tname">별이 건네는 조언</p><p class="tread">'+gloss(T1.advice)+'</p>'+
         '<p class="tsub">아직 잠든 별 <b style="color:'+HEX[low]+'">'+esc(D.stars[low][0])+'</b></p>'+starImg(low,'mini sleep')+'<p class="tread small">'+gloss(TAROT[low].sleep)+'</p>', low)+
     '</div>'+
     '<p class="small sub center" style="margin-top:12px">별의 카드는 검사 결과를 바탕으로 한 재미있는 해석이에요. 나에게 꼭 맞는 말만 골라 담아 가세요.</p>'+
   '</section>'+
   '<section class="sky mid"><p class="sub small">갈래 길에서는 나의 별과 가까운 선택지에 표시가 붙어요. 표시는 참고일 뿐, 마음이 끌리는 쪽을 골라도 괜찮아요.</p>'+
   '<div class="choices two"><button class="btn block" id="goBranch">갈래 길 따라가기</button>'+
   '<button class="btn ghost block" id="retest">'+ui('n-retry','btnic')+'검사 다시 하기</button></div></section>';
  /* ztd charts: 여섯 별의 밝기 레이더 */
  var zr = document.getElementById('zRadar');
  if(window.ZTD){
    try{ ZTD.radar(zr, {title:'여섯 별의 밝기', subtitle:'흥미검사 점수 (12점 만점)', takeaway: st1[0]+'이 가장 밝아요', max:12, highlight:'나', height:290,
      data: ORDER.map(function(t){ return {axis:D.stars[t][0], series:'나', value:sc[t]}; }), aria:'여섯 별의 흥미검사 점수 레이더 차트'}); }
    catch(e){ zr.innerHTML = radarSVG(sc, t1); }
  } else zr.innerHTML = '<section class="card">'+radarSVG(sc, t1)+'</section>';
  requestAnimationFrame(function(){ requestAnimationFrame(function(){
    view.querySelectorAll('.fill[data-w]').forEach(function(f,k){ f.style.transitionDelay = CALM?'0s':(0.6+k*0.08)+'s'; f.style.width = f.dataset.w+'%'; });
  }); });
  view.querySelectorAll('.tcard').forEach(function(c){
    var flip = function(){ c.classList.toggle('flipped'); };
    c.onclick = flip; c.onkeydown = function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); flip(); } };
  });
  document.getElementById('goBranch').onclick = function(){ S.view='branch'; save(); go(); top(); };
  document.getElementById('retest').onclick = function(){
    Store.ask('검사를 다시 할까요?','지금까지의 검사 답변과 갈래 선택이 지워져요. 담아 둔 직업은 남아요.','다시 하기',function(){
      S.answers = new Array(36).fill(null); S.qIndex=0; S.path=[]; S.view=null; save(); go(); top();
    });
  };
}

/* ---------- 화면: 갈래 질문 (지나온 길이 별로 이어짐) ---------- */
function trailSVG(qn){
  var h = '', x = function(k){ return 14 + k*(312/6); };
  for(var k=0;k<6;k++) h += '<line class="l'+(k+1<qn?' on':'')+'" x1="'+x(k)+'" y1="22" x2="'+x(k+1)+'" y2="22"/>';
  for(k=0;k<7;k++) h += '<circle class="d'+(k+1<qn?' on':'')+(k+1===qn?' now':'')+'" cx="'+x(k)+'" cy="22" r="'+(k+1===qn?6:5)+'"/>';
  return '<svg class="trail" viewBox="0 0 340 44" aria-hidden="true">'+h+'</svg>';
}
function vBranch(){
  var cur = curNode();
  if(isJob(cur)){ S.lastJob = cur; S.viewJob = cur; S.view='job'; save(); return route(); }
  var node = D.nodes[cur], tops = myTop();
  var shares = node[3].map(function(o){ return matchShare(o[1], tops); });
  var best = Math.max.apply(null, shares), allSame = shares.every(function(v){return v===best;});
  var crumbs = S.path.map(function(p){ return D.nodes[p.q][3][p.i][0]; });
  var qn = S.path.length + 1;
  var lastStep = node[3].every(function(o){ return isJob(o[1]); });
  var hereFam = nodeFam(S.path.length ? S.path[S.path.length-1] : 'START');
  view.innerHTML =
   '<section class="sky mid">'+
   '<div class="meta"><span>'+ui('n-shoot','metaic')+'갈래 길 '+qn+'번째 질문</span><span>많아야 7번</span></div>'+
   (qn===1 ? '<div class="guide mini">'+ui('guide-map','guideimg')+'<p class="sub small">별빛 안내자가 길을 그려 줄게요. 마음이 끌리는 쪽을 골라 보세요.</p></div>' : '')+
   trailSVG(qn)+
   (crumbs.length?'<div class="crumbs">'+crumbs.map(function(c){return '<span>'+esc(c)+'</span>';}).join('')+'</div>':'')+
   '<h2 style="margin-top:12px">'+esc(node[2])+'</h2>'+
   (lastStep ?
     /* 마지막 갈래: 직업을 타로 카드처럼 한 장씩 펼쳐 보여 줌 */
     '<p class="sub small" style="margin-top:6px">별이 고른 직업 카드예요. 마음이 끌리는 카드를 골라 보세요.</p>'+
     '<div class="jobtarot">'+node[3].map(function(o,i){
       var rec = !allSame && best>0 && shares[i]===best, j = D.jobs[o[1]], t = j[4][0];
       return '<button class="jtcard'+(rec?' rec':'')+'" data-i="'+i+'" style="--k:'+i+';--n:'+node[3].length+'">'+
         '<span class="jtframe">'+
           '<span class="jtnum">'+['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ','Ⅷ','Ⅸ','Ⅹ'][i]+'</span>'+
           (JC[o[1]]?jobChar(o[1],'jtchar jtjob'):starImg(t,'jtchar'))+famIcon(o[1].slice(0,3),'jtfam')+
           '<span class="jtname">'+esc(j[0])+'</span>'+
           '<span class="jtdesc">'+esc(j[3])+'</span>'+
           '<span class="jtstar" style="color:'+HEX[t]+'">'+esc(D.stars[t][0])+'의 카드</span>'+
           (rec?'<span class="badge">나의 별과 가까워요</span>':'')+
         '</span></button>';
     }).join('')+'</div>'
   :
   '<div class="choices two">'+node[3].map(function(o,i){
       var rec = !allSame && best>0 && shares[i]===best;
       var pic = PLANET[o[1]] ? ui(PLANET[o[1]],'planetic') : (!hereFam && nodeFam(o[1])) ? famIcon(nodeFam(o[1])) : '';
       return '<button class="choice'+(rec?' rec':'')+(pic?' withic':'')+'" data-i="'+i+'">'+pic+'<span>'+esc(o[0])+(rec?'<br><span class="badge">나의 별과 가까워요</span>':'')+'</span></button>';
     }).join('')+'</div>')+
   '<div class="row" style="margin-top:16px">'+
     (S.path.length?'<button class="btn ghost sm" id="back">이전 질문</button><button class="btn ghost sm" id="restart">첫 질문부터</button>':'<button class="btn ghost sm" id="toRes">나의 별 결과 보기</button>')+
   '</div></section>';
  var busy = false;
  view.querySelectorAll('[data-i]').forEach(function(b){
    b.onclick = function(){
      if(busy) return; busy = true;
      b.classList.add(b.classList.contains('jtcard')?'chosen':'comet');
      S.path.push({q:cur, i:+b.dataset.i}); save();
      later(function(){ go(); top(); }, b.classList.contains('chosen')?720:380);
    };
  });
  var bk=document.getElementById('back'); if(bk) bk.onclick=function(){ S.path.pop(); save(); go(); };
  var rs=document.getElementById('restart'); if(rs) rs.onclick=function(){ S.path=[]; save(); go(); };
  var tr=document.getElementById('toRes'); if(tr) tr.onclick=function(){ S.view='result'; save(); go(); };
}

/* ---------- 화면: 직업 ---------- */
var AI_WORD = {'상':'많이','중':'조금','하':'적게'};
var PREP = ['정해진 학력 없음','2~3년','4년(대학)','5~6년','7년 이상'];
var HOURS = ['규칙적인 시간','교대·당직 있음','불규칙하거나 마감 때 바쁨'];
var LVL3 = ['','적게','보통','많이'];
function card(id){ return D.cards[id]; }
function codes(id){ var c = card(id)[4]; return {p:+c[0], x:+c[1], h:+c[2], b:+c[3], s:+c[4]}; }

/* 낱말 풀이: 긴 글 속 어려운 낱말에 밑줄을 긋고 누르면 뜻이 열림 */
var GKEYS = Object.keys(D.gloss).sort(function(a,b){ return b.length-a.length; });
function gloss(text){
  var out = esc(text), used = {};
  GKEYS.forEach(function(k){
    if(used[k]) return;
    var e = esc(k), i = out.indexOf(e);
    if(i < 0) return;
    var before = out.slice(0,i);
    if(before.lastIndexOf('<') > before.lastIndexOf('>')) return;
    if((before.match(/<button/g)||[]).length !== (before.match(/<\/button>/g)||[]).length) return;
    out = before + '<button class="term" data-g="'+esc(k)+'">'+e+'</button>' + out.slice(i+e.length);
    used[k] = 1;
  });
  return out;
}
/* 낱말 풀이 말풍선: 마우스를 올리면 잠깐, 누르면 고정해서 보여 줌 */
var gtip = null, gpin = null;
function tipEl(){
  if(!gtip){ gtip = document.createElement('div'); gtip.id='gtip'; gtip.className='gtip'; gtip.setAttribute('role','tooltip'); document.body.appendChild(gtip); }
  return gtip;
}
function showGloss(t, pin){
  var k = t.dataset.g, m = tipEl();
  m.innerHTML = '<b>'+esc(k)+'</b><span>'+esc(D.gloss[k]||'')+'</span>'+(pin?'<button class="gx" aria-label="닫기">×</button>':'');
  m.classList.add('show'); m.classList.toggle('pinned', !!pin);
  var r = t.getBoundingClientRect(), w = Math.min(300, window.innerWidth - 20);
  m.style.width = 'auto'; m.style.maxWidth = w + 'px';
  var mw = m.offsetWidth, mh = m.offsetHeight;
  var left = Math.max(10, Math.min(window.innerWidth - mw - 10, r.left + r.width/2 - mw/2));
  var above = r.top - mh - 12 > 8;
  m.style.left = (left + window.scrollX) + 'px';
  m.style.top = ((above ? r.top - mh - 12 : r.bottom + 12) + window.scrollY) + 'px';
  m.classList.toggle('below', !above);
  m.style.setProperty('--ax', (r.left + r.width/2 - left) + 'px');
  t.setAttribute('aria-describedby','gtip');
  if(pin){ gpin = t; var x = m.querySelector('.gx'); if(x) x.onclick = function(ev){ ev.stopPropagation(); hideGloss(true); }; }
}
function hideGloss(force){ if(gtip && (force || !gpin)){ gtip.classList.remove('show','pinned'); if(force) gpin = null; } }
document.addEventListener('click', function(e){
  var t = e.target.closest && e.target.closest('.term');
  if(t){ e.preventDefault(); e.stopPropagation(); if(gpin===t){ hideGloss(true); } else { gpin = null; showGloss(t, true); } return; }
  if(gpin && !(e.target.closest && e.target.closest('#gtip'))) hideGloss(true);
}, true);
document.addEventListener('mouseover', function(e){ var t = e.target.closest && e.target.closest('.term'); if(t && !gpin) showGloss(t, false); });
document.addEventListener('mouseout', function(e){ var t = e.target.closest && e.target.closest('.term'); if(t && !gpin) hideGloss(false); });
document.addEventListener('focusin', function(e){ if(e.target.classList && e.target.classList.contains('term') && !gpin) showGloss(e.target, false); });
document.addEventListener('focusout', function(e){ if(e.target.classList && e.target.classList.contains('term') && !gpin) hideGloss(false); });
document.addEventListener('keydown', function(e){ if(e.key==='Escape') hideGloss(true); });
window.addEventListener('scroll', function(){ if(!gpin) hideGloss(false); }, {passive:true});

/* 읽어 주기 */
function speak(text, btn){
  if(!('speechSynthesis' in window)){ toast('이 기기에서는 읽어 주기를 쓸 수 없어요'); return; }
  if(speechSynthesis.speaking){ speechSynthesis.cancel(); btn.textContent='읽어 주기'; return; }
  var u = new SpeechSynthesisUtterance(text); u.lang='ko-KR'; u.rate=0.95;
  u.onend = function(){ btn.textContent='읽어 주기'; };
  btn.textContent='그만 읽기'; speechSynthesis.speak(u);
}

/* 단계 막대(한 가지 색 + 글자로 값 표시) */
function meter(label, val, max, text, hint){
  var seg = ''; for(var i=1;i<=max;i++) seg += '<i class="'+(i<=val?'on':'')+'"></i>';
  return '<div class="mrow"><span class="ml">'+label+'</span><span class="mseg" role="img" aria-label="'+label+' '+text+'">'+seg+'</span><b class="mv">'+esc(text)+'</b>'+(hint?'<span class="mh">'+esc(hint)+'</span>':'')+'</div>';
}
function tile(label, big, small){ return '<div class="tile"><p class="tlab">'+label+'</p><p class="tb">'+esc(big)+'</p><p class="ts">'+esc(small)+'</p></div>'; }
function jobProfile(id){
  var k = codes(id), j = D.jobs[id];
  return [['준비 기간', k.p/4*100],['자격·시험', k.x?100:20],['몸 쓰기', (k.b-1)/2*100],['사람 만나기', (k.s-1)/2*100],['AI 변화', j[5]==='상'?100:j[5]==='중'?55:15]];
}
function glance(id){
  var j = D.jobs[id], c = card(id), k = codes(id);
  var steps = c[2].split('→').map(function(t){ return t.trim(); }).filter(Boolean);
  return '<section class="card glance">'+
    '<div class="ghead"><h3 style="margin:0">한눈에 보기</h3><button class="btn ghost sm" id="readBtn">읽어 주기</button></div>'+
    '<p class="small sub" style="margin-top:2px">한마디로, 이런 일을 해요</p>'+
    '<ul class="easy">'+[j[3]].concat(c[0]).filter(function(t,i,a){ return a.indexOf(t)===i; }).map(function(t){ return '<li>'+gloss(t)+'</li>'; }).join('')+'</ul>'+
    '<dl class="kv" style="margin-top:12px"><dt>일하는 곳</dt><dd>'+gloss(c[1])+'</dd><dt>관련 교과</dt><dd>'+c[3].split(',').map(function(t){ return '<span class="chip">'+esc(t.trim())+'</span>'; }).join(' ')+'</dd></dl>'+
    '<p class="small sub" style="margin:14px 0 6px">되는 길</p><ol class="path">'+steps.map(function(t){ return '<li>'+gloss(t)+'</li>'; }).join('')+'</ol>'+
    '<div class="tiles">'+
      tile('준비 기간', ['바로 도전','2~3년','4년','5~6년','7년+'][k.p], '고교 졸업 후 '+PREP[k.p])+
      tile('자격·시험', k.x?'필요':'선택', k.x?'자격증이나 선발 시험이 꼭 필요해요':'꼭 필요한 시험은 없어요')+
      tile('근무 시간', ['규칙적','교대·당직','불규칙'][k.h], HOURS[k.h])+
      tile('AI 변화', AI_WORD[j[5]], '직업이 사라진다는 뜻이 아니에요')+
    '</div>'+
    '<div id="zJob" class="zchart" style="margin-top:14px"></div>'+
    '<p class="small sub" style="margin-top:10px">자격과 시험 정보는 2026년 기준이에요. 준비할 때는 <a href="https://www.career.go.kr" target="_blank" rel="noopener" style="color:var(--star)">커리어넷</a>에서 \''+esc(j[0])+'\'을 검색해 최신 정보를 확인하세요.</p>'+
  '</section>';
}
function glanceText(id){
  var j = D.jobs[id], c = card(id), k = codes(id);
  return j[0]+'. '+j[3]+'. '+c[0].join('. ')+'. 일하는 곳은 '+c[1]+'. 되는 길은 '+c[2].replace(/→/g,', 그다음 ')+'. 준비 기간은 고교 졸업 후 '+PREP[k.p]+'. 근무 시간은 '+HOURS[k.h]+'.';
}
/* 밝은 스킨에서 글씨로 쓰는 별 색(진하게) */
var HEXD = {R:'#b45309',I:'#0b6fb8',A:'#7b3fcf',S:'#7a5d00',E:'#c2264a',C:'#0b7a5c'};
function starChip(t, on){
  return '<span class="badge starc" style="--c:'+HEX[t]+';--cd:'+HEXD[t]+';'+(on?'background:rgba(255,255,255,.1)':'')+'">'+(on?'✦ ':'')+esc(D.stars[t][0])+'</span>';
}
/* 나의 별 자세히: 강점, 빛나는 순간, 키우면 좋은 힘 */
var STAR_MORE = {
  R:{st:['손으로 직접 만들고 고치는 힘','몸을 움직이며 끈기 있게 해내는 힘','결과를 눈으로 확인하는 실행력'],
     shine:'도구와 재료를 다뤄 무언가를 완성할 때, 현장에서 직접 문제를 해결할 때',
     grow:'만든 과정을 말이나 글로 설명하는 힘'},
  I:{st:['끝까지 파고드는 호기심','자료를 비교하고 분석하는 힘','원리를 이해하는 힘'],
     shine:'왜 그런지 이유를 찾아낼 때, 복잡한 문제를 차근차근 풀 때',
     grow:'생각한 것을 실제로 해 보는 실행력과 함께 일하는 힘'},
  A:{st:['새로운 아이디어를 떠올리는 상상력','생각과 감정을 표현하는 힘','남다른 시선'],
     shine:'정해진 답이 없는 일을 할 때, 나만의 작품을 만들 때',
     grow:'마감을 지키며 끝까지 완성하는 힘'},
  S:{st:['다른 사람의 마음을 알아차리는 공감','설명하고 가르치는 힘','사람들을 함께 어울리게 하는 힘'],
     shine:'누군가에게 도움이 됐다고 느낄 때, 팀이 함께 해낼 때',
     grow:'내 마음도 돌보고 필요할 때 거절하는 힘'},
  E:{st:['앞장서서 이끄는 힘','생각을 전하는 설득력','목표를 향한 도전 정신'],
     shine:'계획을 세워 사람들과 실행할 때, 도전할 목표가 있을 때',
     grow:'다른 사람의 의견을 끝까지 듣는 힘'},
  C:{st:['꼼꼼하고 정확하게 마무리하는 힘','계획을 세우고 지키는 힘','자료를 깔끔하게 정리하는 힘'],
     shine:'맡은 일을 실수 없이 끝냈을 때, 복잡한 것을 깔끔하게 정리할 때',
     grow:'예상하지 못한 변화에 맞추는 유연함'}
};
function starDetail(tops, ria, common, id){
  var sc = scores(), task = card(id)[0][0], jobMain = ria[0];
  var who = tops.map(function(t,i){
    var m = STAR_MORE[t], st = D.stars[t];
    return '<div class="sd">'+
      '<p class="sdh"><span class="dot" style="background:'+HEX[t]+'"></span><b>'+esc(st[0])+'</b> <span class="small sub">'+(i===0?'나를 비추는 별':'함께 빛나는 별')+', '+sc[t]+'점 / 12점</span></p>'+
      '<p class="small sub" style="margin:4px 0 6px">'+esc(st[1])+'. '+esc(st[2])+'</p>'+
      '<p class="small"><b>강점</b> '+m.st.map(function(x){ return '<span class="chip">'+esc(x)+'</span>'; }).join(' ')+'</p>'+
      '<p class="small" style="margin-top:6px"><b>이럴 때 빛나요</b> '+esc(m.shine)+'</p>'+
      '<p class="small" style="margin-top:4px"><b>키우면 좋은 힘</b> '+esc(m.grow)+'</p>'+
    '</div>';
  }).join('');
  var link;
  if(common.length){
    link = common.map(function(t){ return '<li><b>'+esc(D.stars[t][0])+'</b>의 '+esc(STAR_MORE[t].st[0])+'은 이 직업의 \''+esc(task)+'\' 같은 일에서 빛나요.</li>'; }).join('');
  } else {
    link = '<li>이 직업은 <b>'+esc(D.stars[jobMain][0])+'</b>의 '+esc(STAR_MORE[jobMain].st[0])+'이 많이 필요해요.</li>'+
           '<li>처음엔 낯설 수 있지만, <b>'+esc(D.stars[tops[0]][0])+'</b>의 '+esc(STAR_MORE[tops[0]].st[0])+'으로 이 일에 나만의 시선을 더할 수 있어요.</li>';
  }
  return '<h3>나의 별 자세히</h3>'+who+'<p class="small sub" style="margin-top:10px">이 직업에서 나의 별은</p><ul class="easy">'+link+'</ul>';
}
function starCard(tops, ria, common, id){
  if(!tops.length) return '<section class="card"><h3 style="margin-top:0">나의 별과 이 직업</h3><p class="sub">흥미검사를 마치면 나의 별과 이 직업이 얼마나 가까운지 볼 수 있어요.</p></section>';
  var t1=tops[0], t2=tops[1], st=D.stars[t1], sc = scores();
  var lv = common.length>=2 ? ['아주 가까운 별자리','✨✨✨'] : common.length===1 ? ['가까운 별자리','✨✨'] : ['새로운 빛깔의 별자리','✨'];
  return '<section class="card"><h3 style="margin-top:0">나의 별과 이 직업</h3>'+
    '<div class="pair">'+
      '<div class="inset withchar">'+starImg(t1,'cardchar')+'<p class="small sub">나의 별</p><p class="insetname starc" style="--c:'+HEX[t1]+';--cd:'+HEXD[t1]+'">'+esc(st[0])+'</p>'+
        '<p class="small">'+esc(st[1])+', 흥미코드 <b>'+t1+t2+'</b></p><p class="small sub">함께 빛나는 별 '+esc(D.stars[t2][0])+'</p></div>'+
      '<div class="inset withchar">'+starImg(ria[0],'cardchar')+'<p class="small sub">이 직업의 별</p><p style="margin:8px 0;display:flex;flex-wrap:wrap;gap:6px">'+ria.split('').map(function(c){return starChip(c, common.indexOf(c)>=0);}).join('')+'</p>'+
        '<p class="small sub">✦는 나의 별과 겹치는 별</p></div>'+
    '</div>'+
    '<p style="margin-top:12px"><b class="gold">'+lv[1]+' '+lv[0]+'</b><br>'+
      (common.length ? '나의 별과 이 직업이 '+common.map(function(c){return esc(D.stars[c][0]);}).join(', ')+'을 함께 가지고 있어요.' : '나의 별과 겹치지 않지만, 새로운 나를 발견하는 계기가 될 수도 있어요.')+'</p>'+
    '<div id="zMatch" class="zchart" style="margin-top:14px"></div>'+
    starDetail(tops, ria, common, id)+
    '<h3>여섯 별의 밝기</h3>'+
    '<div class="bars" style="margin-top:10px">'+ORDER.map(function(t){
      var mine = tops.indexOf(t)>=0, job = ria.indexOf(t)>=0;
      return '<div class="bar"><span'+(mine?' style="font-weight:800"':'')+'>'+esc(D.stars[t][0])+(job?' ✦':'')+'</span><div class="track"><div class="fill" style="width:'+(sc[t]/12*100)+'%;background:'+HEX[t]+';opacity:'+(mine?1:.45)+'"></div></div><b>'+sc[t]+'</b></div>';
    }).join('')+'</div>'+
    '<p class="small sub" style="margin-top:8px">막대는 나의 검사 점수예요. ✦는 이 직업에 해당하는 별이에요.</p></section>';
}
/* 하루 일과를 세로 시간표로 */
function timeline(flow){
  var lines = flow.replace(/\n/g,' ').split('→').map(function(t){ return t.trim(); }).filter(Boolean);
  var note = '';
  if(/^\(.+?\)/.test(lines[0])){ note = lines[0].match(/^\((.+?)\)/)[1]; lines[0] = lines[0].replace(/^\(.+?\)\s*/,''); }
  return (note?'<p class="small sub">'+esc(note)+'</p>':'<p class="small sub">대표적인 근무처 한 곳을 예로 든 하루예요.</p>')+
    '<ol class="tl">'+lines.map(function(l){
      var m = l.match(/^((?:\d{1,2}:\d{2}(?:~\d{1,2}:\d{2})?)|[월화수목금토일]:|주말:|시즌 중|이른 아침|오전|점심|오후|저녁|밤)\s*/);
      var t = m ? m[1].replace(/:$/,'') : '';
      var body = m ? l.slice(m[0].length) : l;
      return '<li><span class="tt">'+esc(t)+'</span><span>'+gloss(body)+'</span></li>';
    }).join('')+'</ol>';
}
function bullets(text, max){
  return '<ul class="easy">'+text.split(/,\s*/).slice(0,max||6).map(function(t){ return '<li>'+gloss(t)+'</li>'; }).join('')+'</ul>';
}
function checklist(id, key, items){
  var done = (S.done[id] && S.done[id][key]) || [];
  return '<div class="checks">'+items.map(function(t,i){
    var on = done.indexOf(i)>=0;
    return '<label class="chk'+(on?' on':'')+'"><input type="checkbox" data-ck="'+key+'" data-i="'+i+'"'+(on?' checked':'')+'><span>'+gloss(t)+'</span></label>';
  }).join('')+'</div>';
}
/* 상세가 없는 직업: 기본 카드 값으로 만든 결정 체크 질문 */
/* 나와 맞을까요? 질문 10개: 대표 상세 질문 + 기본 카드 값 + 흥미유형 + 하는 일 */
var Q_P = ['정해진 학력보다 실력과 경험을 쌓아 가는 길이 좋나요?','2~3년 동안 전문 기술을 집중해서 배우는 길이 괜찮나요?','대학에서 4년 동안 관련 공부를 하고 싶나요?','고등학교를 마친 뒤 5~6년 동안 공부하고 훈련할 수 있나요?','대학을 마친 뒤에도 대학원이나 수련으로 7년 넘게 공부할 수 있나요?'];
var Q_H = ['정해진 시간에 규칙적으로 일하는 생활이 나에게 맞나요?','밤이나 주말에도 일하는 교대·당직 근무를 해낼 수 있나요?','일하는 시간이 들쭉날쭉하거나 마감 때 바쁜 생활도 괜찮나요?'];
var Q_B = ['','오래 앉아서 집중하는 일이 괜찮나요?','앉아서 하는 일과 몸을 쓰는 일이 섞인 하루가 좋나요?','하루 대부분 몸을 쓰고 움직이는 일이 즐거운가요?'];
var Q_S = ['','혼자 조용히 깊게 집중하는 시간이 많아도 괜찮나요?','동료와 함께 일하며 가끔 사람을 만나는 일이 좋나요?','하루 종일 여러 사람을 만나고 대화해도 힘이 나나요?'];
var Q_AI = {'상':'AI 같은 새 도구를 계속 배우며 일하는 방식이 바뀌어도 즐길 수 있나요?','중':'AI 도구를 활용하면서 사람과 현장의 일도 함께하는 것이 좋나요?','하':'기계보다 내 손과 몸으로 현장에서 직접 하는 일이 좋나요?'};
var Q_R = {R:'직접 만들고 고치고 움직이는 활동을 좋아하나요?',I:'궁금한 것을 끝까지 파고드는 것을 좋아하나요?',A:'나만의 방식으로 표현하고 만드는 것을 좋아하나요?',S:'다른 사람을 돕고 가르치는 것에서 보람을 느끼나요?',E:'앞장서서 이끌고 설득하는 것을 좋아하나요?',C:'꼼꼼하게 정리하고 계획대로 해내는 것을 좋아하나요?'};
function fitQuestions(id, d){
  var k = codes(id), j = D.jobs[id], c = card(id), q = [];
  if(d) d.check.split(' / ').forEach(function(t){ q.push(t); });
  q.push(Q_R[j[4][0]]);
  q.push('\''+c[0][0]+'\' 같은 일을 매일 해도 즐거울 것 같나요?');
  q.push(Q_P[k.p]);
  q.push(k.x ? '자격증이나 선발 시험을 꾸준히 준비할 수 있나요?' : '시험 점수보다 실력·작품·경력으로 나를 보여 주는 방식이 좋나요?');
  q.push(Q_H[k.h]); q.push(Q_S[k.s]); q.push(Q_B[k.b]); q.push(Q_AI[j[5]]);
  if(j[4][1]) q.push(Q_R[j[4][1]]);
  q.push('\''+c[1].split(',')[0].trim()+'\'에서 일하는 내 모습이 상상되나요?');
  q.push('\''+(c[0][1]||j[3])+'\' 같은 일도 해 보고 싶나요?');
  var out = []; q.forEach(function(t){ if(t && out.indexOf(t)<0) out.push(t); });
  return out.slice(0,10);
}
/* 학년별 준비 활동 5개: 대표 상세 → 직업군 활동 → 교과 → 학년 공통 진로 활동 → 흥미유형 */
var GEN_PREP = {
  e:['주니어커리어넷의 \'진로흥미탐색\'과 \'주니어 직업정보\'에서 비슷한 직업 찾아보기','가족이나 주변 어른께 그 일에 대해 묻는 \'직업인 인터뷰\' 해 보기'],
  m:['자유학기 진로탐색 활동이나 꿈길 진로체험에서 관련 일터 체험하기','커리어넷 직업흥미검사·직업적성검사로 나와 맞는지 확인하기'],
  h:['커리어넷 학과정보에서 관련 학과의 배우는 내용과 진출 분야 비교하기','꿈길 학과체험이나 대학·학과 설명회에 참여하기']
};
var SUBJ_LV = {e:{'정보':'실과','생명과학':'과학','물리':'과학','화학':'과학','지구과학':'과학','기술·가정':'실과','윤리':'도덕','역사':'사회','지리':'사회','한문':'국어'},m:{'생명과학':'과학','물리':'과학','화학':'과학','지구과학':'과학','윤리':'도덕','지리':'사회'}};
function subjAt(list, lv){ var a = String(list).split(',').map(function(t){ return t.trim(); }).filter(function(t){ return t && !/^(해당|전공)/.test(t); }); var s = a[0] || '진로'; return (SUBJ_LV[lv]||{})[s] || s; }
function bgr(t){ var s=String(t).replace(/[^가-힣A-Za-z0-9]/g,''), o={}, n=0; for(var i=0;i<s.length-1;i++){ if(!o[s.substr(i,2)]){ o[s.substr(i,2)]=1; n++; } } return {o:o,n:n}; }
function sameAct(a,b){ var A=bgr(a),B=bgr(b); if(A.n<3||B.n<3) return a===b; var n=0; for(var x in A.o) if(B.o[x]) n++; return n/Math.min(A.n,B.n) >= 0.5; }
function prepList(id, lv, d){
  /* 직업별 준비: 대표 직업 정보 → 소분류별 조사 활동 → 이 직업의 실제 일·일터·진입 경로 → 직업군 활동 → 관련 교과 (뜻이 겹치는 활동은 하나만) */
  var j = D.jobs[id], c = card(id), fam = id.slice(0,3), subj = subjAt(c[3], lv), items = [];
  var PR = window.CAREER_PREP||{}, P = PR[id] || PR[fam+'|'+j[2]], k = {e:0,m:1,h:2}[lv];
  if(d && j[8]) d[lv].split(/,\s*/).slice(0,2).forEach(function(t){ items.push(t); });
  if(P) P[k].forEach(function(t){ items.push(t); });
  var wp = c[1].split(/\s*,\s*/)[0].trim();
  items.push(lv==='e' ? '‘'+j[0]+'’ 영상이나 책을 찾아 「'+c[0][0].replace(/[.。]$/,'')+'」 장면 살펴보기'
           : lv==='m' ? '직업체험·견학으로 '+wp+' 같은 일터 가 보기'
           : '들어가는 길 미리 확인하기: '+c[2]);
  items.push(D.famact[fam][lv]);
  items.push(lv==='e' ? subj+' 시간에 '+j[0]+'의 일과 이어지는 내용 찾아보기'
           : lv==='m' ? subj+' 수행평가나 탐구 주제를 '+j[0]+'의 일과 연결해 보기'
           : '고교학점제에서 '+subj+' 관련 선택과목을 골라 듣기');
  items.push(lv==='e' ? '‘'+j[0]+'’에게 묻고 싶은 질문 세 가지 적어 보기'
           : lv==='m' ? '‘'+j[0]+'’ 인터뷰 기사나 영상을 보고 알게 된 점 정리하기'
           : '‘'+j[0]+'’ 관련 학과의 교육과정을 찾아 나만의 진로 로드맵 만들기');
  var out = []; items.forEach(function(t){ if(t && !out.some(function(o){ return sameAct(o,t); })) out.push(t); });
  return out.slice(0,5);
}
var GROUPS = [['what','무슨 일을 하나요?'],['how','어떻게 될 수 있나요?'],['fit','나와 맞을까요?']];
function groupBody(id, g, d){
  var j = D.jobs[id], c = card(id), ai = j[5];
  if(g==='what'){
    if(d) return '<h3 style="margin-top:0">'+ui('i-check','h3ic')+'자세히 하는 일</h3><ul class="easy">'+d.tasks.split('\n').map(function(t){ return '<li>'+gloss(t.replace(/^[①-⑳]\s*/,''))+'</li>'; }).join('')+'</ul>'+
      '<h3>'+ui('i-clock','h3ic')+'하루 일과</h3>'+timeline(d.flow)+
      '<h3>'+ui('i-place','h3ic')+'일하는 곳과 시간</h3><dl class="kv"><dt>일하는 곳</dt><dd>'+gloss(d.place)+'</dd><dt>근무 시간</dt><dd>'+gloss(d.time)+'</dd></dl>';
    return '<h3 style="margin-top:0">'+ui('i-check','h3ic')+'하는 일</h3><ul class="easy">'+[j[3]].concat(c[0]).filter(function(t,i,a){ var n=function(x){ return x.replace(/[·,\s.]/g,''); }; for(var q=0;q<i;q++) if(n(a[q])===n(t)) return false; return true; }).map(function(t){ return '<li>'+gloss(t)+'</li>'; }).join('')+'</ul>'+
      '<dl class="kv" style="margin-top:10px"><dt>일하는 곳</dt><dd>'+gloss(c[1])+'</dd><dt>근무 시간</dt><dd>'+HOURS[codes(id).h]+'</dd></dl>'+
      '<p class="notice small" style="margin-top:12px">하루 일과 같은 더 자세한 이야기는 대표 직업에만 있어요. 같은 갈래의 다른 직업이나 커리어넷에서 더 살펴볼 수 있어요.</p>';
  }
  if(g==='how'){
    var lv = S.level || 'e';
    var html = '<h3 style="margin-top:0">'+ui('i-path','h3ic')+'되는 방법</h3>'+
      (d ? '<dl class="kv"><dt>학력과 자격</dt><dd>'+gloss(d.edu)+'</dd><dt>들어가는 길</dt><dd>'+gloss(d.route)+'</dd><dt>관련 학과</dt><dd>'+gloss(d.major)+'</dd><dt>관련 교과</dt><dd>'+esc(d.subj)+'</dd></dl>'
         : '<dl class="kv"><dt>들어가는 길</dt><dd>'+gloss(c[2])+'</dd><dt>관련 교과</dt><dd>'+esc(c[3])+'</dd></dl>');
    html += '<h3>'+ui(LVICON[lv],'h3ic grow')+LEVELS[lv]+'인 지금 해 볼 일</h3><p class="small sub">해 본 것에 표시해 두면 이 기기에 남아요.</p>'+checklist(id, 'now', prepList(id, lv, d));
    html += '<details class="more"><summary>다른 학년의 준비도 보기</summary>'+['e','m','h'].filter(function(k){return k!==lv;}).map(function(k){
      return '<h3>'+ui(LVICON[k],'h3ic grow')+LEVELS[k]+'</h3><ol class="preplist">'+prepList(id, k, d).map(function(t){ return '<li>'+gloss(t)+'</li>'; }).join('')+'</ol>'; }).join('')+'</details>';
    return html;
  }
  /* fit */
  var h = '';
  if(d) h += '<div class="pc2"><div><h3 style="margin-top:0">'+ui('i-scale','h3ic')+'좋은 점</h3>'+bullets(d.pro,4)+'</div><div><h3 style="margin-top:0">힘든 점</h3>'+bullets(d.con,4)+'</div></div>';
  h += '<h3>스스로 점검해 보기 <span class="fitscore" id="fitScore"></span></h3><p class="small sub">10개 질문에 솔직하게 "그렇다"면 표시해 보세요. 많이 표시할수록 나와 잘 맞을 가능성이 커요.</p>'+checklist(id, 'fit10', fitQuestions(id, d));
  h += '<h3>'+ui('i-ai','h3ic')+'AI와 이 직업</h3><p>AI가 일을 바꾸는 정도 <b class="ai-'+ai+'">'+AI_WORD[ai]+'</b>. '+esc(AI_TXT[ai])+'</p>';
  if(d) h += '<p class="small sub" style="margin-top:8px">AI와 함께하는 방법</p><p>'+gloss(d.ai_use)+'</p><p class="small sub" style="margin-top:8px">AI로 달라지는 일</p><p>'+gloss(d.ai_chg)+'</p>';
  return h;
}
function similar(id){
  var r = D.jobs[id][4].slice(0,2).split('').sort().join(''), fam = D.jobs[id][1], out = [];
  var keys = Object.keys(D.jobs);
  var seed = parseInt(id.replace(/\D/g,''),10);
  for(var n=0;n<keys.length && out.length<4;n++){
    var k = keys[(seed*7 + n*37) % keys.length], jj = D.jobs[k];
    if(k!==id && jj[1]!==fam && jj[4].slice(0,2).split('').sort().join('')===r && out.indexOf(k)<0) out.push(k);
  }
  return out;
}
/* 직업 캐릭터 — 갈래별 조각 그림에서 칸을 잘라 보여 줌.
   · 큰 그림 Fxx-1~4.webp: 직업 10명씩(5열×2행) → 직업 설명·타로 카드·비교
   · 작은 그림 Fxx-s.webp: 갈래 전체(6열) → 목록 썸네일
   화면 가까이 올 때만 그 조각을 내려받고(지연 로딩), 한 번 받은 조각은 다시 받지 않아요.
   캐릭터가 없는 직업은 별/갈래 그림으로 대신해요. */
var JC = {}, JCF = window.JOB_CHARS || {};
Object.keys(JCF).forEach(function(F){ JCF[F].ids.forEach(function(n){ JC[F+'-'+(n<10?'0':'')+n]=1; }); });
function jobChar(id, cls, small){
  if(!JC[id]) return '';
  var F=id.slice(0,3), j=parseInt(id.slice(4),10)-1, url, size, pos;
  if(small){ var R=JCF[F].r, c=j%6, r=Math.floor(j/6);
    url='assets/skin/jobs/'+F+'-s.webp'; size='600% '+(R*100)+'%';
    pos=(c/5*100).toFixed(3)+'% '+(R>1?(r/(R-1)*100).toFixed(3):'0')+'%';
  } else { var k=Math.floor(j/10), i=j%10;
    url='assets/skin/jobs/'+F+'-'+(k+1)+'.webp'; size='500% 200%';
    pos=((i%5)/4*100)+'% '+(Math.floor(i/5)*100)+'%';
  }
  return '<span class="'+cls+' jcimg" aria-hidden="true" data-src="'+url+'" style="background-size:'+size+';background-position:'+pos+'"></span>';
}
(function(){
  var got={}, io=null;
  function show(el){ var u=el.getAttribute('data-src'); if(!u) return; el.removeAttribute('data-src');
    function on(){ el.style.backgroundImage='url('+u+')'; el.classList.add('on'); }
    if(got[u]===true) return on();
    if(got[u]) return got[u].push(on);
    got[u]=[on]; var im=new Image();
    im.onload=im.onerror=function(){ var q=got[u]; got[u]=true; q.forEach(function(f){ f(); }); };
    im.src=u; }
  if('IntersectionObserver' in window) io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ io.unobserve(e.target); show(e.target); } }); },{rootMargin:'300px 0px'});
  function scan(root){ var ns=(root.querySelectorAll?root.querySelectorAll('.jcimg[data-src]'):[]); for(var i=0;i<ns.length;i++){ io?io.observe(ns[i]):show(ns[i]); } }
  new MutationObserver(function(ms){ ms.forEach(function(m){ for(var i=0;i<m.addedNodes.length;i++){ var n=m.addedNodes[i]; if(n.nodeType===1){ if(n.matches&&n.matches('.jcimg[data-src]')) io?io.observe(n):show(n); scan(n); } } }); }).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('DOMContentLoaded',function(){ scan(document); });
})();
function jobItem(k, extra){ var j = D.jobs[k]; return '<button class="jobitem" data-j="'+k+'">'+(JC[k]?jobChar(k,'jithumb',true):famIcon(k.slice(0,3),'jithumb fam'))+'<span class="jitext"><b>'+esc(j[0])+'</b><br><span class="small sub">'+esc(extra||j[3])+'</span></span><span aria-hidden="true">›</span></button>'; }
function vJob(id, grp, fresh){
  var j = D.jobs[id]; if(!j){ S.view='branch'; return route(); }
  var name=j[0], fam=j[1], sub=j[2], desc=j[3], ria=j[4], ai=j[5], dkey=j[6], exact=j[8];
  var tops = answered()===36 ? myTop() : [];
  var common = ria.split('').filter(function(c){return tops.indexOf(c)>=0;});
  var saved = S.saved.indexOf(id) >= 0, d = dkey ? D.details[dkey] : null;
  grp = grp || 'what';
  var burst = fresh===false ? '' : '<svg class="burst" viewBox="0 0 90 90" aria-hidden="true">'+[0,45,90,135,180,225,270,315].map(function(a){ var r=a*Math.PI/180; return '<line x1="'+(45+Math.cos(r)*14)+'" y1="'+(45+Math.sin(r)*14)+'" x2="'+(45+Math.cos(r)*36)+'" y2="'+(45+Math.sin(r)*36)+'"/>'; }).join('')+'<circle cx="45" cy="45" r="5"/></svg>';
  var html = '<div class="jobgrid"><div class="col">'+
   '<section class="sky jobhead tarothead'+(JC[id]?' haschar':'')+'">'+burst+(JC[id] ? '<div class="jhpair">'+jobChar(id,'jhjob')+starImg(ria[0],'jhstar')+'</div>' : starImg(ria[0],'jhchar'))+
     '<p class="sub small famline">'+famIcon(id.slice(0,3),'famhead')+'<span>'+esc(fam)+'<br>'+esc(sub)+'</span></p>'+
     '<h1 style="margin-top:6px">'+esc(name)+'</h1>'+
     '<p style="font-size:calc(19px*var(--fs))">'+gloss(desc)+'</p>'+
     '<p style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px">'+ria.split('').map(function(c){return starChip(c,false);}).join('')+'<span class="badge pink">AI가 일을 바꾸는 정도 '+AI_WORD[ai]+'</span></p>'+
     '<div class="row" style="margin-top:14px">'+
       '<button class="btn sm" id="saveJob">'+(saved?'담은 직업에서 빼기':'내 별자리에 담기')+'</button>'+
       '<button class="btn ghost sm" id="backQ">마지막 질문으로</button>'+
       '<button class="btn ghost sm" id="newQ">다른 갈래 찾기</button>'+
     '</div></section>'+
   glance(id)+
   starCard(tops, ria, common, id)+'</div><div class="col">'+
   '<section class="card" id="detail">'+
     (d && !exact ? '<p class="notice small">자세한 이야기는 같은 계열 대표 직업 <b>'+esc(d.n)+'</b>의 정보예요. 위의 한눈에 보기는 '+esc(name)+'만의 정보예요.</p>' : '')+
     '<div class="seg" role="tablist">'+GROUPS.map(function(g){ return '<button role="tab" aria-selected="'+(g[0]===grp)+'" class="'+(g[0]===grp?'on':'')+'" data-grp="'+g[0]+'">'+ui({what:'i-check',how:'i-path',fit:'i-fit'}[g[0]],'tabic')+g[1]+'</button>'; }).join('')+'</div>'+
     '<div id="grpBody">'+groupBody(id, grp, d)+'</div>'+
     '<p class="small sub" style="margin-top:12px">밑줄 친 낱말에 마우스를 올리거나 누르면 뜻이 말풍선으로 나와요.</p>'+
   '</section>';
  var sib = Object.keys(D.jobs).filter(function(k){ return k!==id && D.jobs[k][1]===fam && D.jobs[k][2]===sub; });
  html += '<section class="card"><h3 style="margin-top:0">같은 갈래의 다른 직업</h3><div class="joblist">'+sib.map(function(k){ return jobItem(k); }).join('')+'</div></section>';
  var sim = similar(id);
  if(sim.length) html += '<section class="card"><h3 style="margin-top:0">다른 갈래의 닮은 직업</h3><p class="small sub">흥미유형이 같은 직업이에요. 하는 일은 달라도 좋아하는 활동이 비슷해요.</p><div class="joblist">'+sim.map(function(k){ return jobItem(k, D.jobs[k][1]+'  '+D.jobs[k][3]); }).join('')+'</div></section>';
  view.innerHTML = html + '</div></div>';
  jobCharts(id, tops, ria);
  document.getElementById('readBtn').onclick = function(){ speak(glanceText(id), this); };
  document.getElementById('saveJob').onclick = function(){
    var k = S.saved.indexOf(id), btn = this;
    if(k>=0){ S.saved.splice(k,1); toast('담은 직업에서 뺐어요'); btn.textContent='내 별자리에 담기'; }
    else { S.saved.push(id); toast('내 별자리에 담았어요'); sparks(btn); btn.textContent='담은 직업에서 빼기'; }
    save();
  };
  document.getElementById('backQ').onclick = function(){ if(S.path.length && isJob(curNode())) S.path.pop(); S.view='branch'; save(); go(); top(); };
  document.getElementById('newQ').onclick = function(){ S.path=[]; S.view='branch'; save(); go(); top(); };
  view.querySelectorAll('[data-grp]').forEach(function(b){ b.onclick=function(){
    view.querySelectorAll('[data-grp]').forEach(function(x){ x.classList.toggle('on', x===b); x.setAttribute('aria-selected', x===b); });
    document.getElementById('grpBody').innerHTML = groupBody(id, b.dataset.grp, d); bindChecks(id);
  }; });
  bindChecks(id);
  view.querySelectorAll('[data-j]').forEach(function(b){ b.onclick=function(){ if('speechSynthesis' in window) speechSynthesis.cancel(); S.view='job'; S.viewJob=b.dataset.j; save(); go(); top(); }; });
}
function fitScore(id){
  var el = document.getElementById('fitScore'); if(!el) return;
  var n = ((S.done[id]||{}).fit10||[]).length;
  el.textContent = n+' / 10'; el.dataset.n = n;
}
function matchPct(tops, ria){
  if(!tops.length) return null;
  var sc = scores(), w = [3,2,1], num = 0, den = 0;
  ria.split('').forEach(function(t,i){ num += sc[t]*w[i]; den += 12*w[i]; });
  return Math.round(num/den*100);
}
function jobCharts(id, tops, ria){
  if(!window.ZTD) return;
  var prof = jobProfile(id), mx = prof.slice().sort(function(a,b){ return b[1]-a[1]; })[0][0];
  var said = {'준비 기간':'오래 준비해야 하는 일이에요','자격·시험':'자격과 시험이 중요한 일이에요','몸 쓰기':'몸을 많이 쓰는 일이에요','사람 만나기':'사람을 많이 만나는 일이에요','AI 변화':'AI와 함께 바뀌어 가는 일이에요'};
  try{ ZTD.radar(document.getElementById('zJob'), {title:'일의 성격', subtitle:'다섯 가지 기준으로 본 이 직업 (높을수록 많이)', takeaway:said[mx], max:100, levels:4, highlight:D.jobs[id][0], height:260,
    data: prof.map(function(p){ return {axis:p[0], series:D.jobs[id][0], value:Math.round(p[1])}; }), aria:'이 직업의 일의 성격 레이더 차트'}); }catch(e){}
  var m = matchPct(tops, ria), el = document.getElementById('zMatch');
  if(el && m!==null){
    try{ ZTD.gauge(el, {title:'나의 별과 맞는 정도', subtitle:'이 직업의 별에 해당하는 나의 검사 점수로 계산', value:m, label:'맞는 정도', bands:[40,70], height:210,
      takeaway: m>=70?'아주 잘 맞는 별자리예요':m>=40?'꽤 가까운 별자리예요':'새로운 빛깔의 별자리예요', aria:'나의 별과 이 직업이 맞는 정도 '+m+'퍼센트'}); }catch(e){}
  }
}
function bindChecks(id){
  fitScore(id);
  view.querySelectorAll('[data-ck]').forEach(function(cb){ cb.onchange = function(){
    S.done[id] = S.done[id] || {}; var arr = S.done[id][cb.dataset.ck] = S.done[id][cb.dataset.ck] || [], i = +cb.dataset.i, p = arr.indexOf(i);
    if(cb.checked && p<0) arr.push(i); if(!cb.checked && p>=0) arr.splice(p,1);
    cb.parentNode.classList.toggle('on', cb.checked); save(); fitScore(id);
  }; });
}

/* ---------- 화면: 담은 직업 + 나란히 비교 ---------- */
var pick = [];
function vSaved(){
  pick = pick.filter(function(k){ return S.saved.indexOf(k)>=0; });
  view.innerHTML = '<section class="card"><h2>내 별자리에 담은 직업</h2>'+
    (S.saved.length?'<p class="small sub">비교하고 싶은 직업을 2~3개 골라 보세요.</p><div class="joblist">'+S.saved.map(function(k){ var j=D.jobs[k]; if(!j) return '';
        var on = pick.indexOf(k)>=0;
        return '<div class="pickrow"><label class="pickbox"><input type="checkbox" data-p="'+k+'"'+(on?' checked':'')+' aria-label="'+esc(j[0])+' 비교에 넣기"></label>'+jobItem(k)+'</div>'; }).join('')+'</div>'+
      '<div class="row" style="margin-top:14px"><button class="btn sm" id="cmpBtn"'+(pick.length<2?' disabled style="opacity:.45"':'')+'>고른 직업 나란히 비교하기 ('+pick.length+'/3)</button></div>'
     :'<div class="guide">'+ui('guide-bag','guideimg')+'<p class="sub">아직 담은 직업이 없어요. 갈래 길에서 마음에 드는 직업을 만나면 담아 보세요.</p></div>')+
    '<div class="row" style="margin-top:12px"><button class="btn ghost sm" id="goBack">돌아가기</button></div></section><div id="cmp"></div>';
  view.querySelectorAll('[data-p]').forEach(function(cb){ cb.onchange=function(){
    var k=cb.dataset.p, i=pick.indexOf(k);
    if(cb.checked){ if(pick.length>=3){ cb.checked=false; toast('비교는 3개까지 할 수 있어요'); return; } pick.push(k); } else if(i>=0) pick.splice(i,1);
    vSaved();
  }; });
  view.querySelectorAll('[data-j]').forEach(function(b){ b.onclick=function(){ S.view='job'; S.viewJob=b.dataset.j; save(); go(); top(); }; });
  var cb = document.getElementById('cmpBtn'); if(cb) cb.onclick = function(){ if(pick.length>=2) compare(); };
  document.getElementById('goBack').onclick = function(){ S.view = S.prevView || null; save(); go(); };
}
var YEARS = [0, 2.5, 4, 5.5, 7];
function fitWho(k){
  /* 직업의 성격 코드와 대표 별로 "이런 사람에게 잘 맞아요"를 만듦 */
  var c = codes(k), t = D.jobs[k][4][0], out = [];
  out.push({R:'손으로 만들고 고치는 게 즐거운 사람',I:'궁금한 걸 끝까지 파고드는 사람',A:'나만의 방식으로 표현하고 싶은 사람',S:'다른 사람을 돕고 가르치는 게 보람찬 사람',E:'앞장서서 이끌고 설득하는 게 좋은 사람',C:'계획대로 꼼꼼히 해내는 게 편한 사람'}[t]);
  out.push(c.s>=3?'여러 사람을 만나고 대화하는 게 힘이 되는 사람':c.s<=1?'혼자 집중하는 시간이 편한 사람':'혼자 일과 함께 하는 일을 둘 다 즐기는 사람');
  out.push(c.b>=3?'몸을 많이 움직여도 지치지 않는 사람':c.b<=1?'앉아서 오래 집중할 수 있는 사람':'적당히 움직이며 일하고 싶은 사람');
  if(c.p>=3) out.push('오랜 시간 꾸준히 공부할 끈기가 있는 사람');
  if(c.h>=1) out.push(c.h===1?'교대·당직처럼 바뀌는 시간에도 적응할 수 있는 사람':'바쁜 시기와 여유로운 시기가 번갈아 와도 괜찮은 사람');
  return out;
}
function goodHard(k){
  var j = D.jobs[k], d = j[6] && j[8] ? D.details[j[6]] : null, c = codes(k), good = [], hard = [];
  if(d && d.pro){ good = d.pro.split(/,\s*/).slice(0,3); hard = (d.con||'').split(/,\s*/).slice(0,3); return [good, hard]; }
  if(c.p<=1) good.push('비교적 빨리 일을 시작할 수 있어요'); else hard.push('되기까지 오래 준비해야 해요');
  if(c.x) hard.push('자격증이나 시험을 통과해야 해요'); else good.push('꼭 필요한 시험이 없어 길이 다양해요');
  if(c.h===0) good.push('일하는 시간이 규칙적이에요'); else hard.push(c.h===1?'교대·야간·주말 근무가 있을 수 있어요':'마감 때 몰아서 바쁠 수 있어요');
  if(j[5]==='상') hard.push('AI 때문에 일하는 방식이 크게 바뀔 수 있어요'); else if(j[5]==='하') good.push('AI가 대신하기 어려운 일이 많아요');
  if(c.s>=3) good.push('사람들과 함께하며 보람을 느끼기 쉬워요');
  if(c.b>=3) hard.push('체력이 많이 필요해요');
  return [good.slice(0,3), hard.slice(0,3)];
}
function compare(){
  var tops = answered()===36 ? myTop() : [];
  var names = pick.map(function(k){ return D.jobs[k][0]; });
  var mp = pick.map(function(k){ return tops.length ? matchPct(tops, D.jobs[k][4]) : null; });
  var C = pick.map(codes);
  function arg(f, best){ var v = C.map(f), m = best==='max'?Math.max.apply(null,v):Math.min.apply(null,v); var idx = v.map(function(x,i){return x===m?i:-1;}).filter(function(i){return i>=0;}); return idx.length===v.length ? -1 : idx[0]; }
  /* 한눈에 요약: 차이가 있는 것만 문장으로 */
  var sums = [];
  if(tops.length){ var mi = mp.indexOf(Math.max.apply(null, mp)); sums.push(['나의 별과 가장 가까운 직업', names[mi], mp[mi]+'%']); }
  var q = arg(function(c){return c.p;}, 'min'); if(q>=0) sums.push(['가장 빨리 도전할 수 있는 직업', names[q], '고교 졸업 후 '+PREP[C[q].p]]);
  q = arg(function(c){return c.s;}, 'max'); if(q>=0) sums.push(['사람을 가장 많이 만나는 직업', names[q], '사람 만나기 '+LVL3[C[q].s]]);
  q = arg(function(c){return c.b;}, 'max'); if(q>=0) sums.push(['몸을 가장 많이 쓰는 직업', names[q], '몸 쓰기 '+LVL3[C[q].b]]);
  q = arg(function(c){return c.h;}, 'min'); if(q>=0) sums.push(['시간이 가장 규칙적인 직업', names[q], HOURS[C[q].h]]);
  /* 공통점 */
  var starSets = pick.map(function(k){ return D.jobs[k][4].split(''); });
  var sharedStars = ORDER.filter(function(t){ return starSets.every(function(s){ return s.indexOf(t)>=0; }); });
  var subjSets = pick.map(function(k){ return card(k)[3].split(',').map(function(x){return x.trim();}); });
  var sharedSubj = subjSets[0].filter(function(x){ return subjSets.every(function(s){ return s.indexOf(x)>=0; }); });
  var sameFam = pick.every(function(k){ return D.jobs[k][1]===D.jobs[pick[0]][1]; });
  var commons = [];
  if(sameFam) commons.push('모두 <b>'+esc(D.jobs[pick[0]][1])+'</b> 직업군이에요.');
  if(sharedStars.length) commons.push('모두 <b>'+sharedStars.map(function(t){return esc(D.stars[t][0]);}).join(', ')+'</b>의 흥미를 가지고 있어요.');
  if(sharedSubj.length) commons.push('<b>'+sharedSubj.map(esc).join(', ')+'</b> 과목이 함께 도움이 돼요.');
  if(!commons.length) commons.push('서로 꽤 다른 갈래의 직업이에요. 아래에서 어떤 점이 다른지 살펴보세요.');

  var ROWS = [
    ['하는 일', function(k){ var c=card(k); return '<ul class="easy">'+[D.jobs[k][3]].concat(c[0]).map(function(t){return '<li>'+gloss(t)+'</li>';}).join('')+'</ul>'; }],
    ['일하는 곳', function(k){ return gloss(card(k)[1]); }],
    ['근무 시간', function(k){ return esc(HOURS[codes(k).h]); }],
    ['되는 길', function(k){ return gloss(card(k)[2]); }],
    ['준비 기간·시험', function(k){ var c=codes(k); return '고교 졸업 후 <b>'+PREP[c.p]+'</b><br>'+(c.x?'자격증·선발 시험이 <b>꼭 필요</b>해요':'꼭 필요한 시험은 <b>없어요</b>'); }],
    ['관련 교과', function(k){ return card(k)[3].split(',').map(function(x){return '<span class="chip">'+esc(x.trim())+'</span>';}).join(' '); }],
    ['AI와 함께', function(k){ var a=D.jobs[k][5]; return 'AI가 일을 바꾸는 정도 <b>'+AI_WORD[a]+'</b><br><span class="small sub">'+(a==='상'?'AI를 잘 다루는 능력이 특히 중요해져요':a==='중'?'일부 일을 AI가 돕고, 사람의 판단이 중요해요':'사람이 직접 해야 하는 일이 많아요')+'</span>'; }],
    ['이런 사람에게 잘 맞아요', function(k){ return '<ul class="easy">'+fitWho(k).map(function(t){return '<li>'+gloss(t)+'</li>';}).join('')+'</ul>'; }],
    ['좋은 점', function(k){ return '<ul class="easy good">'+goodHard(k)[0].map(function(t){return '<li>'+gloss(t)+'</li>';}).join('')+'</ul>'; }],
    ['어려운 점', function(k){ return '<ul class="easy hard">'+goodHard(k)[1].map(function(t){return '<li>'+gloss(t)+'</li>';}).join('')+'</ul>'; }],
    ['고등학생 때 해 볼 일', function(k){ var j=D.jobs[k], d=j[6]?D.details[j[6]]:null; return gloss(prepList(k,'h',d)[0]); }]
  ];
  var n = pick.length;
  document.getElementById('cmp').innerHTML =
   '<section class="card cmpwrap"><h2 style="margin-top:0">나란히 비교</h2>'+
   '<div class="cmpheads" style="--n:'+n+'">'+pick.map(function(k,i){ var j=D.jobs[k], t=j[4][0];
      return '<div class="cmphead"><span class="jtnum">'+['Ⅰ','Ⅱ','Ⅲ'][i]+'</span>'+(JC[k]?jobChar(k,'cmpchar cmpjob'):starImg(t,'cmpchar'))+'<b>'+esc(j[0])+'</b><span class="small sub">'+esc(j[1])+'</span>'+
        '<span class="cmpstars">'+j[4].split('').map(function(c){return starChip(c, tops.indexOf(c)>=0);}).join('')+'</span></div>'; }).join('')+'</div>'+
   '<div class="cmpsum">'+sums.map(function(s){ return '<div class="sumtile"><p class="tlab">'+s[0]+'</p><p class="tb">'+esc(s[1])+'</p><p class="ts">'+esc(s[2])+'</p></div>'; }).join('')+'</div>'+
   '<div class="notice" style="margin-top:12px"><b>공통점</b> '+commons.join(' ')+'</div>'+
   '<div class="cmpcharts">'+
     (tops.length?'<div id="zc1" class="zchart"></div>':'')+
     '<div id="zc4" class="zchart"></div>'+
   '</div>'+
   '<h3>일의 성격 나란히 보기</h3><p class="small sub">여섯 가지 기준이에요. 바깥쪽일수록 많이·길게 해당해요. 모양이 비슷할수록 비슷한 성격의 일이에요.</p>'+
   '<div class="radargrid" style="--n:'+n+'">'+pick.map(function(k,i){ return '<div id="zr'+i+'" class="zchart"></div>'; }).join('')+'</div>'+
   '<h3>직업을 이루는 별</h3><p class="small sub">각 직업의 흥미유형이에요. 첫째 별이 가장 크게, 셋째 별이 가장 작게 차지해요. 같은 별이 많을수록 좋아하는 활동이 비슷해요.</p>'+
   '<div class="starmix">'+pick.map(function(k,i){ var r=D.jobs[k][4], w=[3,2,1], tot=r.split('').reduce(function(a,c,ix){return a+w[ix];},0);
      return '<div class="mixrow"><span class="mixname">'+['Ⅰ','Ⅱ','Ⅲ'][i]+' '+esc(names[i])+'</span><div class="mixbar">'+r.split('').map(function(t,ix){
        var mine = tops.indexOf(t)>=0;
        return '<span class="mixseg'+(mine?' mine':'')+'" style="flex:'+w[ix]+';background:'+HEX[t]+'"><b>'+esc(D.stars[t][0])+(mine?' ✦':'')+'</b><i>'+Math.round(w[ix]/tot*100)+'%</i></span>'; }).join('')+'</div></div>'; }).join('')+
   (tops.length?'<p class="small sub">✦는 나의 별(나를 비추는 별·함께 빛나는 별)과 같은 별이에요.</p>':'')+'</div>'+
   '<h3>항목별로 자세히</h3>'+
   '<div class="cmptable" style="--n:'+n+'">'+
     '<div class="ctr chead"><div class="ctl"></div>'+pick.map(function(k,i){ return '<div class="ctc"><b>'+['Ⅰ','Ⅱ','Ⅲ'][i]+' '+esc(D.jobs[k][0])+'</b></div>'; }).join('')+'</div>'+
     ROWS.map(function(r){ return '<div class="ctr"><div class="ctl">'+r[0]+'</div>'+pick.map(function(k,i){ return '<div class="ctc"><span class="ctjob">'+['Ⅰ','Ⅱ','Ⅲ'][i]+' '+esc(D.jobs[k][0])+'</span>'+r[1](k)+'</div>'; }).join('')+'</div>'; }).join('')+
   '</div>'+
   '<p class="small sub" style="margin-top:10px">어느 쪽이 더 좋은 직업이라는 뜻은 아니에요. 나에게 중요한 기준이 무엇인지 생각해 보세요.</p></section>';
  if(window.ZTD){
    try{
      if(tops.length){ var mx = names[mp.indexOf(Math.max.apply(null, mp))];
        ZTD.bar(document.getElementById('zc1'), {title:'나의 별과 맞는 정도', subtitle:'흥미검사 점수로 계산한 비율', takeaway: mx+'이(가) 나와 가장 가까워요', unit:'%', height:70+n*46,
          data: pick.map(function(k,i){ return {x:names[i], y:mp[i]}; }), highlight:mx, aria:'직업별 나의 별과 맞는 정도'}); }
      var axes = [['준비 기간',function(c){return c.p/4*100;}],['자격·시험',function(c){return c.x?100:20;}],['몸 쓰기',function(c){return (c.b-1)/2*100;}],['사람 만나기',function(c){return (c.s-1)/2*100;}],['불규칙한 시간',function(c){return c.h/2*100;}],['AI 변화',null]];
      var said = {'준비 기간':'오래 준비하는 일','자격·시험':'자격·시험이 중요한 일','몸 쓰기':'몸을 많이 쓰는 일','사람 만나기':'사람을 많이 만나는 일','불규칙한 시간':'시간이 불규칙한 일','AI 변화':'AI와 함께 바뀌는 일'};
      pick.forEach(function(k,i){
        var vals = axes.map(function(a){ return [a[0], Math.round(a[1] ? a[1](C[i]) : ({'상':100,'중':55,'하':15})[D.jobs[k][5]])]; });
        var top = vals.slice().sort(function(a,b){return b[1]-a[1];})[0][0];
        ZTD.radar(document.getElementById('zr'+i), {title:['Ⅰ','Ⅱ','Ⅲ'][i]+' '+names[i], subtitle:'일의 성격', takeaway:said[top], max:100, levels:4, height:230, highlight:names[i],
          data: vals.map(function(v){ return {axis:v[0], series:names[i], value:v[1]}; }), aria:names[i]+' 일의 성격 레이더 차트'});
      });
      var yr = pick.map(function(k,i){ return {x:names[i], y:YEARS[C[i].p]}; }), ymax = Math.max.apply(null, yr.map(function(r){return r.y;}));
      ZTD.bar(document.getElementById('zc4'), {title:'되기까지 걸리는 시간', subtitle:'고등학교 졸업 후 대략적인 준비 기간', takeaway: yr.every(function(r){return r.y===ymax;}) ? (ymax ? '모두 약 '+ymax+'년 준비해요' : '모두 바로 도전할 수 있어요') : '가장 오래 준비하는 직업은 '+yr.filter(function(r){return r.y===ymax;})[0].x+'예요', unit:'년', height:70+n*46, data:yr, aria:'직업별 준비 기간'});
    }catch(e){ console.log(e); }
  }
  document.getElementById('cmp').scrollIntoView({behavior:CALM?'auto':'smooth'});
}

/* ---------- 라우팅 ---------- */
function route(){
  save();
  var v = !S.level ? 'main' : S.view==='saved' ? 'main' : (answered()<36 && S.view!=='job') ? 'test' : S.view==='job' ? 'main' : S.view==='branch' ? 'branch' : 'result';
  document.body.dataset.view = v;
  if(!S.level) return vLevel();
  if(S.view==='saved') return vSaved();
  if(answered() < 36 && S.view!=='job'){ S.view=null; return vTest(); }
  if(S.view==='job') return vJob(S.viewJob || S.lastJob);
  if(S.view==='branch') return vBranch();
  S.view='result'; return vResult();
}
document.getElementById('starNav').onclick = function(){ S.view='result'; save(); go(); top(); };
document.getElementById('savedNav').onclick = function(){ if(S.view!=='saved') S.prevView = S.view; S.view='saved'; save(); go(); top(); };
route();
})();

/* 큰 글씨(이름·제목·숫자)가 두 줄로 넘어가지 않도록 칸 너비에 맞춰 글자 크기를 줄임 (최소 60%) */
var FIT_SEL = '.jobhead h1, .starname, .jtname, .tile .tb, .sumtile .tb, .cmphead b, .insetname, .tname, .rcard, .tarot h2, .mixname, .chead .ctc b, .brand, .tlabel, .consname';
function fitText(root){
  (root||document).querySelectorAll(FIT_SEL).forEach(function(el){
    el.style.fontSize = '';
    var cs = getComputedStyle(el), base = parseFloat(cs.fontSize), ws = el.style.whiteSpace;
    el.style.whiteSpace = 'nowrap';
    var avail = el.clientWidth, need = el.scrollWidth;
    if(avail > 0 && need > avail + 1){
      el.style.fontSize = Math.max(base*0.6, Math.floor(base * avail / need * 0.98)) + 'px';
    }
    el.style.whiteSpace = ws;
  });
}
(function(){
  var t = null, run = function(){ clearTimeout(t); t = setTimeout(function(){ fitText(document); }, 60); };
  try{ new MutationObserver(run).observe(document.getElementById('view') || document.body, {childList:true, subtree:true}); }catch(e){}
  window.addEventListener('resize', run);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  run();
})();
