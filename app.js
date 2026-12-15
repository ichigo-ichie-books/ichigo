/* 一期一会 — 全画面の共通の処理
   ・端末に覚える物（localStorage。どこにも送らない）：ichigo_seen／ichigo_day／ichigo_today／ichigo_read_<番号>／
     ichigo_glad_<番号>／ichigo_asked_<番号>／ichigo_anim_day／ichigo_report_<番号>
   ・作品の読み込み：公開タブのCSV → 駄目なら受け口の list
   ・外部のライブラリなし。人が書いた文字は textContent でだけ画面に出す */
(function (w, d) {
  'use strict';
  var C = w.ICHIGO_CONFIG || {};
  var GENRES = ['恋愛', 'ファンタジー', 'SF', 'ミステリー', 'ホラー', 'ヒューマンドラマ', '歴史・時代', 'コメディ', 'その他'];
  var CHECK = false;   /* 本番：試し用の表示は出さない */

  function url_(v) { v = String(v || '').trim(); return /^https:\/\/[^\s★]+$/.test(v) ? v : ''; }
  var API = url_(C.API_URL), CSV = url_(C.WORKS_CSV_URL);

  /* ---------- 日付（日本時間） ---------- */
  function jst(offsetDays) { return new Date(Date.now() + 9 * 36e5 + (offsetDays || 0) * 864e5); }
  function day(offsetDays) { return jst(offsetDays).toISOString().slice(0, 10); }
  function label() { var t = jst(); return (t.getUTCMonth() + 1) + '月' + t.getUTCDate() + '日（' + '日月火水木金土'.charAt(t.getUTCDay()) + '）'; }
  function md() { var t = jst(); return { m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }

  /* ---------- 端末に覚える ---------- */
  var store = {
    get: function (k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { w.localStorage.setItem(k, v); } catch (e) {} },
    getJSON: function (k, def) { try { var v = JSON.parse(w.localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } },
    setJSON: function (k, v) { try { w.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  function seen() { var a = store.getJSON('ichigo_seen', []); return Array.isArray(a) ? a.map(String) : []; }
  function drawnToday() { var s = store.getJSON('ichigo_today', null); return (store.get('ichigo_day') === day() && s && s.id) ? s : null; }
  function commit(work) {
    var a = seen(); if (a.indexOf(work.id) < 0) a.push(work.id);
    store.setJSON('ichigo_seen', a);
    store.set('ichigo_day', day());
    store.setJSON('ichigo_today', { id: work.id, title: work.title, genre: work.genre, synopsis: work.synopsis, url: work.url, penname: work.penname, sns: work.sns });
  }
  function randInt(n) {
    if (w.crypto && w.crypto.getRandomValues) { var a = new Uint32Array(1); w.crypto.getRandomValues(a); return a[0] % n; }
    return Math.floor(Math.random() * n);
  }
  /* 公開中の作品から、出会った物を除いてランダムに1冊（genre が空なら全部から） */
  function draw(works, genre) {
    var s = seen();
    var pool = works.filter(function (x) { return s.indexOf(x.id) < 0 && (!genre || x.genre === genre); });
    return pool.length ? pool[randInt(pool.length)] : null;
  }

  /* ---------- 作品の読み込み ---------- */
  var SAMPLE = [];   /* 本番：見本の作品は持たない */
  var HEAD = { '番号': 'id', '題名': 'title', 'ジャンル': 'genre', 'あらすじ': 'synopsis', '作品URL': 'url', 'ペンネーム': 'penname', 'SNSのURL': 'sns' };

  function parseCSV(text) {
    var rows = [], row = [], f = '', q = false, i, c;
    text = String(text).replace(/^﻿/, '');
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i);
      if (q) {
        if (c === '"') { if (text.charAt(i + 1) === '"') { f += '"'; i++; } else q = false; }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else if (c !== '\r') f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function clean(x) {
    var o = { id: String(x.id || '').trim(), title: String(x.title || '').trim(), genre: String(x.genre || '').trim(),
              synopsis: String(x.synopsis || '').trim(), url: url_(x.url), penname: String(x.penname || '').trim(), sns: url_(x.sns) };
    return (o.id && o.title && o.url) ? o : null;   /* 番号・題名・URLのどれかが無い行は使わない */
  }
  function fromCSV(text) {
    var rows = parseCSV(text); if (!rows.length) return [];
    var idx = {}; rows[0].forEach(function (h, i) { h = String(h).trim(); if (HEAD[h]) idx[HEAD[h]] = i; });
    if (idx.id == null || idx.title == null || idx.url == null) throw new Error('CSV_HEAD');
    return rows.slice(1).map(function (r) { var o = {}; Object.keys(idx).forEach(function (k) { o[k] = r[idx[k]]; }); return clean(o); }).filter(Boolean);
  }
  /* 戻り値：{ works:[…], source:'CSV'|'受け口'|'見本' } */
  function loadWorks() {
    function viaApi() { return api('list').then(function (o) { if (!o || !o.ok) throw new Error('LIST'); return { works: (o.works || []).map(clean).filter(Boolean), source: '受け口' }; }); }
    var p;
    if (CSV) {
      p = w.fetch(CSV, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
           .then(function (t) { return { works: fromCSV(t), source: 'CSV' }; });
      if (API) p = p.catch(function (e) { diag('CSVは読めなかった：' + (e && e.message)); return viaApi(); });
    } else if (API) p = viaApi();
    else p = Promise.resolve({ works: SAMPLE.slice(), source: '見本' });
    return p.then(function (res) { diag('作品の読み込み：' + res.source + '（' + res.works.length + '件）'); return res; });
  }

  /* ---------- 受け口へ送る ---------- */
  function post(data) {
    return w.fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data), redirect: 'follow' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function jsonp(data) {
    return new Promise(function (res, rej) {
      var cb = 'ichigoCb' + Date.now() + randInt(1e6), s = d.createElement('script'), q = [], k;
      var t = setTimeout(function () { done(); rej(new Error('TIMEOUT')); }, 60000);   /* 登録は受け口が作品URLを開いて確かめるので、長めに待つ */
      function done() { clearTimeout(t); try { delete w[cb]; } catch (e) { w[cb] = undefined; } if (s.parentNode) s.parentNode.removeChild(s); }
      w[cb] = function (o) { done(); res(o); };
      for (k in data) if (data[k] != null) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(data[k]));
      q.push('callback=' + cb);
      s.src = API + (API.indexOf('?') < 0 ? '?' : '&') + q.join('&');
      s.onerror = function () { done(); rej(new Error('JSONP')); };
      d.head.appendChild(s);
    });
  }
  /* 送り方を決める：先に ping を fetch で送り、返事が読めたら fetch、駄目なら JSONP（決めた物はタブを閉じるまで覚える）。
     登録などを送ってから切り替えると二重に届くことがあるので、必ず ping で先に決める */
  var tp = null;
  function transport() {
    if (C.TRANSPORT === 'fetch' || C.TRANSPORT === 'jsonp') return Promise.resolve(C.TRANSPORT);
    if (tp) return tp;
    var s = null; try { s = w.sessionStorage.getItem('ichigo_transport'); } catch (e) {}
    if (s) return (tp = Promise.resolve(s));
    tp = post({ action: 'ping' }).then(function (o) { if (!o || !o.ok) throw new Error('PING'); return 'fetch'; }, function () { return 'jsonp'; })
      .then(function (t) { try { w.sessionStorage.setItem('ichigo_transport', t); } catch (e) {} return t; });
    return tp;
  }
  function api(action, data) {
    if (!API) return Promise.reject(new Error('NO_API'));
    var o = {}, k; for (k in (data || {})) o[k] = data[k]; o.action = action;
    return transport().then(function (t) { diag('送り方：' + t); return t === 'jsonp' ? jsonp(o) : post(o); });
  }

  /* ---------- 画面の小物 ---------- */
  function $(id) { return d.getElementById(id); }
  function text(el, v) { if (typeof el === 'string') el = $(el); if (el) el.textContent = v == null ? '' : String(v); return el; }
  function param(name) { var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : null; }
  function diag(line) { if (CHECK) try { console.log('[一期一会] ' + line); } catch (e) {} }   /* 本番は何も出さない */
  function go(href) { location.href = href; }

  w.Ichigo = { C: C, API: API, CSV: CSV, GENRES: GENRES, day: day, label: label, md: md, store: store, seen: seen,
               drawnToday: drawnToday, commit: commit, draw: draw, loadWorks: loadWorks, api: api,
               $: $, text: text, param: param, diag: diag, go: go, url: url_ };
})(window, document);
