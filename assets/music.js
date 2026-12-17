/* 배경 음악: 기본은 꺼짐. 켜면 이 기기에 기억하고, 화면마다 어울리는 곡부터 이어서 틀어요.
   곡: assets/music/*.mp3 (Suno로 만든 연주곡, 볼륨·앞뒤 페이드 정리) */
(function(){
  var KEY = 'careerStar.music', VOL = 0.35;
  var LISTS = {
    main: ['music-box-lullaby', 'twinkling-stars', 'warm-piano', 'new-dawn'],
    app:  ['warm-piano', 'new-dawn', 'twinkling-stars', 'music-box-lullaby']
  };
  var page = (document.currentScript && document.currentScript.getAttribute('data-page')) || 'main';
  var list = LISTS[page] || LISTS.main, idx = 0, on = false, audio = new Audio(), fadeT = null, waiting = false;
  audio.preload = 'none'; audio.volume = 0;
  try { on = localStorage.getItem(KEY) === 'on'; } catch(e){}

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn ghost sm musicbtn'; btn.id = 'musicBtn';
  function paint(){
    btn.innerHTML = '<span class="mi" aria-hidden="true">' + '♪' + '</span><span class="mt">' + (on ? '음악 끄기' : '음악 켜기') + '</span>';
    btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? '배경 음악 끄기' : '배경 음악 켜기');
    btn.title = on ? '배경 음악 끄기' : '잔잔한 배경 음악 켜기';
    btn.classList.toggle('on', on);
  }
  function fade(to, done){
    clearInterval(fadeT);
    fadeT = setInterval(function(){
      var v = audio.volume + (to > audio.volume ? 0.02 : -0.03);
      if((to > audio.volume && v >= to) || (to <= audio.volume && v <= to)){ v = to; clearInterval(fadeT); audio.volume = v; if(done) done(); return; }
      audio.volume = Math.max(0, Math.min(1, v));
    }, 60);
  }
  function load(i){ idx = (i + list.length) % list.length; audio.src = 'assets/music/' + list[idx] + '.mp3'; }
  function start(){
    if(!audio.src) load(0);
    var p = audio.play();
    if(p && p.then) p.then(function(){ waiting = false; fade(VOL); }).catch(function(){ waitGesture(); });
    else fade(VOL);
  }
  /* 브라우저는 사용자가 화면을 한 번 누르기 전에는 소리를 막아요. 그때까지 기다렸다가 시작해요. */
  function waitGesture(){
    if(waiting) return; waiting = true;
    var go = function(){ document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); waiting = false; if(on) start(); };
    document.addEventListener('pointerdown', go, true); document.addEventListener('keydown', go, true);
  }
  function stop(){ fade(0, function(){ audio.pause(); }); }
  audio.addEventListener('ended', function(){ load(idx + 1); if(on) setTimeout(start, 900); });
  btn.onclick = function(e){
    e.stopPropagation();
    on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch(err){}
    paint(); if(on) start(); else stop();
  };
  document.addEventListener('visibilitychange', function(){
    if(!on) return;
    if(document.hidden){ stop(); } else { start(); }
  });

  function mount(){
    var top = document.querySelector('header.top'); if(!top) return;
    var slot = document.getElementById('skinBtn');
    if(slot) slot.parentNode.insertBefore(btn, slot);
    else { var row = top.querySelector('.row'); if(row) row.insertBefore(btn, row.firstChild); else top.appendChild(btn); }
    paint();
    if(on) start();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
