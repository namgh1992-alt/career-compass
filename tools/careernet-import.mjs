// 커리어넷 직업백과 Open API로 통계 정보 받아 오기 (선생님 컴퓨터에서 한 번만 실행)
// ─────────────────────────────────────────────────────────────
// 준비: ① career.go.kr 회원가입 → ② 오픈API 인증키 신청 → ③ 담당자 승인 후 인증키 확인
// 실행: Node.js 18 이상에서
//        CAREERNET_KEY=발급받은키 node tools/careernet-import.mjs
// 결과: assets/careernet.js  (이름이 같은 직업만 평균연봉·만족도·전망·관련자격·관련학과·핵심능력이 담겨요)
// 주의: 인증키는 이 스크립트를 실행할 때만 쓰고, 앱 파일에는 들어가지 않아요(학생 기기에 키가 드러나지 않음).
//       이 작업 공간에서는 커리어넷 접속이 막혀 있어 직접 실행해 보지는 못했어요. 처음 실행할 때 결과를 꼭 확인해 주세요.
//       출처 표시: 공공누리 제1유형(출처표시) — 앱 화면에 '커리어넷(한국직업능력연구원)'을 밝혀 주세요.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KEY = process.env.CAREERNET_KEY;
if(!KEY){ console.error('CAREERNET_KEY 환경변수에 인증키를 넣어 주세요.'); process.exit(1); }
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://www.career.go.kr/cnet/front/openapi';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = s => String(s||'').replace(/[\s·()（）\-]/g,'').toLowerCase();

// 우리 앱 직업 이름 읽기
globalThis.window = {};
await import(path.join(ROOT,'assets/data.js'));
const D = globalThis.window.CAREER_DATA;
const byName = {};
for(const [id, j] of Object.entries(D.jobs)) (byName[norm(j[0])] ||= []).push(id);

async function get(url){
  for(let t=0; t<3; t++){
    try{ const r = await fetch(url); if(r.ok) return await r.json(); console.warn('HTTP', r.status, url); }
    catch(e){ console.warn('다시 시도:', e.message); }
    await sleep(1000*(t+1));
  }
  return null;
}

// 1) 직업백과 목록 전부 (페이지를 넘기며)
const list = [];
for(let page=1; page<200; page++){
  const j = await get(`${BASE}/jobs.json?apiKey=${encodeURIComponent(KEY)}&pageIndex=${page}`);
  const rows = j && (j.jobs || j.list || []);
  if(!rows || !rows.length) break;
  list.push(...rows);
  await sleep(200);
}
console.log('직업백과 목록', list.length, '개');

// 2) 이름이 같은 직업만 상세 받아 오기
const out = {}; let hit = 0;
for(const row of list){
  const ids = byName[norm(row.job_nm)];
  if(!ids) continue;
  const seq = row.job_cd || row.seq;
  const d = await get(`${BASE}/job.json?apiKey=${encodeURIComponent(KEY)}&seq=${encodeURIComponent(seq)}`);
  await sleep(250);
  if(!d) continue;
  const b = d.baseInfo || {};
  const pick = (arr, k) => (arr||[]).map(x => x && x[k]).filter(Boolean);
  const item = {
    nm: b.job_nm,
    wage: b.wage || null, wage_src: b.wage_source || null,          // 평균연봉
    sat: b.satisfication || null, sat_src: b.satisfi_source || null, // 직업만족도
    wlb: b.wlb || null,                                               // 일·가정 균형
    fc: pick(d.forecastList,'forecast'),                              // 직업전망
    cert: pick(d.certiList,'certi'),                                  // 관련 자격증
    dep: pick(d.departList,'depart_name'),                            // 관련 학과
    abil: pick(d.abilityList,'ability_name'),                         // 핵심능력
    seq
  };
  ids.forEach(id => { out[id] = item; }); hit += ids.length;
}
const file = path.join(ROOT,'assets/careernet.js');
fs.writeFileSync(file, '/* 커리어넷 직업백과(한국직업능력연구원) 자료 · 공공누리 제1유형 출처표시 · 받아 온 날 '+new Date().toISOString().slice(0,10)+' */\nwindow.CAREERNET='+JSON.stringify(out)+';\n');
console.log('이름이 맞은 직업', hit, '개 →', file);
console.log('이 파일을 Claude에게 보내 주시면 직업 도감과 직업 페이지에 연결해 드려요.');
