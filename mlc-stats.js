// MLC public pages only. Do not copy query strings, hashes, document titles or form fields.
(() => {
  'use strict';
  const site = 'webinar';
  const hosts = ["webinar.mlcpresentations.com"];
  if (!hosts.includes(location.hostname) || window !== window.top || window.__mlcStats) return;
  const path = location.pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '') || '/';
  if (!(["/","/colori","/lpd-2-0"].includes(path))) return;
  window.__mlcStats = true;
  const key = 'mlc.analytics.v1';
  const main = 'G-0QLH18DCY3';
  const it = document.documentElement.lang.startsWith('it');
  const label = (en, ita) => it ? ita : en;
  let active = false;
  function enable() {
    if (active) return;
    active = true;
    const queue = window.dataLayer = window.dataLayer || [];
    const tag = window.gtag = window.gtag || function () { queue.push(arguments); };
    tag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    tag('set', {page_location:location.origin + path, page_referrer:'', page_title:'MLC / ' + site + ' / ' + path, allow_google_signals:false, allow_ad_personalization_signals:false});
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    tag('js', new Date());
    tag('config',main,{mlc_tool:site});
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + main;
    document.head.append(script);
  }
  function ui() {
    let choice;
    try { choice = localStorage.getItem(key); } catch {}
    const host = document.createElement('div');
    host.setAttribute('data-mlc-stats','v1');
    const root = host.attachShadow({mode:'open'});
    const box = document.createElement('aside');
    box.setAttribute('aria-label', label('Analytics preferences','Preferenze statistiche'));
    box.style.cssText = 'position:fixed;left:10px;bottom:10px;max-width:min(360px,90vw);z-index:2147483645;background:white;color:#162338;font:14px/1.45 system-ui;border-radius:10px;box-shadow:0 2px 14px #0003';
    root.append(box);
    document.body.append(host);
    function button(text, fn) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.style.cssText = 'font:inherit;font-size:12px;background:#17283f;color:white;border:0;border-radius:7px;cursor:pointer;padding:6px 10px;margin:2px';
      b.onclick = fn;
      box.append(b);
    }
    function compact() {
      box.replaceChildren();
      box.style.padding = '0';
      button('Cookies', show);
    }
    function choose(value) {
      try { localStorage.setItem(key,value); } catch {}
      compact();
      if (value === 'yes') enable();
      else if (active) {
        window.gtag('consent','update',{analytics_storage:'denied'});
        location.reload();
      }
    }
    function show() {
      box.style.padding = '14px';
      box.textContent = label('May MLC use Google Analytics cookies to measure visits and use of this tool? ', 'MLC può usare i cookie di Google Analytics per misurare le visite e l’uso di questo strumento? ');
      const a = document.createElement('a');
      a.href = 'https://www.mlcpresentations.com/privacy-policy/';
      a.textContent = 'Privacy';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      box.append(a,document.createElement('br'));
      button(label('Reject','Rifiuta'),()=>choose('no'));
      button(label('Accept','Accetta'),()=>choose('yes'));
    }
    if (choice === 'yes') enable();
    if (choice) compact(); else show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',ui,{once:true});
  else ui();
})();
