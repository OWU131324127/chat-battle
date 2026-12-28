import { stories } from './stories.js';

const app = document.querySelector('#app');
const patternLabels = {
  default: 'そのまま',
  refusal: '拒否',
  reversal: '反転',
  excess: '過剰',
  gag: 'ネタ語',
  instant: '即エンド',
};
const gagWords = /ダジャレ|おなら|うんち|プリン|踊|歌|ラップ|ミュージカル|パーティ|ズコー|ねこ|猫|宇宙|たこ焼き|笑わせ|合唱|ギャグ/;
const excessWords = /すぎ|過ぎ|まくる|全部|全員|超|ぶち|めちゃ|ドカ|何度も|ありったけ|無限/;
const refusalWords = /ない$|ぬ$|ず$|ません$|しない$|やめる$|やめない$/;
const reversalWords = /返す|もどす|戻す|仲間に|なかよく|つづける|続ける|踊り|誘う|教える|つむ|話す|助けてもらう|ゆずる|乗せる|戻る|別の|家族/;

let activeStoryId = null;
let currentSceneId = null;
let sceneNumber = 1;
let history = [];
let pendingResult = null;
let earlyEnding = null;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function activeStory() {
  return stories.find((story) => story.id === activeStoryId) || null;
}

function activeScene() {
  return activeStory()?.scenes.find((scene) => scene.id === currentSceneId) || null;
}

function render() {
  if (earlyEnding) return renderEnding();
  if (!activeStoryId) return renderHome();
  if (pendingResult) return renderSceneResult();
  return renderScene();
}

function renderHeader(backLabel = '書庫へ戻る') {
  return '<header class="topbar"><button class="brand" type="button" data-home><span class="brand-mark" aria-hidden="true">栞</span><span>ことばの旅</span></button>' +
    (activeStoryId ? '<button class="text-button" type="button" data-home>' + escapeHtml(backLabel) + '<span aria-hidden="true"> ↗</span></button>' : '<span class="topbar-note">一語リライト・ストーリー</span>') +
    '</header>';
}

function renderHome() {
  const cards = stories.map((story, index) => '<button class="story-card story-' + escapeHtml(story.id) + '" type="button" data-story="' + escapeHtml(story.id) + '">' +
    '<span class="story-card-art"><span class="story-number">0' + (index + 1) + '</span><span class="story-emblem" aria-hidden="true">' + escapeHtml(story.emblem) + '</span><span class="card-sparkle" aria-hidden="true">✦</span></span>' +
    '<span class="story-card-body"><span class="story-category">' + escapeHtml(story.category) + '</span><strong>' + escapeHtml(story.title) + '</strong><span class="story-subtitle">' + escapeHtml(story.subtitle) + '</span><span class="story-description">' + escapeHtml(story.description) + '</span><span class="story-card-bottom"><span>WORD ROUTE</span><span class="card-arrow" aria-hidden="true">→</span></span></span></button>').join('');

  app.innerHTML = '<div class="site-shell">' + renderHeader() +
    '<main class="home-main"><section class="hero"><div class="hero-copy"><p class="eyebrow"><span></span> ONE WORD, MANY TALES <span></span></p><h1>ひとこと変えて、<br><em>物語をひっくり返そう。</em></h1><p class="hero-description">場面ごとに示される「書き換える語」を、少しだけ変えてみよう。<br>その一語が、次の場面や結末を決めます。</p></div><div class="hero-decoration" aria-hidden="true"><span class="moon"></span><span class="hill hill-back"></span><span class="hill hill-front"></span><span class="hero-book">✦</span></div></section>' +
    '<section class="library-section"><div class="section-heading"><div><p class="section-kicker">THE STORY BOOKS</p><h2>どの物語を書き換える？</h2></div><span class="book-count">' + String(stories.length).padStart(2, '0') + '冊の物語</span></div><div class="story-grid">' + cards + '</div></section>' +
    '<aside class="how-to"><span class="how-to-icon" aria-hidden="true">✎</span><p><strong>あそびかた</strong><span>提示された一語を入力欄で書き換えます。「拒否」「反転」「過剰」「ネタ語」の例を選ぶだけでも、分岐や途中エンドを見られます。ゲーム進行にAIやAPI通信は不要です。</span></p><span class="how-to-step">語を選ぶ <b>→</b> 変える <b>→</b> 分岐する</span></aside></main>' +
    '<footer class="site-footer"><span>一文字の違いが、もうひとつの結末。</span><span>OFFLINE READY</span></footer></div>';

  app.querySelectorAll('[data-story]').forEach((button) => {
    button.addEventListener('click', () => startStory(button.dataset.story));
  });
}

function startStory(storyId) {
  const story = stories.find((item) => item.id === storyId);
  if (!story) return;
  activeStoryId = storyId;
  currentSceneId = story.scenes[0].id;
  sceneNumber = 1;
  history = [];
  pendingResult = null;
  earlyEnding = null;
  render();
}

function bindHomeButtons() {
  app.querySelectorAll('[data-home]').forEach((button) => button.addEventListener('click', () => {
    activeStoryId = null;
    currentSceneId = null;
    pendingResult = null;
    earlyEnding = null;
    render();
  }));
}

function sentenceHtml(scene, word = scene.target) {
  const [before, after = ''] = scene.sentence.split('{word}');
  return escapeHtml(before) + '<strong class="target-word">' + escapeHtml(word) + '</strong>' + escapeHtml(after);
}

function renderScene() {
  const story = activeStory();
  const scene = activeScene();
  if (!story || !scene) {
    activeStoryId = null;
    return renderHome();
  }

  const examples = scene.examples.map((example) => '<button class="rewrite-example" type="button" data-example="' + escapeHtml(example.word) + '"><span class="pattern-chip pattern-' + escapeHtml(example.pattern) + '">' + escapeHtml(example.label || patternLabels[example.pattern] || '書き換え') + '</span><b>' + escapeHtml(example.word) + '</b></button>').join('');
  app.innerHTML = '<div class="site-shell story-shell">' + renderHeader() + '<main class="story-main">' +
    '<div class="story-toolbar"><span class="story-label"><span aria-hidden="true">' + escapeHtml(story.emblem) + '</span> ' + escapeHtml(story.title) + '</span><span class="scene-count">旅の場面 ' + String(sceneNumber).padStart(2, '0') + '</span></div>' +
    '<section class="scene-card"><div class="scene-art scene-art-' + escapeHtml(story.id) + '"><span class="scene-location">' + escapeHtml(scene.place) + '</span><span class="scene-emblem" aria-hidden="true">' + escapeHtml(story.emblem) + '</span><span class="scene-art-glow" aria-hidden="true"></span></div><div class="scene-content">' +
    '<p class="scene-index">WORD ROUTE · ' + String(sceneNumber).padStart(2, '0') + '</p><h1>' + escapeHtml(scene.title) + '</h1><p class="scene-opening">' + escapeHtml(scene.opening) + '</p>' +
    '<div class="original-sentence"><span>元の一文</span><p>' + sentenceHtml(scene) + '</p></div>' +
    '<form class="rewrite-form" id="rewrite-form"><label class="rewrite-instruction" for="rewrite-word">書き換える語 <strong>' + escapeHtml(scene.target) + '</strong> を少し変えてください</label>' +
    '<div class="word-editor"><span class="word-editor-before">' + escapeHtml(scene.target) + '</span><span class="word-editor-arrow" aria-hidden="true">→</span><input id="rewrite-word" name="rewrite-word" type="text" value="' + escapeHtml(scene.target) + '" maxlength="32" autocomplete="off" aria-label="書き換え後の語"></div>' +
    '<div class="rewrite-examples-label">書き換え例を選ぶ</div><div class="rewrite-examples">' + examples + '</div>' +
    '<p class="rewrite-hint">一文字足す・語尾を変える・短く書き換えると、意味と展開が変わります。<br>「即エンド」または「やめる」と入力すると、その場で物語を閉じられます。</p>' +
    '<div class="rewrite-controls"><span>32文字まで</span><button class="primary-button" type="submit">この語で分岐する<span aria-hidden="true">→</span></button></div></form>' +
    '</div></section></main><footer class="site-footer"><span>' + escapeHtml(story.title) + '</span><span>' + escapeHtml(patternLabels.default) + 'から書き換え</span></footer></div>';

  bindHomeButtons();
  app.querySelectorAll('[data-example]').forEach((button) => button.addEventListener('click', () => {
    const input = app.querySelector('#rewrite-word');
    input.value = button.dataset.example;
    input.focus();
  }));

  app.querySelector('#rewrite-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = app.querySelector('#rewrite-word');
    const word = normalizeWord(input.value, scene.target);
    const pattern = classifyPattern(word, scene);
    const outcome = scene.outcomes[pattern] || scene.outcomes.default;
    const result = {
      scene,
      word,
      pattern,
      outcome,
      sentence: scene.sentence.replace('{word}', word),
    };
    history.push({
      title: scene.title,
      sentence: result.sentence,
      word,
      pattern,
      response: outcome.response,
    });

    if (outcome.ending) {
      earlyEnding = outcome.ending;
      pendingResult = result;
    } else {
      pendingResult = result;
    }
    render();
  });
}

function normalizeWord(rawValue, target) {
  const value = String(rawValue || '').normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .trim();
  if (!value) return target;
  return Array.from(value).slice(0, 32).join('');
}

function classifyPattern(word, scene) {
  const exact = scene.examples.find((example) => example.word === word);
  if (exact) return exact.pattern;
  if (word === scene.target) return 'default';
  if (/即エンド|やめる|旅を終え|物語を閉じ/.test(word)) return 'instant';
  if (refusalWords.test(word)) return 'refusal';
  if (gagWords.test(word)) return 'gag';
  if (excessWords.test(word)) return 'excess';
  if (reversalWords.test(word)) return 'reversal';
  return 'reversal';
}

function renderSceneResult() {
  const story = activeStory();
  const { scene, word, pattern, outcome } = pendingResult;
  const next = story.scenes.find((item) => item.id === outcome.nextScene);
  const actionText = outcome.ending ? '旅を最初からやり直す' : '次の場面へ';
  app.innerHTML = '<div class="site-shell story-shell">' + renderHeader() + '<main class="story-main result-main">' +
    '<div class="story-toolbar"><span class="story-label"><span aria-hidden="true">' + escapeHtml(story.emblem) + '</span> ' + escapeHtml(story.title) + '</span><span class="scene-count">' + escapeHtml(patternLabels[pattern] || '書き換え') + 'ルート</span></div>' +
    '<section class="scene-card result-card"><div class="scene-art scene-art-' + escapeHtml(story.id) + '"><span class="scene-location">' + escapeHtml(scene.place) + '</span><span class="scene-emblem" aria-hidden="true">' + escapeHtml(story.emblem) + '</span><span class="scene-art-glow" aria-hidden="true"></span></div><div class="scene-content">' +
    '<p class="scene-index">REWRITE RESULT</p><h1>' + escapeHtml(scene.title) + '</h1><div class="rewritten-result"><span class="result-label">書き換え後の一文</span><p>' + sentenceHtml(scene, word) + '</p></div>' +
    '<div class="scene-reaction"><span>この語で物語が変わった</span><p>' + escapeHtml(outcome.response) + '</p></div>' +
    '<div class="route-callout"><span class="pattern-chip pattern-' + escapeHtml(pattern) + '">' + escapeHtml(patternLabels[pattern] || '書き換え') + '</span><span>' + (outcome.ending ? '途中エンドへ' : '次の場面「' + escapeHtml(next?.title || '物語のつづき') + '」へ') + '</span></div>' +
    '<div class="result-controls"><button class="primary-button" type="button" data-continue>' + actionText + '<span aria-hidden="true">→</span></button><button class="quiet-link" type="button" data-retry>この語を変えてもう一度</button></div>' +
    '</div></section></main><footer class="site-footer"><span>' + escapeHtml(story.title) + '</span><span>' + String(history.length).padStart(2, '0') + ' WORDS REWRITTEN</span></footer></div>';

  bindHomeButtons();
  app.querySelector('[data-retry]').addEventListener('click', () => {
    if (history.length) history.pop();
    pendingResult = null;
    earlyEnding = null;
    render();
  });
  app.querySelector('[data-continue]').addEventListener('click', () => {
    if (outcome.ending) {
      startStory(story.id);
      return;
    }
    currentSceneId = outcome.nextScene;
    sceneNumber += 1;
    pendingResult = null;
    render();
  });
}

function renderEnding() {
  const story = activeStory();
  const ending = earlyEnding;
  const summaries = history.map((entry, index) => '<article class="summary-entry"><div class="summary-number">' + String(index + 1).padStart(2, '0') + '</div><div class="summary-body"><p class="summary-location">' + escapeHtml(patternLabels[entry.pattern] || '書き換え') + '</p><h3>' + escapeHtml(entry.title) + '</h3><p class="summary-passage">' + escapeHtml(entry.sentence) + '</p><p class="summary-reaction">' + escapeHtml(entry.response) + '</p></div></article>').join('');
  app.innerHTML = '<div class="site-shell story-shell ending-shell">' + renderHeader('書庫へ戻る') + '<main class="early-ending-main"><div class="ending-emblem" aria-hidden="true">' + escapeHtml(ending.icon) + '</div><p class="eyebrow"><span></span> ' + escapeHtml(story.title) + ' · THE END <span></span></p><p class="ending-type">' + escapeHtml(ending.type) + '</p><h1>' + escapeHtml(ending.title) + '</h1><p class="ending-description">' + escapeHtml(ending.description) + '</p>' +
    (history.length ? '<section class="ending-rewrite"><span>最後の書き換え · ' + escapeHtml(patternLabels[history[history.length - 1].pattern] || '書き換え') + '</span><p>' + escapeHtml(history[history.length - 1].sentence) + '</p><p>' + escapeHtml(history[history.length - 1].response) + '</p></section>' : '') +
    '<div class="ending-actions"><button class="primary-button" type="button" data-restart>最初からやり直す<span aria-hidden="true">↻</span></button><button class="secondary-ending-button" type="button" data-home>物語を選びなおす</button></div>' +
    (history.length > 1 ? '<details class="ending-history"><summary>ここまでの書き換え (' + history.length + ')</summary><div class="summary-list">' + summaries + '</div></details>' : '') +
    '</main><footer class="site-footer"><span>' + escapeHtml(story.title) + '</span><span>' + escapeHtml(ending.type) + '</span></footer></div>';
  bindHomeButtons();
  app.querySelector('[data-restart]').addEventListener('click', () => startStory(story.id));
}

render();
