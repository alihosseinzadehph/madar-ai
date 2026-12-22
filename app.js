(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const fa = new Intl.NumberFormat('fa-IR', {useGrouping:false,maximumFractionDigits:2});
  const percent = x => fa.format(x*100)+'٪';
  $('#current-year').textContent = fa.format(new Date().getFullYear());
  const menu = $('#mobile-menu');
  const toggle = $('.menu-toggle');
  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open?'بستن فهرست':'باز کردن فهرست');
  }
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', e => {
    if(e.key==='Escape' && !menu.hidden){setMenu(false);toggle.focus();}
  });
  matchMedia('(min-width:821px)').addEventListener('change',()=>setMenu(false));

  const tips = [
    'داده · پیام مشتری را همراه با تاریخ و فرستنده می‌خوانیم.',
    'ابزار · برای پیدا کردن آخرین توافق، در ایمیل‌ها جست‌وجو می‌کنیم.',
    'ارزیابی · تاریخ پیشنهادی را با متن اصلی می‌سنجیم.',
    'نظارت انسان · پیش‌نویس پاسخ را پیش از ارسال می‌بینید.'
  ];
  const nodes=all('.network-node');
  nodes.forEach((node,i)=>{
    node.setAttribute('tabindex','0');
    node.setAttribute('role','button');
    node.setAttribute('aria-label',node.textContent.trim());
    node.setAttribute('aria-pressed','false');
    function activate(){
      nodes.forEach(n=>n.setAttribute('aria-pressed',String(n===node)));
      $('#hint').textContent=tips[i];
    }
    node.addEventListener('click',activate);
    node.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}
    });
  });
  const tabs=all('[data-product]');
  tabs.forEach(tab=>tab.addEventListener('click',()=>{
    for (const t of tabs) {
      t.classList.toggle('selected',t===tab);
      t.setAttribute('aria-pressed',String(t===tab));
      document.getElementById(t.dataset.product).hidden=t!==tab;
    }
  }));

  if ($('[data-sim]')) {
    const n=$('#steps'), acc=$('#accuracy');
    function calculate() {
      const p=+acc.value/100, count=+n.value, result=p**count;
      $('#ns').value=fa.format(count);
      $('#na').value=percent(p);
      $('#total').value=percent(result);
      n.setAttribute('aria-valuetext', fa.format(count)+' مرحله');
      acc.setAttribute('aria-valuetext', percent(p));
      $('.bars').replaceChildren(...Array.from({length:count},(_,i)=>{
        const bar=document.createElement('span');
        bar.style.setProperty('--level', (100*p**(i+1))+'%');
        bar.textContent=fa.format(i+1);
        bar.title=percent(p**(i+1));
        return bar;
      }));
      if($('#after')){
        $('#before').textContent=percent(result);
        $('#after').textContent=percent(result+(1-result)*0.5);
      }
    }
    [n,acc].forEach(el=>el.addEventListener('input',calculate));
    $('.reset-sim').addEventListener('click',()=>{n.value=3;acc.value=90;calculate();});
    calculate();
  }

  const prompts={
    next:'لطفاً زمان شروع ثبت‌نام دورهٔ بعد مهندسی عامل‌های هوشمند را به من اطلاع دهید.',
    peyk:'مایلم مَدار پیک را برای مدیریت پیام‌های تیمم بررسی کنم.',
    wealth:'برای آشنایی با مَدار دارایی راهنمایی می‌خواهم.',
    growth:'مایلم مَدار رشد را برای بررسی محتوای سایتم ببینم.',
    service:'برای طراحی یا ارزیابی ایجنت اختصاصی با من تماس بگیرید.'
  };
  function choose(key) {
    if(Object.hasOwn(prompts,key)){
      const goal=$('#contact-goal');
      if(goal && Object.values(prompts).includes(goal.value))goal.value='';
      window.MadarContact?.selectInterest(key==='next'?'education':'service',prompts[key]);
    }
  }
  if($('#brief-form')){
    choose(new URLSearchParams(location.search).get('topic'));
    all('a[href^="/?topic="]').forEach(a=>a.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      choose(new URL(a.href).searchParams.get('topic'));
      location.hash='contact';
      $('#contact').scrollIntoView();
    }));
    $('#brief-form').addEventListener('change',e=>{
      if(e.target.name==='interest' && Object.values(prompts).includes($('#contact-goal').value))$('#contact-goal').value='';
    });
  }
  // No tracking by default. Only enable the public beacon on the production hostname.
  const token=window.SITE_CONFIG?.analyticsToken || '';
  if(location.hostname==='madaraiagent.com' && /^[a-f0-9]{32}$/i.test(token)
    && !navigator.globalPrivacyControl && navigator.doNotTrack!=='1' && location.hash!=='#student-panel'){
    const beacon=document.createElement('script');
    beacon.src='https://static.cloudflareinsights.com/beacon.min.js';
    beacon.type='module';
    beacon.dataset.cfBeacon=JSON.stringify({token,spa:false});
    document.body.append(beacon);
  }
})();
