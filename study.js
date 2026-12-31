// 勉強：言葉のカードとクイズ。言葉は端末内に持ち、読み上げだけGeminiを使う
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  // [日本語, よみ, ローマ字, ミャンマー語, ミャンマー語のカタカナ読み（目安）]
  var SETS = [
    { ja: 'あいさつ', my: 'နှုတ်ဆက်ခြင်း', words: [
      ['こんにちは', 'こんにちは', 'konnichiwa', 'မင်္ဂလာပါ', 'ミンガラーバー'],
      ['ありがとうございます', 'ありがとうございます', 'arigatō gozaimasu', 'ကျေးဇူးတင်ပါတယ်', 'チェーズーティンバーデー'],
      ['ごめんなさい', 'ごめんなさい', 'gomen nasai', 'တောင်းပန်ပါတယ်', 'タウンバンバーデー'],
      ['はじめまして', 'はじめまして', 'hajimemashite', 'တွေ့ရတာ ဝမ်းသာပါတယ်', 'トゥエヤダー ウンターバーデー'],
      ['お元気ですか', 'おげんきですか', 'ogenki desu ka', 'နေကောင်းလား', 'ネーカウンラー'],
      ['元気です', 'げんきです', 'genki desu', 'နေကောင်းပါတယ်', 'ネーカウンバーデー'],
      ['また会いましょう', 'またあいましょう', 'mata aimashō', 'နောက်မှ တွေ့မယ်', 'ナウフマ トゥエメー'],
      ['おやすみなさい', 'おやすみなさい', 'oyasumi nasai', 'ကောင်းသောညပါ', 'カウンドーニャバー']
    ] },
    { ja: '自己紹介', my: 'မိတ်ဆက်ခြင်း', words: [
      ['お名前は何ですか', 'おなまえは なんですか', 'onamae wa nan desu ka', 'နာမည် ဘယ်လို ခေါ်လဲ', 'ナンメー ベーロー コーレー'],
      ['どこから来ましたか', 'どこから きましたか', 'doko kara kimashita ka', 'ဘယ်က လာတာလဲ', 'ベーガ ラーダーレー'],
      ['日本人です', 'にほんじんです', 'nihonjin desu', 'ဂျပန်လူမျိုးပါ', 'ジャパンルーミョーバー'],
      ['ミャンマー人です', 'みゃんまーじんです', 'myanmājin desu', 'မြန်မာလူမျိုးပါ', 'ミャンマールーミョーバー'],
      ['どこに住んでいますか', 'どこに すんでいますか', 'doko ni sunde imasu ka', 'ဘယ်မှာ နေလဲ', 'ベーフマー ネーレー'],
      ['何歳ですか', 'なんさいですか', 'nansai desu ka', 'အသက် ဘယ်လောက်လဲ', 'アテッ ベーラウレー'],
      ['家族は何人ですか', 'かぞくは なんにんですか', 'kazoku wa nannin desu ka', 'မိသားစု ဘယ်နှစ်ယောက်လဲ', 'ミーターズ ベーフナヤウレー'],
      ['友だちです', 'ともだちです', 'tomodachi desu', 'သူငယ်ချင်းပါ', 'タンゲージンバー']
    ] },
    { ja: 'よく使う言葉', my: 'အသုံးများသော စကား', words: [
      ['はい', 'はい', 'hai', 'ဟုတ်ကဲ့', 'ホウッケ'],
      ['いいえ、違います', 'いいえ、ちがいます', 'iie, chigaimasu', 'မဟုတ်ဘူး', 'マホウッブー'],
      ['わかります', 'わかります', 'wakarimasu', 'နားလည်ပါတယ်', 'ナーレーバーデー'],
      ['わかりません', 'わかりません', 'wakarimasen', 'နားမလည်ဘူး', 'ナーマレーブー'],
      ['知りません', 'しりません', 'shirimasen', 'မသိဘူး', 'マティブー'],
      ['もう一度言ってください', 'もういちど いってください', 'mō ichido itte kudasai', 'ထပ်ပြောပါဦး', 'タッピョーバーオウン'],
      ['ゆっくり話してください', 'ゆっくり はなしてください', 'yukkuri hanashite kudasai', 'ဖြည်းဖြည်း ပြောပါ', 'ピェービェー ピョーバー'],
      ['少し待ってください', 'すこし まってください', 'sukoshi matte kudasai', 'ခဏ စောင့်ပါ', 'カナ サウンバー'],
      ['大丈夫です', 'だいじょうぶです', 'daijōbu desu', 'ရပါတယ်', 'ヤーバーデー'],
      ['これは何ですか', 'これは なんですか', 'kore wa nan desu ka', 'ဒါ ဘာလဲ', 'ダー バーレー'],
      ['日本語を話せますか', 'にほんごを はなせますか', 'nihongo o hanasemasu ka', 'ဂျပန်စကား ပြောတတ်လား', 'ジャパンザガー ピョータッラー']
    ] },
    { ja: '食事', my: 'အစားအသောက်', words: [
      ['ごはんを食べましたか', 'ごはんを たべましたか', 'gohan o tabemashita ka', 'ထမင်း စားပြီးပြီလား', 'タミン サーピービーラー'],
      ['食べてください', 'たべてください', 'tabete kudasai', 'စားပါ', 'サーバー'],
      ['おいしいです', 'おいしいです', 'oishii desu', 'စားကောင်းပါတယ်', 'サーカウンバーデー'],
      ['辛いです', 'からいです', 'karai desu', 'စပ်တယ်', 'サッテー'],
      ['水をください', 'みずを ください', 'mizu o kudasai', 'ရေ ပေးပါ', 'イェー ペーバー'],
      ['おなかがすきました', 'おなかが すきました', 'onaka ga sukimashita', 'ဗိုက်ဆာတယ်', 'バイッサーデー'],
      ['おなかがいっぱいです', 'おなかが いっぱいです', 'onaka ga ippai desu', 'ဗိုက်ပြည့်ပြီ', 'バイッピェービー'],
      ['好きです', 'すきです', 'suki desu', 'ကြိုက်တယ်', 'チャイッテー']
    ] },
    { ja: '買い物・外出', my: 'ဈေးဝယ်ခြင်း၊ အပြင်သွားခြင်း', words: [
      ['いくらですか', 'いくらですか', 'ikura desu ka', 'ဘယ်လောက်လဲ', 'ベーラウレー'],
      ['値段が高いです', 'ねだんが たかいです', 'nedan ga takai desu', 'ဈေးကြီးတယ်', 'ゼーチーデー'],
      ['値段が安いです', 'ねだんが やすいです', 'nedan ga yasui desu', 'ဈေးပေါတယ်', 'ゼーポーデー'],
      ['これをください', 'これを ください', 'kore o kudasai', 'ဒါ ပေးပါ', 'ダー ペーバー'],
      ['トイレはどこですか', 'といれは どこですか', 'toire wa doko desu ka', 'အိမ်သာ ဘယ်မှာလဲ', 'エインダー ベーフマーレー'],
      ['駅はどこですか', 'えきは どこですか', 'eki wa doko desu ka', 'ဘူတာ ဘယ်မှာလဲ', 'ブーダー ベーフマーレー'],
      ['右', 'みぎ', 'migi', 'ညာဘက်', 'ニャーベッ'],
      ['左', 'ひだり', 'hidari', 'ဘယ်ဘက်', 'ベーベッ'],
      ['行きましょう', 'いきましょう', 'ikimashō', 'သွားရအောင်', 'トゥワーヤアウン']
    ] },
    { ja: '体調・困ったとき', my: 'ကျန်းမာရေး၊ အကူအညီ', words: [
      ['手伝ってください', 'てつだってください', 'tetsudatte kudasai', 'ကူညီပါ', 'クーニーバー'],
      ['疲れました', 'つかれました', 'tsukaremashita', 'ပင်ပန်းတယ်', 'ピンバンデー'],
      ['頭が痛いです', 'あたまが いたいです', 'atama ga itai desu', 'ခေါင်းကိုက်တယ်', 'ガウンカイッテー'],
      ['おなかが痛いです', 'おなかが いたいです', 'onaka ga itai desu', 'ဗိုက်နာတယ်', 'バイッナーデー'],
      ['熱があります', 'ねつが あります', 'netsu ga arimasu', 'ဖျားနေတယ်', 'ピャーネーデー'],
      ['病院に行きたいです', 'びょういんに いきたいです', 'byōin ni ikitai desu', 'ဆေးရုံ သွားချင်တယ်', 'セーヨウン トゥワーヂンデー'],
      ['医者を呼んでください', 'いしゃを よんでください', 'isha o yonde kudasai', 'ဆရာဝန် ခေါ်ပေးပါ', 'サヤーウン コーペーバー'],
      ['危険です', 'きけんです', 'kiken desu', 'အန္တရာယ်ရှိတယ်', 'アンダイェーシーデー']
    ] },
    { ja: '数字', my: 'ဂဏန်း', words: [
      ['1', 'いち', 'ichi', 'တစ်', 'ティッ'], ['2', 'に', 'ni', 'နှစ်', 'フニッ'], ['3', 'さん', 'san', 'သုံး', 'トウン'],
      ['4', 'よん', 'yon', 'လေး', 'レー'], ['5', 'ご', 'go', 'ငါး', 'ンガー'], ['6', 'ろく', 'roku', 'ခြောက်', 'チャウッ'],
      ['7', 'なな', 'nana', 'ခုနစ်', 'クンニッ'], ['8', 'はち', 'hachi', 'ရှစ်', 'シッ'], ['9', 'きゅう', 'kyū', 'ကိုး', 'コー'],
      ['10', 'じゅう', 'jū', 'တစ်ဆယ်', 'タセー'], ['100', 'ひゃく', 'hyaku', 'တစ်ရာ', 'タヤー'], ['1000', 'せん', 'sen', 'တစ်ထောင်', 'タタウン']
    ] },
    { ja: '時間', my: 'အချိန်', words: [
      ['今', 'いま', 'ima', 'အခု', 'アクー'], ['今日', 'きょう', 'kyō', 'ဒီနေ့', 'ディーネ'],
      ['明日', 'あした', 'ashita', 'မနက်ဖြန်', 'マネッピャン'], ['昨日', 'きのう', 'kinō', 'မနေ့က', 'マネガ'],
      ['毎日', 'まいにち', 'mainichi', 'နေ့တိုင်း', 'ネダイン'], ['来週', 'らいしゅう', 'raishū', 'နောက်အပတ်', 'ナウアパッ'],
      ['朝', 'あさ', 'asa', 'မနက်', 'マネッ'], ['夜', 'よる', 'yoru', 'ည', 'ニャ']
    ] }
  ];
  // 画面の文字。学ぶ人の母語で出す（ミャンマー語を学ぶ人には日本語、日本語を学ぶ人にはミャンマー語）
  var UI = {
    ja: { card: 'カード', quiz: 'クイズ', show: '意味を見る', hear: '聞く', prev: '前へ', next: '次へ', weak: '苦手な言葉', ok: '正解です', ng: '正解は：', again: 'もう一度', done: '正解', count: '語', none: '苦手な言葉はまだありません。クイズで間違えた言葉がここに入ります。' },
    my: { card: 'ကတ်', quiz: 'ဉာဏ်စမ်း', show: 'အဓိပ္ပာယ် ကြည့်ရန်', hear: 'နားထောင်ရန်', prev: 'ရှေ့သို့ ပြန်သွားရန်', next: 'ဆက်သွားရန်', weak: 'ခက်သော စကားလုံးများ', ok: 'မှန်ပါတယ်', ng: 'အဖြေမှန် - ', again: 'ထပ်လုပ်ရန်', done: 'အဖြေမှန်', count: 'လုံး', none: 'ခက်သော စကားလုံး မရှိသေးပါ။' }
  };
  var ALL = [];
  SETS.forEach(function (s) { s.words = s.words.map(function (w) { var o = { ja: w[0], kana: w[1], roma: w[2], my: w[3], kata: w[4] }; ALL.push(o); return o; }); });

  var STORE = 'interpreter.study';
  var save = { learn: 'my', mode: 'card', set: '0', weak: { ja: [], my: [] } };
  try {
    var old = JSON.parse(localStorage.getItem(STORE));
    if (old && old.weak && Array.isArray(old.weak.ja) && Array.isArray(old.weak.my) && (old.learn === 'ja' || old.learn === 'my') && (old.set === 'weak' || SETS[old.set])) save = old;
  } catch (e) { /* 記録がなければ最初から */ }
  function store() { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch (e) { /* 保存できなくても使える */ } }

  var list = [], at = 0, open = false, score = 0, choices = null, picked = null;
  function native() { return save.learn === 'my' ? 'ja' : 'my'; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function weakWords() { return ALL.filter(function (w) { return save.weak[save.learn].indexOf(w.ja) >= 0; }); }

  function begin() {
    var words = save.set === 'weak' ? weakWords() : SETS[save.set].words;
    list = save.mode === 'quiz' ? shuffle(words) : words;
    at = 0; score = 0; ask();
  }
  function ask() {
    open = false; picked = null; choices = null;
    var w = list[at];
    if (w && save.mode === 'quiz') {
      // まちがいの選択肢は同じ分野から選び、足りなければ全体から補う
      var home = SETS.filter(function (s) { return s.words.indexOf(w) >= 0; })[0].words;
      choices = shuffle([w].concat(shuffle(home.filter(function (x) { return x !== w; })).slice(0, 3)));
    }
    draw();
  }

  // ---- 読み上げ ----
  // 日本語は端末の声を使う。ミャンマー語はGeminiで作り、2回目からは端末に残した音を使う（無料枠の節約）
  async function voice(text) {
    var box = null, id = './voice/' + encodeURIComponent(text);
    try { box = await caches.open('study-voice-1'); var hit = await box.match(id); if (hit) return await hit.json(); } catch (e) { /* 残せない端末では毎回作る */ }
    var a = await window.App.rpc('speak', { text: text });
    if (box) box.put(id, new Response(JSON.stringify(a))).catch(function () {});
    return a;
  }
  function hear(w) {
    var text = save.learn === 'my' ? w.my : w.kana, synth = window.speechSynthesis;
    if (save.learn === 'ja' && synth) {
      var v = synth.getVoices();
      if (!v.length || v.some(function (x) { return /^ja/i.test(x.lang); })) {
        window.App.stopAudio();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'ja-JP'; u.rate = 0.85;
        return synth.speak(u);
      }
    }
    window.App.say({ translation: text, load: function () { return voice(text); } });
  }

  // ---- 表示 ----
  function el(tag, cls, text, lang) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (lang) n.lang = lang;
    return n;
  }
  function button(cls, text, fn, lang) { var b = el('button', cls, text, lang || native()); b.onclick = fn; return b; }
  function draw() {
    var t = UI[native()], box = $('study-body'), w = list[at], quiz = save.mode === 'quiz';
    document.querySelectorAll('[data-learn]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.learn === save.learn); });
    document.querySelectorAll('[data-mode]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.mode === save.mode); b.textContent = t[b.dataset.mode]; b.lang = native();
    });
    var sel = $('study-set'); sel.textContent = ''; sel.lang = native();
    SETS.forEach(function (s, i) { sel.add(new Option(s[native()], String(i))); });
    sel.add(new Option(t.weak + '（' + weakWords().length + '）', 'weak'));
    sel.value = save.set;
    box.textContent = '';
    if (!list.length) { box.appendChild(el('p', 'empty', t.none, native())); return; }
    if (!w) {
      var end = el('div', 'word');
      end.appendChild(el('p', 'count', t.done, native()));
      end.appendChild(el('p', 'big-word', score + ' / ' + list.length));
      box.appendChild(end);
      box.appendChild(button('btn', t.again, begin));
      return;
    }
    var c = el('div', 'word');
    c.appendChild(el('p', 'count', (at + 1) + ' / ' + list.length));
    c.appendChild(el('p', 'big-word', save.learn === 'my' ? w.my : w.ja, save.learn));
    c.appendChild(el('p', 'yomi', save.learn === 'my' ? w.kata : (w.kana === w.ja ? '' : w.kana + '\n') + w.roma, 'ja'));
    c.appendChild(button('hear', t.hear, function () { hear(w); }));
    if (!quiz) c.appendChild(open ? el('p', 'mean', w[native()], native()) : button('btn sub', t.show, function () { open = true; draw(); }));
    box.appendChild(c);
    if (!quiz) {
      var row = el('div', 'row');
      var prev = button('btn sub', t.prev, function () { at--; ask(); }), next = button('btn', t.next, function () { at = (at + 1) % list.length; ask(); });
      prev.disabled = at === 0;
      row.appendChild(prev); row.appendChild(next); box.appendChild(row);
      return;
    }
    var opts = el('div', 'opts');
    choices.forEach(function (x) {
      var b = button('opt', x[native()], function () { answer(x); });
      b.disabled = !!picked;
      if (picked && x === w) b.classList.add('ok');
      else if (picked === x) b.classList.add('ng');
      opts.appendChild(b);
    });
    box.appendChild(opts);
    if (picked) {
      var p = el('p', picked === w ? 'judge' : 'judge bad', picked === w ? t.ok : t.ng + w[native()], native());
      p.setAttribute('role', 'status');
      box.appendChild(p);
      var n = button('btn', t.next, function () { at++; ask(); });
      box.appendChild(n); n.scrollIntoView({ block: 'end' });
    }
  }
  function answer(x) {
    var w = list[at], weak = save.weak[save.learn], i = weak.indexOf(w.ja);
    picked = x;
    if (x === w) { score++; if (i >= 0 && save.set === 'weak') weak.splice(i, 1); }
    else if (i < 0) weak.push(w.ja);
    store(); draw();
  }

  function change(key, value) { window.App.stopAudio(); save[key] = value; store(); begin(); }
  document.querySelectorAll('[data-learn]').forEach(function (b) { b.onclick = function () { change('learn', b.dataset.learn); }; });
  document.querySelectorAll('[data-mode]').forEach(function (b) { b.onclick = function () { change('mode', b.dataset.mode); }; });
  $('study-set').onchange = function () { change('set', this.value); };
  begin();
})();
