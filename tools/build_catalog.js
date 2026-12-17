// 직업 도감용 가벼운 목록(assets/catalog.js) 만들기 — data.js(843KB)를 메인에서 불러오지 않으려고 필요한 칸만 뽑음
global.window={}; require(''+__dirname+'/../assets/data.js');
const D=window.CAREER_DATA, fs=require('fs');
// 대분야(T1~T5) → 갈래(Fxx): 갈래 나무를 따라 내려가며 직업을 모음
const famOfT={};
for(const T of ['T1','T2','T3','T4','T5']){
  const seen=new Set(), fams=new Set(), st=[T];
  while(st.length){ const id=st.pop(); if(seen.has(id)) continue; seen.add(id);
    if(/^F\d\d-\d\d$/.test(id)){ fams.add(id.slice(0,3)); continue; }
    const n=D.nodes[id]; if(!n) continue; (n[3]||[]).forEach(o=>st.push(o[1])); }
  famOfT[T]=[...fams].sort();
}
const start=D.nodes.START[3];
const groups=start.map(o=>[o[1],o[0],famOfT[o[1]]]);
const f={}, j={};
for(const [k,v] of Object.entries(D.jobs)){ f[k.slice(0,3)]=f[k.slice(0,3)]||v[1]; j[k]=[v[0],v[3],v[2],v[4],v[5]]; }
// 갈래가 두 대분야에 걸치면 처음 나온 곳에만 둠
const used=new Set(); groups.forEach(g=>{ g[2]=g[2].filter(F=>!used.has(F)&&used.add(F)); });
const out='/* 직업 도감용 목록 (도감을 열 때만 불러와요)\n   g: [대분야id, 이름, [갈래…]]  f: 갈래 이름  j: 직업 [이름, 하는 일, 이런 마음, 별 코드, AI 변화] */\nwindow.CATALOG='+JSON.stringify({g:groups,f,j})+';\n';
fs.writeFileSync(''+__dirname+'/../assets/catalog.js',out);
console.log(groups.map(g=>g[0]+' '+g[1]+' '+g[2].length).join('\n'), '\nfams', Object.keys(f).length, 'jobs', Object.keys(j).length, 'KB', Math.round(Buffer.byteLength(out)/1024));
