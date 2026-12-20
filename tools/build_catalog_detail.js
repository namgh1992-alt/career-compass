// 직업 도감 세부 정보 조각 만들기: assets/catalog/Fxx.js (갈래별, 그 갈래 직업을 열 때만 불러옴)
// 커리어넷 직업백과 상세 항목 이름에 맞춰 앱이 가진 자료를 정리해요.
//   하는 일(work) · 일하는 곳 · 입직 및 취업 방법(recruit) · 정규교육과정/관련 자격(curriculum/certificate)
//   관련 학과(depart) · 관련 교과 · 진로탐색활동(research) · 직업전망(forecast)
global.window = {};
require(''+__dirname+'/../assets/data.js');
require(''+__dirname+'/../assets/prep.js');
const D = window.CAREER_DATA, PREPD = window.CAREER_PREP || {}, fs = require('fs');
const PREP = ['정해진 학력 없음','2~3년','4년(대학)','5~6년','7년 이상'];
const HOURS = ['규칙적인 시간','교대·당직 있음','불규칙하거나 마감 때 바쁨'];
const LV3 = ['적은 편','보통','많은 편'];
const AI_TXT = {
  '상':'일의 상당 부분이 문서, 데이터, 코드, 디지털 콘텐츠를 다루는 일이라 AI 도구가 일하는 방식을 직접 바꾸고 있어요.',
  '중':'기록, 분석, 자료 만들기 같은 일부 업무에 AI가 쓰이지만 사람을 직접 만나거나 현장에서 하는 일이 핵심이에요.',
  '하':'몸을 쓰는 일, 현장 대응, 직접 돌봄, 손기술이 중심이라 AI는 도와주는 도구로 쓰여요.'
};
// 앱의 prepList와 같은 규칙(학년별 지금 해 볼 일 5개, 뜻이 겹치는 활동은 하나만)
var SUBJ_LV = {e:{'정보':'실과','생명과학':'과학','물리':'과학','화학':'과학','지구과학':'과학','기술·가정':'실과','윤리':'도덕','역사':'사회','지리':'사회','한문':'국어'},m:{'생명과학':'과학','물리':'과학','화학':'과학','지구과학':'과학','윤리':'도덕','지리':'사회'}};
function subjAt(list, lv){ var a = String(list).split(',').map(function(t){ return t.trim(); }).filter(function(t){ return t && !/^(해당|전공)/.test(t); }); var s = a[0] || '진로'; return (SUBJ_LV[lv]||{})[s] || s; }
function bg(t){ const s=String(t).replace(/[^가-힣A-Za-z0-9]/g,''), o=new Set(); for(let i=0;i<s.length-1;i++) o.add(s.slice(i,i+2)); return o; }
function same(a,b){ const A=bg(a),B=bg(b); if(A.size<3||B.size<3) return a===b; let n=0; A.forEach(x=>{ if(B.has(x)) n++; }); return n/Math.min(A.size,B.size) >= 0.5; }
function prepList(id, lv, d){
  const j = D.jobs[id], c = D.cards[id], fam = id.slice(0,3), subj = subjAt(c[3], lv), items = [];
  const P = PREPD[id] || PREPD[fam+'|'+j[2]], k = {e:0,m:1,h:2}[lv];
  if(d && j[8]) d[lv].split(/,\s*/).slice(0,2).forEach(t => items.push(t));
  if(P) P[k].forEach(t => items.push(t));
  const wp = c[1].split(/\s*,\s*/)[0].trim();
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
  const out = []; items.forEach(t => { if(t && !out.some(o => same(o,t))) out.push(t); });
  return out.slice(0,5);
}
const out = {};
for(const [id, j] of Object.entries(D.jobs)){
  const c = D.cards[id], k = c[4], d = (j[6] && j[8]) ? D.details[j[6]] : null;
  const e = {
    w: [j[3]].concat(c[0]).filter((t,i,a)=>a.findIndex(x=>x.replace(/[·,\s]/g,'')===t.replace(/[·,\s]/g,''))===i),  // 하는 일(같은 말 겹치지 않게)
    pl: c[1],                                     // 일하는 곳
    rt: c[2],                                     // 입직 및 취업 방법(되는 길)
    pr: PREP[+k[0]], x: +k[1],                    // 준비 기간, 자격·시험 필요
    hr: HOURS[+k[2]], bd: LV3[+k[3]-1] || '보통', pp: LV3[+k[4]-1] || '보통',  // 근무 시간, 몸 쓰기, 사람 만나기
    sb: c[3],                                     // 관련 교과
    rs: { e: prepList(id,'e',d), m: prepList(id,'m',d), h: prepList(id,'h',d) },  // 진로탐색활동
    fc: AI_TXT[j[5]]                              // 직업전망(AI와 함께 바뀌는 정도)
  };
  if(d){ e.ed = d.edu; e.mj = d.major; e.ct = d.cert; e.pro = d.pro; e.con = d.con; }   // 대표 직업만 있는 자세한 정보
  (out[id.slice(0,3)] = out[id.slice(0,3)] || {})[id] = e;
}
const dir = ''+__dirname+'/../assets/catalog';
fs.mkdirSync(dir, {recursive:true});
let tot = 0;
for(const [F, m] of Object.entries(out)){
  const s = 'window.CG_D=window.CG_D||{};CG_D["'+F+'"]='+JSON.stringify(m)+';\n';
  fs.writeFileSync(dir+'/'+F+'.js', s); tot += Buffer.byteLength(s);
}
console.log('families', Object.keys(out).length, 'total KB', Math.round(tot/1024), 'avg KB', Math.round(tot/1024/Object.keys(out).length));
console.log(JSON.stringify(out.F02['F02-07']).slice(0,700));

// ── 커리어넷 직업백과 자료 붙이기 (tools/data/careernet-jobs.json 이 있을 때) ──
const CNF = ''+__dirname+'/../tools/data/careernet-jobs.json';
if (fs.existsSync(CNF)) {
  const CN = JSON.parse(fs.readFileSync(CNF, 'utf8'));
  const n = s => String(s||'').replace(/[\s·ㆍ()（）\-,/]/g,'').toLowerCase();
  const exact = {}, rel = {};
  for (const [k, j] of Object.entries(CN.jobs)) {
    if (!(n(j.nm) in exact)) exact[n(j.nm)] = k;
    String(j.rel||'').split(',').forEach(r => { const x = n(r); if (x && !(x in rel)) rel[x] = k; });
  }
  const slim = j => ({
    nm: j.nm, wage: j.wage, wsrc: j.wsrc, sat: j.sat, ssrc: j.ssrc, wlb: j.wlb, soc: j.soc,
    fc: (j.fc||[]).slice(0,1), cert: j.cert, dep: (j.dep||[]).slice(0,8), abil: j.abil,
    int: (j.int||[]).slice(0,2), work: (j.work||[]).slice(0,3), res: (j.res||[]).slice(0,3), recruit: (j.recruit||[]).slice(0,2),
    curri: (j.curri||[]).slice(0,2), certTxt: (j.certTxt||[]).slice(0,2),
    org: (j.org||[]).slice(0,3), edu: (j.edu||[])[0]||null, ind: (j.ind||[])[0]||null
  });
  // 이름은 비슷하지만 실제로는 다른 일이라 연결하지 않는 직업
  const SKIP = new Set(['F05-05','F06-18','F08-28','F10-04','F13-12','F16-16','F16-28','F18-17','F22-27','F25-10','F30-23','F39-26','F40-14','F43-04','F45-06','F45-15','F47-28','F50-25','F51-03']);
  // 사람이 살펴본 추가 연결표(세부 직업 → 상위 직업)
  /* 커리어넷 직업을 바탕으로 추가한 직업(이름만 쉽게 바꿈)은 같은 직업으로 연결 */
  const OWNSET = new Set(fs.existsSync(__dirname+'/data/careernet-own.txt') ? fs.readFileSync(__dirname+'/data/careernet-own.txt','utf8').split('\n').filter(l=>/^F\d\d-\d\d/.test(l)).map(l=>l.slice(0,6)) : []);
  const EXTRA = {}, byNm = {};
  for (const [k, j] of Object.entries(CN.jobs)) byNm[j.nm] = k;
  const EXF = ''+__dirname+'/../tools/data/careernet-extra-map.txt';
  if (fs.existsSync(EXF)) fs.readFileSync(EXF,'utf8').split('\n').forEach(l => { l = l.trim(); if (!l || l[0]==='#') return; const [a,b] = l.split('='); if (byNm[b]) EXTRA[a] = byNm[b]; });
  let own = 0, near = 0;
  for (const [F, m] of Object.entries(out)) {
    const pool = {};
    for (const [id, e] of Object.entries(m)) {
      const x = n(D.jobs[id][0]); let k = exact[x], how = 'own';
      if (!k && rel[x]) { k = rel[x]; how = 'near'; }
      if (!k && x.length >= 3) for (const [y, kk] of Object.entries(exact)) if (y.length >= 3 && x.endsWith(y) && x.length - y.length <= 3) { k = kk; how = 'near'; break; }
      if (how === 'near' && EXTRA[id]) k = EXTRA[id];
      if (OWNSET.has(id) && EXTRA[id]) { k = EXTRA[id]; how = 'own'; }
      if (!k && EXTRA[id]) { k = EXTRA[id]; how = 'near'; }
      if (!k || (how === 'near' && SKIP.has(id) && !EXTRA[id])) continue;
      pool[k] = pool[k] || slim(CN.jobs[k]); e.cn = [k, how]; how === 'own' ? own++ : near++;
    }
    const s = 'window.CG_D=window.CG_D||{};CG_D["'+F+'"]='+JSON.stringify(m)+';CG_D["'+F+'_cn"]='+JSON.stringify(pool)+';\n';
    fs.writeFileSync(dir+'/'+F+'.js', s);
  }
  console.log('커리어넷 연결: 같은 직업', own, '· 비슷한 직업', near, '· 받은 날', CN.fetched.slice(0,10));
}
