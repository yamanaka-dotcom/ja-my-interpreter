(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var MAX_SEC = 60;
  var LABEL = {
    ja: { idle: '押して話す', rec: '話し終えたら押す', busy: '通訳中…' },
    my: { idle: 'နှိပ်ပြီး ပြောပါ', rec: 'ပြီးလျှင် နှိပ်ပါ', busy: 'ဘာသာပြန်နေသည်…' }
  };
  var DIRECTION = { ja: '日本語 → ミャンマー語', my: 'ミャンマー語 → 日本語', other: '他の言語 → 日本語' };

  function rpc(name, arg) {
    return window.Gemini[name](arg).catch(function (e) {
      if (e.code === 'key') setTimeout(openSettings, 0);
      throw e;
    });
  }

  var statusTimer;
  function status(msg, isError) {
    clearTimeout(statusTimer);
    $('status').textContent = '';
    if (!msg) return;
    var p = document.createElement('p');
    p.textContent = msg;
    if (isError) { p.className = 'err'; statusTimer = setTimeout(status, 8000); }
    $('status').appendChild(p);
  }

  // ---- 読み上げ ----
  var player = $('player'), playToken = 0, unlocked = false, currentUrl;
  // iPhoneは操作の直後でないと音を出せないため、最初のタップで無音を再生しておく
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    player.src = URL.createObjectURL(toWav(new Float32Array(800), 16000));
    var p = player.play();
    if (p) p.catch(function () { unlocked = false; });
  }
  function stopAudio() { playToken++; player.pause(); if (window.speechSynthesis) speechSynthesis.cancel(); }
  function say(item) {
    unlock();
    player.pause();
    var token = ++playToken;
    status('読み上げを準備しています…');
    if (!item.audio) {
      item.audio = item.load ? item.load() : rpc('speak', { text: item.translation });
      item.audio.catch(function () { item.audio = null; });
    }
    return item.audio.then(function (a) {
      if (token !== playToken) return;
      status();
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = URL.createObjectURL(new Blob([fromBase64(a.data)], { type: a.mime }));
      player.src = currentUrl;
      return player.play().catch(function (e) {
        if (e.name !== 'AbortError') status('音を出せませんでした。「再生」を押してください。', true);
      });
    }, function (e) { if (token === playToken) status(e.message, true); });
  }

  // ---- 結果カード ----
  function el(tag, cls, text, lang) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (lang === 'ja' || lang === 'my') n.lang = lang;
    return n;
  }
  function card(item, voices) {
    var c = el('article', 'card from-' + item.from);
    c.appendChild(el('span', 'tag', DIRECTION[item.from]));
    c.appendChild(el('p', 'orig', item.original, item.from));
    c.appendChild(el('p', 'trans', item.translation, item.to));
    if (item.back) c.appendChild(el('p', 'back', (item.from === 'ja' ? '訳の確認： ' : 'ပြန်စစ်ရန် - ') + item.back, item.from));
    var acts = el('div', 'acts');
    var play = el('button', '', '再生'), big = el('button', '', '大きく表示');
    play.onclick = function () { if (state === 'idle') say(item); };
    big.onclick = function () {
      var p = $('big').firstElementChild;
      p.textContent = item.translation; p.lang = item.to;
      $('show').showModal();
    };
    if (voices) { // 文字ページ：訳と元の文を、大きなボタンで発声する
      var source = { translation: item.original }, row = el('div', 'voices');
      var orig = el('button', 'speak sub', '元の文を発声');
      play.className = 'speak'; play.textContent = '訳を発声';
      orig.onclick = function () { if (state === 'idle') say(source); };
      row.appendChild(play); row.appendChild(orig);
      c.appendChild(row);
    } else acts.appendChild(play);
    acts.appendChild(big);
    c.appendChild(acts);
    return c;
  }
  $('close').onclick = function () { $('show').close(); };
  $('flip').onclick = function () { $('big').classList.toggle('flip'); };

  // ---- 録音 ----
  var state = 'idle', lang = null, recorder, stream, chunks, ctx, analyser, startedAt, discard;

  function render() {
    document.querySelectorAll('.mic').forEach(function (b) {
      var l = b.dataset.lang, mine = l === lang;
      b.classList.toggle('rec', mine && state === 'recording');
      b.disabled = state !== 'idle' && !(mine && state === 'recording');
      b.querySelector('small').textContent = LABEL[l][!mine || state === 'idle' ? 'idle' : state === 'recording' ? 'rec' : 'busy'];
      if (state !== 'recording') b.style.setProperty('--level', 0);
    });
    $('cancel').hidden = state !== 'recording';
    $('shoot').disabled = $('pick').disabled = state !== 'idle';
    document.querySelectorAll('nav [role=tab]').forEach(function (b) { b.disabled = state !== 'idle'; });
  }
  function set(s, l) { state = s; lang = l || null; render(); }

  function releaseMic() {
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
  }

  async function start(l) {
    if (!Gemini.hasKey()) return openSettings();
    stopAudio(); unlock(); status(); set('starting', l);
    try {
      if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('unsupported');
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      var resumed = ctx.resume();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      await resumed;
      recorder = new MediaRecorder(stream);
    } catch (e) {
      releaseMic(); set('idle');
      status(e.name === 'NotAllowedError' ? 'マイクを使えません。ブラウザの設定でマイクを「許可」にしてください。'
        : e.name === 'NotFoundError' ? 'マイクが見つかりません。' : 'このブラウザでは録音できません。ChromeまたはSafariで開いてください。', true);
      return;
    }
    chunks = []; discard = false;
    recorder.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = finish;
    analyser = ctx.createAnalyser(); analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    recorder.start(); startedAt = Date.now();
    set('recording', l); meter();
  }

  function meter() {
    if (state !== 'recording') return;
    var buf = new Uint8Array(analyser.fftSize), sum = 0, sec = (Date.now() - startedAt) / 1000;
    analyser.getByteTimeDomainData(buf);
    for (var i = 0; i < buf.length; i++) sum += Math.pow((buf[i] - 128) / 128, 2);
    var b = document.querySelector('.mic.rec');
    b.style.setProperty('--level', Math.min(1, Math.sqrt(sum / buf.length) * 5).toFixed(2));
    b.querySelector('small').textContent = LABEL[lang].rec + ' ' + Math.floor(sec) + '/' + MAX_SEC;
    if (sec >= MAX_SEC) return stop();
    requestAnimationFrame(meter);
  }
  function stop() {
    if (state !== 'recording') return;
    set('busy', lang);
    if (recorder.state !== 'inactive') recorder.stop();
  }

  async function finish() {
    var l = lang;
    releaseMic();
    if (discard) return set('idle');
    set('busy', l);
    try {
      var pcm = await toPcm16k(new Blob(chunks, { type: recorder.mimeType }));
      var peak = 0;
      for (var i = 0; i < pcm.length; i++) peak = Math.max(peak, Math.abs(pcm[i]));
      if (pcm.length < 16000 * 0.4 || peak < 0.01) throw new Error('声が聞き取れませんでした。ボタンを押してから話してください。');
      var item = await rpc('translateAudio', { from: l, data: await toBase64(toWav(pcm, 16000)) });
      $('empty').hidden = true; $('clear').hidden = false;
      var c = card(item);
      $('log').appendChild(c);
      c.scrollIntoView({ block: 'end' });
      set('idle');
      if ($('auto').checked) say(item);
    } catch (e) {
      set('idle');
      status(e.name === 'EncodingError' ? '録音を読み取れませんでした。もう一度お試しください。' : e.message, true);
    }
  }

  document.querySelectorAll('.mic').forEach(function (b) {
    b.onclick = function () {
      if (state === 'idle') start(b.dataset.lang);
      else if (state === 'recording') stop();
    };
  });
  $('cancel').onclick = function () { discard = true; stop(); };
  $('clear').onclick = function () {
    stopAudio(); status();
    document.querySelectorAll('#log .card').forEach(function (c) { c.remove(); });
    $('empty').hidden = false; $('clear').hidden = true;
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });

  // ---- 音声データの変換（機種ごとの録音形式の違いをWAVに統一） ----
  async function toPcm16k(blob) {
    var src = await ctx.decodeAudioData(await blob.arrayBuffer());
    var off = new OfflineAudioContext(1, Math.max(1, Math.ceil(src.duration * 16000)), 16000);
    var node = off.createBufferSource();
    node.buffer = src; node.connect(off.destination); node.start();
    return (await off.startRendering()).getChannelData(0);
  }
  function toWav(pcm, rate) {
    var v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    var str = function (o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVEfmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, pcm.length * 2, true);
    for (var i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
    return new Blob([v], { type: 'audio/wav' });
  }
  function toBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result.split(',')[1]); };
      r.onerror = function () { reject(new Error('データを読み込めませんでした。')); };
      r.readAsDataURL(blob);
    });
  }
  function fromBase64(s) {
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // ---- 写真 ----
  $('shoot').onclick = function () { $('camera').click(); };
  $('pick').onclick = function () { $('library').click(); };
  $('camera').onchange = $('library').onchange = async function () {
    var file = this.files[0];
    this.value = '';
    if (!file) return;
    stopAudio();
    $('photo-out').textContent = ''; $('photo-empty').hidden = true;
    set('photo'); status('写真の文字を読み取っています…');
    try {
      var jpeg = await shrink(file);
      $('preview').src = 'data:image/jpeg;base64,' + jpeg; $('preview').hidden = false;
      $('photo-out').appendChild(card(await rpc('translateImage', { data: jpeg })));
      status();
    } catch (e) { status(e.message, true); }
    set('idle');
  };
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.85).split(',')[1]);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('この写真は開けませんでした。別の写真をお試しください。')); };
      img.src = url;
    });
  }

  // ---- 文字 ----
  $('input').oninput = function () { $('go').disabled = !this.value.trim() || state !== 'idle'; };
  $('go').onclick = async function () {
    var text = $('input').value.trim();
    if (!text || state !== 'idle') return;
    stopAudio(); $('input').blur();
    $('text-out').textContent = '';
    set('text'); $('go').disabled = true; status('翻訳しています…');
    try {
      // ミャンマー文字が含まれていればミャンマー語とみなす
      $('text-out').appendChild(card(await rpc('translateText', { from: /[\u1000-\u109F]/.test(text) ? 'my' : 'ja', text: text }), true));
      status();
    } catch (e) { status(e.message, true); }
    set('idle'); $('go').disabled = false;
  };

  // ---- 設定 ----
  function openSettings() {
    $('key').value = ''; $('key-msg').textContent = '';
    $('key-state').textContent = Gemini.hasKey() ? 'キーは登録済みです。' : 'はじめに、Geminiの APIキーを登録してください。';
    $('key-delete').hidden = $('key-close').hidden = !Gemini.hasKey();
    $('guide').open = !Gemini.hasKey();
    if (!$('settings').open) $('settings').showModal();
  }
  $('open-settings').onclick = function () { if (state === 'idle') openSettings(); };
  $('key-close').onclick = function () { $('settings').close(); };
  $('settings').oncancel = function (e) { if (!Gemini.hasKey()) e.preventDefault(); };
  $('key-form').onsubmit = async function (e) {
    e.preventDefault();
    $('key-save').disabled = true; $('key-msg').className = ''; $('key-msg').textContent = '確認しています…';
    try {
      await Gemini.saveKey($('key').value);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
      $('settings').close(); status('キーを登録しました。'); setTimeout(status, 3000);
    } catch (err) { $('key-msg').className = 'err'; $('key-msg').textContent = err.message; }
    $('key').value = ''; $('key-save').disabled = false;
  };
  $('key-delete').onclick = function () {
    if (!confirm('この端末からキーを消しますか？')) return;
    Gemini.clearKey(); openSettings();
  };

  // ---- タブ ----
  document.querySelectorAll('nav [role=tab]').forEach(function (tab) {
    tab.onclick = function () {
      stopAudio(); status();
      document.querySelectorAll('nav [role=tab]').forEach(function (t) {
        t.setAttribute('aria-selected', t === tab);
        $(t.getAttribute('aria-controls')).hidden = t !== tab;
      });
      $('mics').hidden = tab.id !== 'tab-voice';
    };
  });
  window.App = { say: say, rpc: rpc, stopAudio: stopAudio }; // 勉強ページ（study.js）が使う
  render();
  if (!Gemini.hasKey()) openSettings();
})();
