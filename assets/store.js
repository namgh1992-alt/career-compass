/* 이 기기 브라우저(localStorage)에만 저장. 서버 전송 없음. */
var Store = (function(){
  var KEY = 'careerStar.v1';
  var ENTRY_KEY = 'careerStar.entry';
  function blank(){
    return { level:null, answers:new Array(36).fill(null), qIndex:0, path:[], lastJob:null, saved:[], view:null, done:{} };
  }
  function load(){
    try{
      var raw = localStorage.getItem(KEY);
      if(!raw) return blank();
      var s = JSON.parse(raw), b = blank();
      for(var k in b){ if(!(k in s)) s[k] = b[k]; }
      if(!Array.isArray(s.answers) || s.answers.length!==36) s.answers = b.answers;
      return s;
    }catch(e){ return blank(); }
  }
  function save(s){ try{ localStorage.setItem(KEY, JSON.stringify(s)); }catch(e){} }
  function clearAll(){
    try{ localStorage.removeItem(KEY); }catch(e){}
    try{ sessionStorage.removeItem(ENTRY_KEY); }catch(e){}
  }
  /* 브라우저 기본 confirm 대신 화면 안 확인 창 */
  function ask(title, msg, okText, onOk, img){
    var m = document.createElement('div');
    m.className = 'modal show'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true');
    m.innerHTML = '<div class="card"><h2></h2><p class="sub"></p><div class="row" style="margin-top:16px">'+
      '<button class="btn ghost" data-a="no">취소</button><button class="btn" data-a="ok"></button></div></div>';
    if(img){ var im = document.createElement('img'); im.className='guideimg modalimg'; im.src=img; im.alt=''; m.querySelector('.card').insertBefore(im, m.querySelector('h2')); }
    m.querySelector('h2').textContent = title; m.querySelector('p').textContent = msg;
    m.querySelector('[data-a=ok]').textContent = okText || '확인';
    function close(){ if(m.parentNode) m.parentNode.removeChild(m); }
    m.querySelector('[data-a=no]').onclick = close;
    m.onclick = function(e){ if(e.target===m) close(); };
    m.querySelector('[data-a=ok]').onclick = function(){ close(); onOk(); };
    document.body.appendChild(m);
    m.querySelector('[data-a=ok]').focus();
  }
  return { ask:ask, load:load, save:save, clearAll:clearAll, blank:blank, ENTRY_KEY:ENTRY_KEY };
})();

/* 움직이는 별빛 조각: 배경 위에서 천천히 반짝임 (움직임 줄이기 설정이면 멈춤) */
(function(){
  function add(){
    if(document.querySelector('.fxlayer')) return;
    var L = document.createElement('div'); L.className='fxlayer'; L.setAttribute('aria-hidden','true');
    var P = [['fx-sparkle',8,14,46],['fx-twinkle',86,10,30],['fx-twinkle',14,62,26],['fx-sparkle',90,56,38],['fx-moon',78,28,34],['fx-twinkle',50,88,22]];
    L.innerHTML = P.map(function(p,i){ return '<img src="assets/skin/ui/'+p[0]+'.webp" alt="" style="left:'+p[1]+'%;top:'+p[2]+'%;width:'+p[3]+'px;animation-delay:'+(i*0.9)+'s">'; }).join('');
    document.body.insertBefore(L, document.body.firstChild.nextSibling);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
