/* Pepius Maximus ($PEPIUS) site config */
const CONTRACT_ADDRESS = '0xE8E7BdF6994ce3F5B0D9bf8b3b58ADAA5B449759';
const X_URL = 'https://x.com/pepius_meme';
const TELEGRAM_URL = '';

const LINKS = {
  buy: 'https://app.uniswap.org/swap?chain=ethereum&inputCurrency=ETH&outputCurrency=' + CONTRACT_ADDRESS,
  chart: 'https://dexscreener.com/ethereum/' + CONTRACT_ADDRESS,
  explorer: 'https://etherscan.io/token/' + CONTRACT_ADDRESS,
};
const API = 'https://api.dexscreener.com/tokens/v1/ethereum/' + CONTRACT_ADDRESS;

(function () {
  // links
  document.querySelectorAll('[data-link]').forEach(function (a) {
    var u = LINKS[a.getAttribute('data-link')];
    if (u) a.href = u;
  });
  // socials: show only when a real URL exists
  var socials = { x: X_URL, tg: TELEGRAM_URL };
  document.querySelectorAll('[data-social]').forEach(function (a) {
    var u = socials[a.getAttribute('data-social')];
    if (u) { a.href = u; a.hidden = false; } else { a.remove(); }
  });
  // CA text
  var short = CONTRACT_ADDRESS.slice(0, 6) + '\u2026' + CONTRACT_ADDRESS.slice(-4);
  document.querySelectorAll('[data-ca]').forEach(function (el) { el.textContent = CONTRACT_ADDRESS; });
  document.querySelectorAll('[data-ca-short]').forEach(function (el) { el.textContent = short; });

  // copy
  var toast = document.querySelector('[data-toast]');
  var tt;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(tt);
    tt = setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var done = function () {
        btn.classList.add('copied');
        var s = btn.querySelector('span'); if (s) s.textContent = 'Copied';
        setTimeout(function () { btn.classList.remove('copied'); if (s) s.textContent = 'Copy'; }, 1600);
        showToast('Contract address copied');
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(CONTRACT_ADDRESS).then(done, function () { fallbackCopy(CONTRACT_ADDRESS); done(); });
      } else { fallbackCopy(CONTRACT_ADDRESS); done(); }
    });
  });

  // nav shadow
  var nav = document.getElementById('nav');
  var onScroll = function () { if (nav) nav.classList.toggle('scrolled', window.scrollY > 20); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // reveal
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  // stats
  function fmtUsd(n) {
    if (n == null || isNaN(n)) return '--';
    n = Number(n);
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n.toFixed(0);
  }
  function fmtPrice(p) {
    if (p == null || isNaN(p)) return '--';
    p = Number(p);
    if (p >= 1) return '$' + p.toFixed(4);
    if (p >= 0.0001) return '$' + p.toFixed(6);
    var s = p.toExponential(3).split('e-');
    var zeros = parseInt(s[1], 10) - 1;
    var digits = s[0].replace('.', '').slice(0, 4);
    return '$0.0' + '<sub>' + zeros + '</sub>' + digits;
  }
  function set(k, v, html) {
    var el = document.querySelector('[data-stat="' + k + '"]');
    if (!el) return;
    if (html) el.innerHTML = v; else el.textContent = v;
  }
  var note = document.querySelector('[data-stats-note]');
  function load() {
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    fetch(API, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        clearTimeout(to);
        var pairs = Array.isArray(data) ? data : (data && data.pairs) || [];
        if (!pairs.length) throw new Error('no pairs');
        pairs.sort(function (a, b) { return ((b.liquidity && b.liquidity.usd) || 0) - ((a.liquidity && a.liquidity.usd) || 0); });
        var p = pairs[0];
        set('price', fmtPrice(p.priceUsd), true);
        set('mc', fmtUsd(p.marketCap != null ? p.marketCap : p.fdv));
        set('liq', fmtUsd(p.liquidity && p.liquidity.usd));
        set('vol', fmtUsd(p.volume && p.volume.h24));
        var ch = p.priceChange && p.priceChange.h24;
        var chEl = document.querySelector('[data-stat="change"]');
        if (chEl && ch != null && !isNaN(ch)) {
          chEl.textContent = (ch >= 0 ? '+' : '') + Number(ch).toFixed(2) + '% 24h';
          chEl.classList.add(ch >= 0 ? 'up' : 'down');
        }
        if (note) note.textContent = 'Live data from Dexscreener. Refreshes every 60 seconds.';
      })
      .catch(function () {
        clearTimeout(to);
        if (note) note.textContent = 'Live data is unavailable right now. Check the full chart on Dexscreener.';
      });
  }
  load();
  setInterval(load, 60000);
})();
