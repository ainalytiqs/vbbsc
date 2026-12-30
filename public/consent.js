// Cookie consent: analytics (Microsoft Clarity) and marketing (Meta Pixel).
// Stores the visitor's choice, passes it to Clarity's consent API, loads the Meta Pixel only
// after marketing consent, shows a banner until a choice is made, and opens a settings
// dialog from any [data-cookie-settings].
(function () {
  var KEY = 'vbbsc_consent2'; // value: {"an":true|false,"mk":true|false}
  var META_PIXEL_ID = '1517437617004694';
  function get() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); localStorage.removeItem('vbbsc_consent'); } catch (e) {} }
  function clearCookies(names) {
    names.forEach(function (n) {
      document.cookie = n + '=; Max-Age=0; path=/';
      document.cookie = n + '=; Max-Age=0; path=/; domain=.' + location.hostname.split('.').slice(-2).join('.');
    });
  }
  // Meta Pixel base code, run only after marketing consent
  function loadPixel() {
    if (window.fbq) { window.fbq('consent', 'grant'); return; }
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }
  function apply(v) {
    var an = !!(v && v.an), mk = !!(v && v.mk);
    if (typeof window.clarity === 'function') {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: an ? 'granted' : 'denied' });
    }
    if (!an) clearCookies(['_clck', '_clsk', 'CLID', 'MUID']);
    if (mk) loadPixel();
    else {
      if (window.fbq) window.fbq('consent', 'revoke');
      clearCookies(['_fbp', '_fbc']);
    }
  }
  apply(get());

  var css = '.ck-bar{position:fixed;left:16px;right:16px;bottom:16px;z-index:60;max-width:760px;margin:auto;background:#1d1235;color:#fff;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:18px 20px;display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;box-shadow:0 24px 60px -20px rgba(0,0,0,.6);font:15px/1.5 Manrope,system-ui,sans-serif}'
    + '.ck-bar p{margin:0;flex:1 1 320px;color:#e0d8f0}.ck-bar a{color:#bca8e8;font-weight:700}'
    + '.ck-btns{display:flex;gap:8px;flex-wrap:wrap}'
    + '.ck-b{min-height:44px;padding:0 18px;border-radius:10px;font:700 14.5px Manrope,system-ui,sans-serif;cursor:pointer;border:1.5px solid #bca8e8;background:transparent;color:#fff}'
    + '.ck-b.pri{background:#bca8e8;color:#17151b}'
    + '.ck-b:focus-visible,.ck-dlg button:focus-visible{outline:3px solid #bca8e8;outline-offset:3px}'
    + '.ck-dlg{border:0;padding:0;border-radius:18px;width:min(520px,calc(100vw - 24px));font:16px/1.55 Manrope,system-ui,sans-serif;color:#17151b}'
    + '.ck-dlg::backdrop{background:rgba(23,21,27,.62)}'
    + '.ck-dh{background:#1d1235;color:#fff;padding:22px 24px}.ck-dh h2{margin:0;font-size:24px;letter-spacing:-.02em}'
    + '.ck-db{padding:20px 24px 24px}.ck-db>p{color:#5a5466;font-size:15px;margin:0 0 6px}'
    + '.ck-row{display:flex;justify-content:space-between;gap:16px;align-items:center;border:1px solid #e2dcec;border-radius:12px;padding:14px 16px;margin-top:10px}'
    + '.ck-row b{display:block}.ck-row span{font-size:13.5px;color:#5a5466}.ck-row em{font-style:normal;font-size:13px;font-weight:700;color:#43277c;white-space:nowrap}'
    + '.ck-row input{width:22px;height:22px;accent-color:#43277c;flex:none}'
    + '.ck-db .ck-b{color:#43277c;border-color:#43277c;margin-top:18px}.ck-db .ck-b.pri{background:#43277c;color:#fff}'
    + '.ck-db a{color:#43277c;font-weight:700}'
    + '@media(max-width:520px){.ck-btns{width:100%}.ck-btns .ck-b{flex:1}}';

  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  var bar, dlg;

  function choose(v) {
    if (typeof v === 'string') v = { an: v === 'granted', mk: v === 'granted' };
    save(v); apply(v);
    if (bar) { bar.remove(); bar = null; }
  }

  function openSettings() {
    if (!dlg) {
      dlg = el('<dialog class="ck-dlg" aria-labelledby="ck-t"><div class="ck-dh"><h2 id="ck-t">Cookie settings</h2></div><div class="ck-db">'
        + '<p>Choose which cookies we can use. You can change this at any time.</p>'
        + '<div class="ck-row"><div><b>Strictly necessary</b><span>Page delivery and security by our hosting provider.</span></div><em>Always on</em></div>'
        + '<label class="ck-row"><div><b>Analytics</b><span>Microsoft Clarity shows us how visitors use the site, so we can improve it.</span></div><input type="checkbox" id="ck-an"></label>'
        + '<label class="ck-row"><div><b>Marketing</b><span>The Meta (Facebook and Instagram) pixel measures how our ads perform.</span></div><input type="checkbox" id="ck-mk"></label>'
        + '<p style="margin-top:14px">More in our <a href="/privacy-policy">privacy policy</a>.</p>'
        + '<div class="ck-btns"><button type="button" class="ck-b pri" id="ck-save">Save choices</button><button type="button" class="ck-b" id="ck-cancel">Cancel</button></div>'
        + '</div></dialog>');
      document.body.appendChild(dlg);
      dlg.querySelector('#ck-save').addEventListener('click', function () { choose({ an: dlg.querySelector('#ck-an').checked, mk: dlg.querySelector('#ck-mk').checked }); close(); });
      dlg.querySelector('#ck-cancel').addEventListener('click', close);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    }
    var c = get() || {};
    dlg.querySelector('#ck-an').checked = !!c.an;
    dlg.querySelector('#ck-mk').checked = !!c.mk;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }

  function init() {
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-cookie-settings]');
      if (t) { e.preventDefault(); openSettings(); }
    });
    if (!get()) {
      bar = el('<div class="ck-bar" role="region" aria-label="Cookie consent"><p>We use cookies to understand how visitors use this site and to measure our ads. See our <a href="/privacy-policy">privacy policy</a>.</p>'
        + '<div class="ck-btns"><button type="button" class="ck-b pri" data-ck="granted">Accept</button><button type="button" class="ck-b" data-ck="denied">Reject</button><button type="button" class="ck-b" data-cookie-settings>Settings</button></div></div>');
      bar.addEventListener('click', function (e) { var v = e.target.getAttribute && e.target.getAttribute('data-ck'); if (v) choose(v); });
      document.body.appendChild(bar);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
