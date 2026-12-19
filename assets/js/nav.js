// "More" menu: close on outside click, Escape, or after picking a link.
(function(){
  var m=document.querySelector('.more'); if(!m) return;
  document.addEventListener('click',function(e){ if(m.open && !m.contains(e.target)) m.open=false; });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && m.open){ m.open=false; m.querySelector('summary').focus(); } });
  m.querySelectorAll('.menu a').forEach(function(a){ a.addEventListener('click',function(){ m.open=false; }); });
})();
