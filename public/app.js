import { stories } from './stories.js';

const app = document.querySelector('#app');
let activeStoryId = null;
let sceneIndex = 0;
let storyAnswers = {};
let hasRewritten = false;
let stats = initialStats();
let partyMembers = [];
let rewriteHistory = [];
let lastStatChanges = {};
let lastInputNotice = '';

const MAX_ANSWER_LENGTH = 40;
const unsafeInputPattern = /[<>]|&(?:lt|gt|#0*60|#x0*3c);|javascript\s*:|data\s*:\s*text\/html|on[a-z]+\s*=/i;
const inappropriateInputPattern = /死ね|殺す|殺せ|ぶっ殺|くたばれ|消えろ|ばか|バカ|あほ|アホ|くそ|クソ|強姦|レイプ|セックス|性器|ちんこ|まんこ|\b(?:fuck|shit|bitch|asshole|cunt)\b/i;

const statLabels = {
  hp: 'HP', companions: '仲間', surprise: '奇襲力', courage: '勇気',
  wisdom: '知恵', chaos: 'カオス度', affection: '好感度',
};

function initialStats() {
  return { hp: 80, companions: 0, surprise: 0, courage: 0, wisdom: 0, chaos: 0, affection: 0 };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function activeStory() {
  return stories.find((story) => story.id === activeStoryId) || null;
}

function fillTemplate(template, values) {
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (_match, key) => String(values[key] ?? '…'));
}

function renderTemplate(template, values) {
  return escapeHtml(fillTemplate(template, values));
}

function safeFallback(field) {
  const samples = Array.isArray(field.samples) ? field.samples : [];
  const options = [...samples, field.placeholder, 'ふしぎな言葉'];
  const fallback = options.find((option) => typeof option === 'string'
    && option.trim()
    && !unsafeInputPattern.test(option)
    && !inappropriateInputPattern.test(option));
  return Array.from(fallback || 'ふしぎな言葉').slice(0, MAX_ANSWER_LENGTH).join('');
}

function normalizeAnswer(rawValue, field) {
  let raw;
  try {
    raw = String(rawValue ?? '').slice(0, 8000);
  } catch (_error) {
    return { value: safeFallback(field), reason: 'invalid' };
  }

  const value = raw.normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  if (!value) return { value: safeFallback(field), reason: 'empty' };
  if (unsafeInputPattern.test(value) || inappropriateInputPattern.test(value)) {
    return { value: safeFallback(field), reason: 'unsafe' };
  }

  const characters = Array.from(value);
  if (characters.length > MAX_ANSWER_LENGTH) {
    return { value: characters.slice(0, MAX_ANSWER_LENGTH).join(''), reason: 'long' };
  }
  return { value, reason: '' };
}

function hasAny(text, pattern) {
  return pattern.test(text);
}

function changeStats(values, fields) {
  const text = Object.values(values).join(' ');
  const next = { ...stats };
  const changes = { hp: 0, companions: 0, surprise: 0, courage: 0, wisdom: 0, chaos: 0, affection: 0 };
  const caring = hasAny(text, /助け|やさ|ありがとう|大切|大事|抱|拾|運ん|返し|ぬって|送って|守|安心|仲直り|分け|笑顔|心配/);
  const reckless = hasAny(text, /爆発|突撃|無茶|危険|毒|刃|攻撃|火をつけ|戦いを挑|落とし穴|崖/);
  const romanticWords = hasAny(text, /好き|大好き|愛して|恋人|恋|結婚|ずっと一緒|一緒にいたい|そばにいたい/);
  const isolated = hasAny(text, /ひとりきり|ひとり|一人きり|誰もいない|だれもいない|独り/);

  if (caring) changes.hp += 4;
  if (reckless) changes.hp -= 7;
  if (hasAny(text, /勇気|勇敢|元気|力持ち|力を合わせ|挑戦|立ち向|助け|守|最後まで|飛び込|恐れず|決意/)) changes.courage += 1;
  if (hasAny(text, /作戦|考え|計画|話し合|相談|交渉|目印|道順|合図|知恵|工夫|約束|仲直り|交換/)
    || fields.some((field) => ['battlePlan', 'nextStep'].includes(field.id))) changes.wisdom += 1;
  if (hasAny(text, /カオス|爆発|宇宙|逆さ|しゃべる|空飛ぶ|めちゃくちゃ|とんでも|謎の|巨大|魔法|呪文|早口言葉|奇妙|変身|くるくる/)) changes.chaos += 1;
  if (hasAny(text, /奇襲|こっそり|隠れ|忍び|不意|罠|びっくり|後ろから|秘密/)) changes.surprise += 1;
  if (caring || hasAny(text, /友だち|友達|一緒|いっしょ|好き|愛|恋|ありがとう/)) changes.affection += 1;
  if (romanticWords) changes.affection += 2;
  if (hasAny(text, /ばか|きらい|無視|怒鳴|置き去り|だます|裏切/)) changes.affection -= 1;
  if (hasAny(text, /正面から|堂々と|正々堂々/)) changes.surprise -= 1;
  if (hasAny(text, /王道|慎重に|落ち着いて|順序よく/)) changes.chaos -= 1;

  const companionFieldIds = ['newAlly', 'rescuedFriend', 'forestFriend', 'waitingPerson', 'dancePartner'];
  const newMembers = fields
    .filter((field) => companionFieldIds.includes(field.id))
    .map((field) => values[field.id]?.trim())
    .filter((name) => name && !/ひとり|誰もいない|だれもいない|独り/.test(name));
  for (const name of newMembers) {
    if (!partyMembers.includes(name) && partyMembers.length < 8) partyMembers.push(name);
  }
  if (isolated && newMembers.length === 0 && partyMembers.length > 0) partyMembers.pop();
  if (newMembers.length === 0 && !isolated && hasAny(text, /仲間|友だち|友達|一緒|いっしょ|協力|助け合/)
    && !partyMembers.includes('心を合わせた仲間')) partyMembers.push('心を合わせた仲間');
  next.companions = partyMembers.length;

  for (const key of ['hp', 'surprise', 'courage', 'wisdom', 'chaos', 'affection']) {
    const max = key === 'hp' ? 100 : 10;
    next[key] = Math.max(0, Math.min(max, next[key] + changes[key]));
    changes[key] = next[key] - stats[key];
  }
  changes.companions = next.companions - stats.companions;
  stats = next;
  return Object.fromEntries(Object.entries(changes).filter(([, amount]) => amount !== 0));
}

function renderStatusPanel() {
  const attributes = [
    ['companions', stats.companions + '人'], ['surprise', stats.surprise + ' / 10'],
    ['courage', stats.courage + ' / 10'], ['wisdom', stats.wisdom + ' / 10'],
    ['chaos', stats.chaos + ' / 10'], ['affection', stats.affection + ' / 10'],
  ];
  return '<aside class="status-panel" aria-label="冒険ステータス"><div class="hp-status"><div class="hp-status-heading"><span>HP</span><strong>' + stats.hp + '<small> / 100</small></strong></div><div class="hp-track" role="progressbar" aria-label="HP" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + stats.hp + '"><span style="width:' + stats.hp + '%"></span></div></div><div class="status-grid">' +
    attributes.map(([key, value]) => '<div class="status-chip status-' + key + '"><span>' + escapeHtml(statLabels[key]) + '</span><strong>' + escapeHtml(value) + '</strong>' + (key === 'affection' ? '<i style="width:' + (stats.affection * 10) + '%"></i>' : '') + '</div>').join('') +
    '</div><p class="party-roster"><span>同行：</span>' + (partyMembers.length ? partyMembers.map((name) => '<b>' + escapeHtml(name) + '</b>').join('') : '<small>まだいません</small>') + '</p></aside>';
}

function renderStatChanges(changes) {
  const entries = Object.entries(changes);
  if (!entries.length) return '<div class="stat-change-note">今回はステータスに変化なし</div>';
  return '<div class="stat-change-note"><span>今回の変化</span>' + entries.map(([key, amount]) => '<b class="change-' + (amount > 0 ? 'up' : 'down') + '">' + escapeHtml(statLabels[key]) + ' ' + (amount > 0 ? '+' : '') + amount + '</b>').join('') + '</div>';
}

function determineEnding(story) {
  const answerText = Object.values(storyAnswers).join(' ');
  const target = storyAnswers[story.romanceTargetField] || '';
  const romanceIntent = hasAny(answerText, /好き|大好き|愛して|恋人|恋|結婚|ずっと一緒|一緒にいたい|そばにいたい/);
  const romanticTarget = hasAny(target, /恋人|好きな人|愛する人|運命の人|王子|王女|乙姫|人魚|幼なじみ|姫/);

  if (stats.affection >= 6 && romanceIntent && romanticTarget) {
    return { type: '恋愛エンド', title: '運命を結んだふたり', description: '好感度が高まり、特別な相手への想いが物語を結びました。', icon: '♡' };
  }
  if (stats.chaos >= 4) {
    return { type: 'カオスエンド', title: '予想外が伝説になった', description: '型破りな言葉が連なり、おとぎ話は前代未聞の結末へ。', icon: '☄' };
  }
  if (stats.wisdom >= 2 && hasAny(answerText, /仲直り|話し合|交渉|相談|和解|約束|交換|協力/)) {
    return { type: '交渉エンド', title: 'みんなで結んだ約束', description: '知恵と言葉で相手と向き合い、争いのない結末を選びました。', icon: '✦' };
  }
  return { type: '王道エンド', title: '物語を導く勇者', description: '仲間と勇気を胸に、まっすぐ物語を結びました。', icon: '⚔' };
}

function render() {
  const story = activeStory();
  if (!story) return renderHome();
  if (sceneIndex >= story.scenes.length) return renderComplete(story);
  return renderScene(story);
}

function renderHeader(backLabel = '書庫へ戻る') {
  return '<header class="topbar"><button class="brand" type="button" data-home><span class="brand-mark" aria-hidden="true">栞</span><span>ことばの旅</span></button>' +
    (activeStoryId ? '<button class="text-button" type="button" data-home>' + escapeHtml(backLabel) + '<span aria-hidden="true"> ↗</span></button>' : '<span class="topbar-note">おとぎ話リライトRPG</span>') +
    '</header>';
}

function renderHome() {
  activeStoryId = null;
  const cards = stories.map((story, index) => '<button class="story-card story-' + escapeHtml(story.id) + '" type="button" data-story="' + escapeHtml(story.id) + '">' +
    '<span class="story-card-art"><span class="story-number">0' + (index + 1) + '</span><span class="story-emblem" aria-hidden="true">' + escapeHtml(story.emblem) + '</span><span class="card-sparkle" aria-hidden="true">✦</span></span>' +
    '<span class="story-card-body"><span class="story-category">' + escapeHtml(story.category) + '</span><strong>' + escapeHtml(story.title) + '</strong><span class="story-subtitle">' + escapeHtml(story.subtitle) + '</span><span class="story-description">' + escapeHtml(story.description) + '</span><span class="story-card-bottom"><span>' + story.scenes.length + ' SCENES</span><span class="card-arrow" aria-hidden="true">→</span></span></span></button>').join('');

  app.innerHTML = '<div class="site-shell">' + renderHeader() +
    '<main class="home-main"><section class="hero"><div class="hero-copy"><p class="eyebrow"><span></span> YOUR WORDS, YOUR TALE <span></span></p><h1>物語のつづきを、<br><em>あなたの言葉で。</em></h1><p class="hero-description">おなじみのおとぎ話をひらいて、場面の言葉を書き換えよう。<br>入力した言葉から、物語の景色が変わります。</p></div><div class="hero-decoration" aria-hidden="true"><span class="moon"></span><span class="hill hill-back"></span><span class="hill hill-front"></span><span class="hero-book">✦</span></div></section>' +
    '<section class="library-section"><div class="section-heading"><div><p class="section-kicker">THE STORY BOOKS</p><h2>どの物語を旅する？</h2></div><span class="book-count">' + String(stories.length).padStart(2, '0') + '冊の物語</span></div><div class="story-grid">' + cards + '</div></section>' +
    '<aside class="how-to"><span class="how-to-icon" aria-hidden="true">✎</span><p><strong>あそびかた</strong><span>（ ）に言葉を入れて進みます。書いた言葉は次の場面にも登場し、ステータスやエンディングも変化。好感度と相手の条件を満たすと恋愛エンドへ。迷ったら三択サンプルか「おまかせ」を使えます。</span></p><span class="how-to-step">えらぶ <b>→</b> 書き換える <b>→</b> 読み進める</span></aside></main>' +
    '<footer class="site-footer"><span>ページをめくれば、まだ知らない物語。</span><span>TALES REWRITTEN BY YOU</span></footer></div>';

  app.querySelectorAll('[data-story]').forEach((button) => {
    button.addEventListener('click', () => startStory(button.dataset.story));
  });
}

function startStory(storyId) {
  if (!stories.some((story) => story.id === storyId)) return;
  activeStoryId = storyId;
  sceneIndex = 0;
  storyAnswers = {};
  hasRewritten = false;
  stats = initialStats();
  partyMembers = [];
  rewriteHistory = [];
  lastStatChanges = {};
  lastInputNotice = '';
  render();
}

function renderPassage(scene, values) {
  const fields = new Map(scene.fields.map((field) => [field.id, field]));
  return scene.passage.split(/(\{[A-Za-z0-9_]+\})/g).map((part) => {
    const match = part.match(/^\{([A-Za-z0-9_]+)\}$/);
    if (!match) return escapeHtml(part);
    const field = fields.get(match[1]);
    if (!field) return values[match[1]] === undefined ? escapeHtml(part) : escapeHtml(values[match[1]]);
    return '<input class="blank-input" type="text" name="' + escapeHtml(field.id) + '" data-answer-field="' + escapeHtml(field.id) + '" maxlength="2000" placeholder="（　　）" aria-label="' + escapeHtml(field.label) + '">';
  }).join('');
}

function renderFieldHelpers(fields) {
  return fields.map((field) => '<div class="answer-helper"><div class="answer-helper-heading"><span class="answer-field-label">' + escapeHtml(field.label) + '<small>例：' + escapeHtml(field.placeholder) + '</small></span><button class="sample-toggle" type="button" data-sample-toggle="' + escapeHtml(field.id) + '" aria-expanded="false" aria-controls="samples-' + escapeHtml(field.id) + '">おまかせ／三択サンプル <span aria-hidden="true">▾</span></button></div>' +
    '<div class="sample-panel" id="samples-' + escapeHtml(field.id) + '" data-sample-panel="' + escapeHtml(field.id) + '" hidden><button class="auto-sample" type="button" data-pick-random="' + escapeHtml(field.id) + '">✦ おまかせ</button><div class="sample-options">' + field.samples.map((sample, index) => '<button type="button" data-pick-sample="' + escapeHtml(field.id) + '" data-sample-value="' + escapeHtml(sample) + '"><span>0' + (index + 1) + '</span>' + escapeHtml(sample) + '</button>').join('') + '</div></div></div>').join('');
}

function renderScene(story) {
  const scene = story.scenes[sceneIndex];
  const progress = story.scenes.map((_item, index) => '<span class="progress-dot ' + (index < sceneIndex ? 'done' : index === sceneIndex ? 'current' : '') + '" aria-label="場面 ' + (index + 1) + '"></span>').join('');
  const sceneContent = hasRewritten
    ? '<div class="rewritten-result"><span class="result-label">あなたのことば</span><p>' + renderTemplate(scene.passage, storyAnswers) + '</p><span class="result-sparkle" aria-hidden="true">✦</span></div>' +
      '<div class="scene-reaction"><span>物語のつづき</span><p>' + renderTemplate(scene.reaction, storyAnswers) + '</p></div>' +
      renderStatChanges(lastStatChanges) +
      (lastInputNotice ? '<p class="input-fallback-notice" role="status">' + escapeHtml(lastInputNotice) + '</p>' : '') +
      '<button class="primary-button" type="button" data-next>' + (sceneIndex + 1 === story.scenes.length ? '物語の結末へ' : '次の場面へ') + '<span aria-hidden="true">→</span></button>'
    : '<form class="rewrite-form" id="rewrite-form"><p class="rewrite-instruction">（ ）に入る言葉を考えてみよう。好きな言葉を入力できます。</p><div class="sentence-editor">' + renderPassage(scene, storyAnswers) + '</div><div class="answer-helpers">' + renderFieldHelpers(scene.fields) + '</div><div class="rewrite-controls"><span>各欄40文字まで</span><button class="primary-button" type="submit">この言葉で物語をつづる<span aria-hidden="true">→</span></button></div></form>';

  app.innerHTML = '<div class="site-shell story-shell">' + renderHeader() + '<main class="story-main">' +
    '<div class="story-toolbar"><span class="story-label"><span aria-hidden="true">' + escapeHtml(story.emblem) + '</span> ' + escapeHtml(story.title) + '</span><span class="scene-count">SCENE ' + String(sceneIndex + 1).padStart(2, '0') + ' / ' + String(story.scenes.length).padStart(2, '0') + '</span></div>' +
    '<div class="progress-track" aria-label="物語の進行">' + progress + '</div>' + renderStatusPanel() +
    '<section class="scene-card"><div class="scene-art scene-art-' + escapeHtml(story.id) + '"><span class="scene-location">' + escapeHtml(scene.place) + '</span><span class="scene-emblem" aria-hidden="true">' + escapeHtml(story.emblem) + '</span><span class="scene-art-glow" aria-hidden="true"></span></div><div class="scene-content"><p class="scene-index">PAGE ' + String(sceneIndex + 1).padStart(2, '0') + '</p><h1>' + escapeHtml(scene.title) + '</h1><p class="scene-opening">' + renderTemplate(scene.opening, storyAnswers) + '</p>' + sceneContent + '</div></section>' +
    '<div class="story-bottom"><span>✦ <span>この物語はあなたの言葉で変わっていきます。</span></span><button class="quiet-link" type="button" data-home>物語をえらび直す</button></div></main><footer class="site-footer"><span> ' + escapeHtml(story.title) + '</span><span>SCENE ' + String(sceneIndex + 1).padStart(2, '0') + '</span></footer></div>';

  app.querySelectorAll('[data-home]').forEach((button) => button.addEventListener('click', renderHome));
  bindSampleControls(scene.fields);
  const form = app.querySelector('#rewrite-form');
  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const values = {};
      const notices = new Set();
      const inputs = [...form.querySelectorAll('[data-answer-field]')];
      scene.fields.forEach((field) => {
        const input = inputs.find((item) => item.dataset.answerField === field.id);
        const normalized = normalizeAnswer(input?.value, field);
        values[field.id] = normalized.value;
        if (normalized.reason) notices.add(normalized.reason);
      });
      const nextAnswers = { ...storyAnswers, ...values };
      lastStatChanges = changeStats(values, scene.fields);
      const noticeText = {
        empty: '空欄はサンプルの言葉で補いました。',
        long: '長文は40文字以内に整えました。',
        unsafe: '不適切またはHTML等の危険な文字列は、安全なサンプルに置き換えました。',
        invalid: '読み取れない入力はサンプルに置き換えました。',
      };
      lastInputNotice = [...notices].map((reason) => noticeText[reason]).join(' ');
      rewriteHistory.push({
        title: scene.title,
        passage: fillTemplate(scene.passage, nextAnswers),
        reaction: fillTemplate(scene.reaction, nextAnswers),
        answers: scene.fields.map((field) => ({ label: field.label, value: values[field.id] })),
        changes: { ...lastStatChanges },
      });
      storyAnswers = nextAnswers;
      hasRewritten = true;
      render();
    });
  }
  const nextButton = app.querySelector('[data-next]');
  if (nextButton) {
    nextButton.addEventListener('click', () => {
      sceneIndex += 1;
      hasRewritten = false;
      lastStatChanges = {};
      lastInputNotice = '';
      render();
    });
  }
}

function bindSampleControls(fields) {
  app.querySelectorAll('[data-sample-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const fieldId = button.dataset.sampleToggle;
      const panel = app.querySelector('[data-sample-panel="' + fieldId + '"]');
      const shouldOpen = panel.hidden;
      app.querySelectorAll('[data-sample-panel]').forEach((otherPanel) => { otherPanel.hidden = true; });
      app.querySelectorAll('[data-sample-toggle]').forEach((otherButton) => otherButton.setAttribute('aria-expanded', 'false'));
      panel.hidden = !shouldOpen;
      button.setAttribute('aria-expanded', String(shouldOpen));
    });
  });

  app.querySelectorAll('[data-pick-sample], [data-pick-random]').forEach((button) => {
    button.addEventListener('click', () => {
      const fieldId = button.dataset.pickSample || button.dataset.pickRandom;
      const field = fields.find((item) => item.id === fieldId);
      const value = button.dataset.pickSample
        ? button.dataset.sampleValue
        : field.samples[Math.floor(Math.random() * field.samples.length)];
      const input = [...app.querySelectorAll('[data-answer-field]')].find((item) => item.dataset.answerField === fieldId);
      input.value = value;
      input.focus();
      app.querySelector('[data-sample-panel="' + fieldId + '"]').hidden = true;
      app.querySelector('[data-sample-toggle="' + fieldId + '"]').setAttribute('aria-expanded', 'false');
    });
  });
}

function renderComplete(story) {
  const ending = determineEnding(story);
  const summaries = rewriteHistory.map((entry, index) => '<article class="summary-entry"><div class="summary-number">' + String(index + 1).padStart(2, '0') + '</div><div class="summary-body"><p class="summary-location">SCENE ' + String(index + 1).padStart(2, '0') + '</p><h3>' + escapeHtml(entry.title) + '</h3><p class="summary-passage">' + escapeHtml(entry.passage) + '</p><p class="summary-reaction">' + escapeHtml(entry.reaction) + '</p><div class="summary-answers">' + entry.answers.map((answer) => '<span><small>' + escapeHtml(answer.label) + '</small><b>' + escapeHtml(answer.value) + '</b></span>').join('') + '</div>' + renderStatChanges(entry.changes) + '</div></article>').join('');
  app.innerHTML = '<div class="site-shell story-shell">' + renderHeader('書庫へ戻る') + '<main class="ending-main"><section class="ending-hero"><div class="ending-emblem" aria-hidden="true">' + escapeHtml(ending.icon) + '</div><p class="eyebrow"><span></span> ' + escapeHtml(story.title) + ' · THE END <span></span></p><p class="ending-type">' + escapeHtml(ending.type) + '</p><h1>' + escapeHtml(ending.title) + '</h1><p class="ending-description">' + escapeHtml(ending.description) + '</p>' + renderStatusPanel() + '</section><section class="summary-section"><div class="summary-heading"><div><p class="section-kicker">YOUR REWRITTEN TALE</p><h2>今回の書き換えあらすじ</h2></div><span>' + rewriteHistory.length + ' SCENES</span></div><div class="summary-list">' + summaries + '</div></section><button class="primary-button ending-home" type="button" data-home>ほかの物語をえらぶ<span aria-hidden="true">→</span></button></main><footer class="site-footer"><span>ページをめくれば、まだ知らない物語。</span><span>' + escapeHtml(ending.type) + '</span></footer></div>';
  app.querySelectorAll('[data-home]').forEach((button) => button.addEventListener('click', renderHome));
}

renderHome();
