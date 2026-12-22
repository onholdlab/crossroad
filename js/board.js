/* 十字路口共用排行榜:成績存在 onholdlab 的 Cloudflare Worker「ohl-api」+ D1(程式在 onholdlab/ohl-api)。
   每台裝置一個隨機 id,排行榜每台裝置只取最好的一筆;同一台裝置 5 秒內只能送一筆。 */
(function () {
  'use strict';
  var CR = window.CR;
  /* 只要填這一行:ohl-api 部署後的網址,例如 https://ohl-api.xxxx.workers.dev */
  var CFG = { api: 'https://ohl-api.onholdlab.workers.dev' };
  var SPOTS = 11;

  function base() { return CFG.api.replace(/\/+$/, ''); }
  function timeout(ms) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, ms);
    return { signal: ctl ? ctl.signal : undefined, done: function () { clearTimeout(t); } };
  }

  var device = null;
  function deviceId() {
    if (device) return device;
    /* 這組代碼會跟著成績公開,所以只給排行榜用(cr-device),不能跟 8 棒接力認人的代碼共用。
       以前上過榜的人沿用舊的 ohl-device,舊成績才認得出是自己。 */
    try {
      device = localStorage.getItem('cr-device');
      if (!device && (localStorage.getItem('scramble-best') || localStorage.getItem('bump-best')) &&
          localStorage.getItem('ohl-device') !== localStorage.getItem('relay-device')) device = localStorage.getItem('ohl-device');
    } catch (e) {}
    if (!device || device.length < 8) {
      device = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    }
    try { localStorage.setItem('cr-device', device); } catch (e) {}
    return device;
  }
  deviceId(); /* 開頁就定下來:等玩完才定,會把這一局的紀錄誤認成「以前上過榜」 */

  /* 暱稱:求生與撞人賽共用 */
  function getNick() {
    var n = '';
    try { n = localStorage.getItem('cr-nick') || localStorage.getItem('bump-nick') || ''; } catch (e) {}
    return n || tr('玩家', 'Player') + (100 + ((Math.random() * 900) | 0));
  }
  function setNick(n) { try { localStorage.setItem('cr-nick', String(n).trim()); } catch (e) {} }
  function cleanNick(n) { return (String(n || '').trim() || tr('玩家', 'Player')).slice(0, 12); }

  function load(game) {
    if (!CFG.api) return Promise.resolve({ ok: false, rows: [] });
    var to = timeout(8000);
    var q = base() + '/leaderboard?game=' + encodeURIComponent(game) + '&limit=' + SPOTS;
    return fetch(q, { signal: to.signal }).then(function (r) {
      to.done();
      if (!r.ok) throw new Error('http_' + r.status);
      return r.json();
    }).then(function (rows) {
      return { ok: true, rows: rows.map(function (x) { return { name: x.name, score: Number(x.score) || 0, me: x.device === deviceId() }; }) };
    }, function () { to.done(); return { ok: false, rows: [] }; });
  }

  function submit(game, name, score) {
    if (!CFG.api) return Promise.resolve({ ok: false });
    var to = timeout(8000);
    return fetch(base() + '/scores', {
      method: 'POST', signal: to.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: game, name: cleanNick(name), score: score, device: deviceId() })
    }).then(function (r) { to.done(); return { ok: r.status === 201 || r.status === 200 }; },
      function () { to.done(); return { ok: false }; });
  }

  /* 把排行榜畫進 <ol>;fmt 把分數轉成要顯示的文字 */
  function render(ol, res, fmt) {
    ol.textContent = '';
    var msg = null;
    if (!res) msg = tr('讀取中…', 'Loading…');
    else if (!res.ok) msg = tr('目前連不上排行榜。', 'Can\'t reach the leaderboard right now.');
    else if (!res.rows.length) msg = tr('還沒有人上榜,成為第一個!', 'No one on the board yet. Be the first!');
    if (msg) {
      var m = document.createElement('li'); m.className = 'msg'; m.textContent = msg; ol.appendChild(m);
      return;
    }
    res.rows.forEach(function (r, i) {
      var li = document.createElement('li');
      if (r.me) li.className = 'me';
      var a = document.createElement('span'); a.textContent = String(i + 1);
      var b = document.createElement('span'); b.textContent = cleanNick(r.name) + (r.me ? tr('(你)', ' (you)') : '');
      var c = document.createElement('b'); c.textContent = fmt(r.score);
      li.appendChild(a); li.appendChild(b); li.appendChild(c);
      ol.appendChild(li);
    });
  }

  /* 沒在玩的時候(選單、結算畫面)每 20 秒重抓一次排行榜;切回分頁時也馬上重抓。
     mode 是 CR.modes 裡的模式物件,只在它是目前模式時才抓 */
  function autoRefresh(mode, fn) {
    function idle() { return CR.mode === mode && CR.state !== 'play' && CR.state !== 'countdown' && !document.hidden; }
    setInterval(function () { if (idle()) fn(); }, 20000);
    document.addEventListener('visibilitychange', function () { if (idle()) fn(); });
  }

  CR.board = { autoRefresh: autoRefresh, load: load, submit: submit, render: render, getNick: getNick, setNick: setNick, cleanNick: cleanNick, SPOTS: SPOTS };
})();
