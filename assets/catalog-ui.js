/* 직업 도감 — 메인의 배너를 누르면 열려요.
   가볍게 하려고: ① 목록 데이터(catalog.js)는 처음 열 때만 불러오고
                 ② 그림은 화면에 보이는 칸만 내려받고(지연 로딩)
                 ③ 한 번에 그리는 직업 칸 수를 제한해요(검색 결과 최대 60개). */
(function(){
  'use strict';
  var STARN = {R:'대지의 별',I:'달빛의 별',A:'무지개 별',S:'햇살의 별',E:'불꽃의 별',C:'북극성'};
  var STARC = {R:'#ffa15c',I:'#6fc3ff',A:'#c79bff',S:'#ffd84d',E:'#ff7a8a',C:'#5fe0b8'};
  var AIW = {'상':'많이','중':'조금','하':'적게'};
  var SHORT = ['가르치고 돌보기','과학·기술','예술·미디어','사회·제도','몸·생활'];
  var C = null, JCF = null, box = null, state = {tab:'all', fam:null, q:'', job:null};

  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function load(src){ return new Promise(function(ok,no){ var s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=no; document.head.appendChild(s); }); }

  /* ── 그림: 화면 가까이 올 때만 조각을 받아요 ── */
  var got = {}, io = ('IntersectionObserver' in window) ? new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ io.unobserve(e.target); show(e.target); } });
  },{rootMargin:'200px 0px'}) : null;
  function show(el){
    var u = el.getAttribute('data-src'); if(!u) return; el.removeAttribute('data-src');
    if(el.tagName==='IMG'){ el.src=u; el.onload=function(){ el.classList.add('on'); }; return; }
    function on(){ el.style.backgroundImage='url('+u+')'; el.classList.add('on'); }
    if(got[u]===true) return on();
    if(got[u]) return got[u].push(on);
    got[u]=[on]; var im=new Image(); im.onload=im.onerror=function(){ var q=got[u]; got[u]=true; q.forEach(function(f){f();}); }; im.src=u;
  }
  function watch(root){ root.querySelectorAll('[data-src]').forEach(function(el){ io ? io.observe(el) : show(el); }); }
  function has(id){ var F=id.slice(0,3), n=parseInt(id.slice(4),10); return JCF && JCF[F] && JCF[F].ids.indexOf(n)>=0; }
  function pic(id, big){
    if(!has(id)) return '<img class="cg-fam lazy" data-src="assets/skin/fam/'+id.slice(0,3)+'.webp" alt="">';
    var F=id.slice(0,3), j=parseInt(id.slice(4),10)-1, url, size, pos;
    if(big){ var k=Math.floor(j/10), i=j%10; url='assets/skin/jobs/'+F+'-'+(k+1)+'.webp'; size='500% 200%'; pos=((i%5)/4*100)+'% '+(Math.floor(i/5)*100)+'%'; }
    else { var R=JCF[F].r, c=j%6, r=Math.floor(j/6); url='assets/skin/jobs/'+F+'-s.webp'; size='600% '+(R*100)+'%'; pos=(c/5*100).toFixed(3)+'% '+(R>1?(r/(R-1)*100).toFixed(3):'0')+'%'; }
    return '<span class="cg-pic lazy" data-src="'+url+'" style="background-size:'+size+';background-position:'+pos+'"></span>';
  }

  /* ── 화면 그리기 ── */
  function groupOf(F){ for(var i=0;i<C.g.length;i++) if(C.g[i][2].indexOf(F)>=0) return i; return 0; }
  function jobsOf(F){ var out=[]; for(var k in C.j) if(k.slice(0,3)===F) out.push(k); return out.sort(); }
  function tabs(){
    var h='<button class="cg-tab'+(state.tab==='all'?' on':'')+'" data-tab="all">전체</button>';
    C.g.forEach(function(g,i){ h+='<button class="cg-tab'+(state.tab===i?' on':'')+'" data-tab="'+i+'"><img src="assets/skin/ui/planet-'+(i+1)+'.webp" alt="">'+esc(SHORT[i]||g[1])+'</button>'; });
    return h;
  }
  function famGrid(){
    var gs = state.tab==='all' ? C.g.map(function(g,i){return i;}) : [state.tab], h='';
    gs.forEach(function(i){
      var g=C.g[i];
      h+='<h3 class="cg-gh"><img src="assets/skin/ui/planet-'+(i+1)+'.webp" alt="">'+esc(g[1])+'<span>'+g[2].length+'갈래</span></h3><div class="cg-grid fams">';
      g[2].forEach(function(F){ var n=jobsOf(F).length;
        h+='<button class="cg-cell fam" data-fam="'+F+'"><img class="cg-fam lazy" data-src="assets/skin/fam/'+F+'.webp" alt=""><b>'+esc(C.f[F])+'</b><small>'+n+'개 직업</small></button>'; });
      h+='</div>';
    });
    return h;
  }
  function jobGrid(ids, note){
    var h=(note?'<p class="cg-note">'+note+'</p>':'')+'<div class="cg-grid jobs">';
    ids.forEach(function(k){ var j=C.j[k]; h+='<button class="cg-cell job" data-job="'+k+'">'+pic(k,false)+'<b>'+esc(j[0])+'</b><small>'+esc(j[1])+'</small></button>'; });
    return h+'</div>';
  }
  function detail(k){
    var j=C.j[k], F=k.slice(0,3), saved=(Store.load().saved||[]).indexOf(k)>=0;
    return '<div class="cg-detail">'+
      '<div class="cg-dpic">'+pic(k,true)+'</div>'+
      '<div class="cg-dtext">'+
        '<p class="cg-dfam"><img src="assets/skin/fam/'+F+'.webp" alt="">'+esc(C.f[F])+'</p>'+
        '<h3>'+esc(j[0])+'</h3>'+
        '<p class="cg-ddesc">'+esc(j[1])+'</p>'+
        '<p class="cg-dwant">“'+esc(j[2])+'”</p>'+
        '<p class="cg-tags">'+j[3].split('').map(function(c){ return '<span class="cg-star" style="--c:'+STARC[c]+'">'+STARN[c]+'</span>'; }).join('')+
          '<span class="cg-ai">AI가 일을 바꾸는 정도 '+AIW[j[4]]+'</span></p>'+
        '<div class="cg-dact"><button class="btn sm" data-open="'+k+'">자세히 보기</button>'+
        '<button class="btn sm ghost" data-save="'+k+'">'+(saved?'담은 직업이에요':'직업 담기')+'</button></div>'+
      '</div></div><div class="cg-more" id="cgMore"><p class="cg-note">세부 정보를 불러오는 중이에요…</p></div>';
  }
  /* ── 세부 정보: 커리어넷 직업백과 항목 이름에 맞춰 정리 (갈래 조각 assets/catalog/Fxx.js를 열 때만 불러옴) ── */
  var LVN = {e:'초등 4~6학년',m:'중학생',h:'고등학생'};
  function li(a){ return '<ul class="cg-ul">'+a.map(function(t){ return '<li>'+esc(t)+'</li>'; }).join('')+'</ul>'; }
  function kv(rows){ return '<dl class="cg-kv">'+rows.filter(function(r){return r[1];}).map(function(r){ return '<dt>'+r[0]+'</dt><dd>'+esc(r[1])+'</dd>'; }).join('')+'</dl>'; }
  function sec(icon,t,body,wide){ return '<section class="cg-sec'+(wide?' wide':'')+'"><h4><img src="assets/skin/ui/'+icon+'.webp" alt="">'+t+'</h4>'+body+'</section>'; }
  function moreHTML(k, e){
    var j=C.j[k], lv=(Store.load().level)||'e';
    var steps=e.rt.split(/\s*→\s*/).map(function(t,i){ return '<span class="cg-step"><i>'+(i+1)+'</i>'+esc(t)+'</span>'; }).join('<span class="cg-arw">›</span>');
    var h='<div class="cg-secs">'+
      sec('i-check','하는 일',li(e.w.length>2 ? e.w.filter(function(t){ return t!==j[1]; }) : e.w))+
      sec('i-place','일하는 곳과 일하는 모습',kv([['일하는 곳',e.pl],['근무 시간',e.hr],['몸 쓰기',e.bd],['사람 만나기',e.pp]]))+
      sec('i-path','입직 및 취업 방법 (되는 길)','<div class="cg-steps">'+steps+'</div>',true)+
      sec('i-grow','정규 교육과정과 관련 자격',kv([['준비 기간','고교 졸업 후 '+e.pr],['자격·시험',e.x?'자격증이나 선발 시험이 꼭 필요해요':'꼭 필요한 시험은 없어요'],['학력과 자격',e.ed],['관련 자격증',e.ct],['관련 학과',e.mj],['관련 교과',e.sb]]))+
      sec('i-ai','직업 전망 (AI와 함께)','<p class="cg-p"><b class="cg-aiw">AI가 일을 바꾸는 정도 '+AIW[j[4]]+'</b> '+esc(e.fc)+'</p>')+
      sec('n-star','진로탐색활동 (지금 해 볼 일)','<div class="cg-lvtabs">'+['e','m','h'].map(function(x){ return '<button class="cg-lv'+(x===lv?' on':'')+'" data-lv="'+x+'">'+LVN[x]+'</button>'; }).join('')+'</div>'+
        ['e','m','h'].map(function(x){ return '<ol class="cg-ol'+(x===lv?'':' hidden')+'" data-lvl="'+x+'">'+e.rs[x].map(function(t){ return '<li>'+esc(t)+'</li>'; }).join('')+'</ol>'; }).join(''),true);
    if(e.pro) h+=sec('i-scale','좋은 점',li(String(e.pro).split(/\n|·\s/).filter(Boolean).slice(0,4)))+sec('i-scale','힘든 점',li(String(e.con).split(/\n|·\s/).filter(Boolean).slice(0,4)));
    return h+'</div><p class="cg-src">정보 출처: 온투의 별빛 꿈 나침반 직업 자료(2026년 기준). 항목 구성은 커리어넷 직업백과(한국직업능력연구원)를 따랐어요. '+(e.cn?'':'이 직업은 커리어넷 직업백과에 같은 이름이 없어서 연봉·만족도 같은 통계는 싣지 않았어요. <a href="https://www.career.go.kr" target="_blank" rel="noopener">커리어넷</a>에서 「'+esc(j[0])+'」와 비슷한 직업을 찾아보세요.')+'</p>';
  }
  /* ── 커리어넷 직업백과 자료 (같은 직업이면 그대로, 비슷한 직업이면 그 직업 기준이라고 밝힘) ── */
  function cnWage(w){ w=String(w||''); return /^[\d,]+$/.test(w) ? '약 '+w+'만원' : (w||''); }
  /* 학력 분포: 합이 100인 한 줄 막대(낮은 학력 → 높은 학력 순서로 한 색의 밝기만 달리함) */
  function stack(names, vals){ var N=String(names).split(','), V=String(vals).split(',').map(Number), seg='', leg='';
    N.forEach(function(n,i){ var v=V[i]||0; if(v<=0) return;
      seg+='<b class="e'+i+'" style="width:'+v+'%" title="'+esc(n)+' '+v+'%">'+(v>=12?v+'%':'')+'</b>';
      leg+='<span><i class="e'+i+'"></i>'+esc(n)+' <em>'+v+'%</em></span>'; });
    return seg ? '<div class="cg-stack" role="img" aria-label="학력 분포 '+N.map(function(n,i){ return n+' '+(V[i]||0)+'%'; }).join(', ')+'">'+seg+'</div><p class="cg-leg">'+leg+'</p>' : ''; }
  function bars(names, vals, two){ var N=String(names).split(','), V=String(vals).split(',').map(Number);
    return '<div class="cg-bars'+(two?' two':'')+'">'+N.map(function(n,i){ var v=V[i]||0; return '<div class="cg-bar"><span>'+esc(n)+'</span><i><b style="width:'+Math.max(0,Math.min(100,v))+'%"></b></i><em>'+v+'</em></div>'; }).join('')+'</div>'; }
  function josa(w){ var ch=String(w).charCodeAt(String(w).length-1); return (ch>=0xAC00&&ch<=0xD7A3) ? ((ch-0xAC00)%28 ? '이' : '가') : '이(가)'; }
  function chips(a){ return (a||[]).length ? '<p class="cg-chips">'+a.map(function(t){ return '<span>'+esc(t)+'</span>'; }).join('')+'</p>' : ''; }
  function cnHTML(k, e, F){
    if(!e.cn) return '';
    var c=(CG_D[F+'_cn']||{})[e.cn[0]]; if(!c) return '';
    var near=e.cn[1]==='near', h='';
    var stats=[['평균 연봉', cnWage(c.wage)],['직업 만족도', c.sat!==''&&c.sat!=null ? c.sat+'%' : ''],['일·가정 균형', c.wlb],['사회 공헌', c.soc]].filter(function(x){return x[1];});
    if(stats.length) h+='<div class="cg-stats">'+stats.map(function(x){ return '<div><small>'+x[0]+'</small><b>'+esc(x[1])+'</b></div>'; }).join('')+'</div>';
    if(c.work&&c.work.length) h+='<h5>'+(near?'「'+esc(c.nm)+'」'+josa(c.nm)+' 하는 일':'자세히 보는 하는 일')+'</h5>'+li(c.work);
    if(c.ind) h+='<h5>직업 특성 지표 <small>(100에 가까울수록 높아요)</small></h5>'+bars(c.ind.indicator, c.ind.indicator_data, true);
    if(c.edu) h+='<h5>일하는 사람들의 학력</h5>'+stack(c.edu.chart_name, c.edu.chart_data);
    if(c.fc&&c.fc.length) h+='<h5>직업 전망</h5><p class="cg-p">'+esc(c.fc[0].replace(/\s*\(자료[^)]*\)\s*$/,''))+'</p>';
    if(c.curri.length||c.recruit.length||c.certTxt.length) h+='<h5>되는 방법</h5>'+li([].concat(c.curri,c.certTxt,c.recruit));
    if(c.cert.length) h+='<h5>관련 자격증</h5>'+chips(c.cert);
    if(c.dep.length) h+='<h5>관련 학과</h5>'+chips(c.dep);
    if(c.abil.length) h+='<h5>핵심 능력</h5>'+chips(c.abil);
    if(c.int.length) h+='<h5>이런 사람에게 잘 맞아요</h5>'+li(c.int);
    if(c.res.length) h+='<h5>진로탐색활동</h5>'+li(c.res.map(function(t){ return t.split(' - ')[0]; }));
    if(c.org.length) h+='<h5>관련 기관</h5><p class="cg-chips">'+c.org.map(function(o){ return o[1] ? '<a href="'+esc(o[1])+'" target="_blank" rel="noopener">'+esc(o[0])+'</a>' : '<span>'+esc(o[0])+'</span>'; }).join('')+'</p>';
    return '<section class="cg-sec wide cg-cn"><h4><img src="assets/skin/ui/i-scale.webp" alt="">커리어넷 직업백과'+(near?' <span class="cg-near">넓은·비슷한 직업 「'+esc(c.nm)+'」 기준</span>':'')+'</h4>'+h+
      '<p class="cg-src">자료: 커리어넷 직업백과(한국직업능력연구원), 2026년 12월 17일 받음. 연봉·만족도 등은 워크넷 조사 기준이에요.'+(near?' 이 직업을 포함하는 넓은 직업이나 비슷한 직업의 자료라서, 숫자는 참고용으로만 봐 주세요.':'')+'</p></section>';
  }
  function fillMore(k){
    var F=k.slice(0,3);
    var p = (window.CG_D && CG_D[F]) ? Promise.resolve() : load('assets/catalog/'+F+'.js');
    p.then(function(){ var el=box.querySelector('#cgMore'); if(!el || state.job!==k) return; var e=CG_D[F][k]; el.innerHTML = e ? moreHTML(k,e).replace(/<\/div><p class="cg-src">/, cnHTML(k,e,F)+'</div><p class="cg-src">') : ''; })
     .catch(function(){ var el=box.querySelector('#cgMore'); if(el) el.innerHTML='<p class="cg-note">세부 정보를 불러오지 못했어요. 다시 눌러 보세요.</p>'; });
  }
  function render(){
    var body = box.querySelector('.cg-body'), crumb = box.querySelector('.cg-crumb'), h='', c='';
    var q = state.q.trim();
    if(state.job){
      var F=state.job.slice(0,3);
      c='<button data-back="fam">← '+esc(C.f[F])+'</button>';
      h=detail(state.job)+'<h3 class="cg-gh small">같은 갈래의 다른 직업</h3>'+jobGrid(jobsOf(F).filter(function(x){return x!==state.job;}));
    } else if(q){
      var hits=[], qs=q.replace(/\s+/g,'');
      for(var k in C.j){ var j=C.j[k]; if((j[0]+j[1]+C.f[k.slice(0,3)]).replace(/\s+/g,'').indexOf(qs)>=0) hits.push(k); }
      hits.sort(function(a,b){ return (C.j[a][0].indexOf(q)<0) - (C.j[b][0].indexOf(q)<0) || (a<b?-1:1); });
      c='<span>“'+esc(q)+'” 찾기 · '+hits.length+'개</span>';
      h = hits.length ? jobGrid(hits.slice(0,60), hits.length>60?'먼저 60개만 보여 줘요. 낱말을 더 적으면 좁혀져요.':'') : '<p class="cg-empty">찾는 직업이 없어요. 다른 낱말로 찾아 보세요.</p>';
    } else if(state.fam){
      c='<button data-back="top">← 갈래 목록</button><span>'+esc(C.f[state.fam])+'</span>';
      h=jobGrid(jobsOf(state.fam));
    } else {
      h=famGrid();
    }
    box.querySelector('.cg-tabs').innerHTML = tabs();
    box.querySelector('.cg-tabs').classList.toggle('hidden', !!(q||state.fam||state.job));
    crumb.innerHTML=c; crumb.classList.toggle('hidden', !c);
    body.innerHTML=h; body.scrollTop=0; watch(body);
    if(state.job) fillMore(state.job);
  }

  function build(){
    box=document.createElement('div');
    box.className='cg-wrap'; box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label','직업 도감');
    box.innerHTML='<div class="cg-panel">'+
      '<div class="cg-head"><h2>직업 도감</h2>'+
      '<label class="cg-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="직업 이름이나 하는 일로 찾기" aria-label="직업 찾기"></label>'+
      '<button class="cg-x" aria-label="닫기">✕</button></div>'+
      '<div class="cg-tabs"></div><div class="cg-crumb hidden"></div><div class="cg-body"></div></div>';
    document.body.appendChild(box);
    var inp=box.querySelector('input'), t=0;
    inp.addEventListener('input',function(){ clearTimeout(t); t=setTimeout(function(){ state.q=inp.value; state.fam=null; state.job=null; render(); },160); });
    box.addEventListener('click',function(e){
      var b=e.target.closest('button'); if(e.target===box) return close(); if(!b) return;
      if(b.classList.contains('cg-x')) return close();
      if(b.dataset.lv){ box.querySelectorAll('.cg-lv').forEach(function(x){ x.classList.toggle('on', x===b); }); box.querySelectorAll('.cg-ol').forEach(function(o){ o.classList.toggle('hidden', o.dataset.lvl!==b.dataset.lv); }); return; }
      if(b.dataset.tab){ state.tab = b.dataset.tab==='all'?'all':+b.dataset.tab; return render(); }
      if(b.dataset.fam){ state.fam=b.dataset.fam; state.job=null; return render(); }
      if(b.dataset.job){ state.job=b.dataset.job; if(!state.q) state.fam=b.dataset.job.slice(0,3); return render(); }
      if(b.dataset.back==='top'){ state.fam=null; state.job=null; return render(); }
      if(b.dataset.back==='fam'){ state.job=null; if(state.q){ state.fam=null; } return render(); }
      if(b.dataset.save){ var s=Store.load(), k=b.dataset.save, i=s.saved.indexOf(k);
        if(i<0) s.saved.push(k); else s.saved.splice(i,1); Store.save(s);
        b.textContent = i<0 ? '담은 직업이에요' : '직업 담기'; if(window.CG_onSave) window.CG_onSave(); return; }
      if(b.dataset.open){ var s2=Store.load(); s2.view='job'; s2.viewJob=b.dataset.open; s2.lastJob=b.dataset.open; Store.save(s2);
        try{ sessionStorage.setItem(Store.ENTRY_KEY,String(Date.now())); }catch(_){}
        location.href='app.html'; }
    });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape' && box.classList.contains('show')) close(); });
  }
  function close(){ box.classList.remove('show'); document.documentElement.classList.remove('cg-lock'); }
  window.openCatalog = function(){
    var btn=document.getElementById('catalogBtn'); if(btn) btn.classList.add('busy');
    var ready = C ? Promise.resolve() : Promise.all([window.CATALOG?0:load('assets/catalog.js'), window.JOB_CHARS?0:load('assets/jobchars.js')]).then(function(){ C=window.CATALOG; JCF=window.JOB_CHARS||{}; });
    ready.then(function(){
      if(!box) build();
      if(btn) btn.classList.remove('busy');
      box.classList.add('show'); document.documentElement.classList.add('cg-lock');
      render(); setTimeout(function(){ var i=box.querySelector('input'); if(i && matchMedia('(min-width:700px)').matches) i.focus(); },50);
    }).catch(function(){ if(btn) btn.classList.remove('busy'); alert('직업 도감을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'); });
  };
})();
