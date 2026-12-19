(function () {
  var d = document.documentElement;
  var mq = matchMedia('(prefers-color-scheme: dark)');
  var colours = { purple: '#663b97', teal: '#0e6b6d', rose: '#b8325f', blue: '#2f5fd0' };
  var meta = document.querySelector('meta[name="theme-color"]');
  var btn = document.querySelector('.theme-btn');
  var panel = document.getElementById('theme-panel');
  function get(k, f) { try { return localStorage.getItem(k) || f; } catch (e) { return f; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var mode = get('club-mode', 'auto');
  var accent = get('club-accent', 'purple');
  if (!colours[accent]) accent = 'purple';

  function apply() {
    var dark = mode === 'dark' || (mode === 'auto' && mq.matches);
    d.dataset.theme = dark ? 'dark' : 'light';
    d.dataset.mode = mode;
    d.dataset.accent = accent;
    if (meta) meta.content = dark ? '#140d20' : colours[accent];
    document.querySelectorAll('[data-set-mode]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.setMode === mode);
    });
    document.querySelectorAll('[data-set-accent]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.setAccent === accent);
    });
  }
  function toggle(open) {
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open);
  }

  document.addEventListener('click', function (e) {
    var m = e.target.closest('[data-set-mode]');
    var a = e.target.closest('[data-set-accent]');
    if (m) { mode = m.dataset.setMode; put('club-mode', mode); apply(); return; }
    if (a) { accent = a.dataset.setAccent; put('club-accent', accent); apply(); return; }
    if (btn && btn.contains(e.target)) { toggle(panel.hidden); return; }
    if (panel && !panel.hidden && !panel.contains(e.target)) toggle(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel && !panel.hidden) { toggle(false); btn.focus(); }
  });
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () {
    if (mode === 'auto') apply();
  });
  apply();
})();
