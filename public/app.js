import { stories } from './stories.js';

const app = document.querySelector('#app');
let activeStoryId = null;
let sceneIndex = 0;
let storyAnswers = {};
let hasRewritten = false;
let rewriteHistory = [];
let lastInputNotice = '';
let earlyEnding = null;
let aiGenerationNotice = '';
let storyDiverged = false;

const MAX_ANSWER_LENGTH = 40;
const unsafeInputPattern = /[<>]|&(?:lt|gt|#0*60|#x0*3c);|javascript\s*:|data\s*:\s*text\/html|on[a-z]+\s*=/i;
const inappropriateInputPattern = /死ね|殺す|殺せ|ぶっ殺|くたばれ|消えろ|ばか|バカ|あほ|アホ|くそ|クソ|強姦|レイプ|セックス|性器|ちんこ|まんこ|\b(?:fuck|shit|bitch|asshole|cunt)\b/i;

const intentPatterns = {
  care: /助け|やさ|ありがとう|大切|大事|抱|拾|運ん|返|ぬっ|送|守|安心|仲直り|分け|笑顔|心配|そっと|ていねい/,
  bold: /突撃|正面|堂々|立ち向|飛び込|挑戦|攻め|無茶|大胆|勢い|一気に|走って|急いで|追い払|戦い|怒鳴|拒|置き去り|倒して/,
  clever: /作戦|考え|計画|話し合|相談|交渉|目印|道順|合図|知恵|工夫|約束|謎|手がかり|調べ|地図|鍵|本(?:を|で|に|から|と|の)|眼鏡|望遠鏡|道具|交換|杖|傘|鏡|笛|鈴|ランプ|ロープ|縄|網/,
  stealth: /こっそり|隠れ|忍び|不意|罠|びっくり|後ろから|秘密|静かに|気配を消|そっと忍/,
  chaos: /カオス|ネタ|ギャグ|ふざけ|ダジャレ|大喜利|おなら|うんち|爆発|宇宙|逆さ|しゃべる|空飛ぶ|めちゃくちゃ|とんでも|謎の|巨大|早口言葉|奇妙|変身|くるくる|巨大なプリン|踊るきのこ/,
  affection: /好き|大好き|愛して|恋人|恋|結婚|ずっと一緒|一緒にいたい|そばにいたい|会いたい|ナンパ|告白|声をかけ|出会い|イケメン/,
  curious: /探|旅|冒険|見つ|のぞ|初めて|遠く|向か|行ってみ|好奇心|未知|新しい|発見/,
};

const intentText = {
  care: '相手を思いやった選択が伝わり、張りつめていた空気がやわらぎました。',
  bold: '思い切った一歩が、その場の流れを大きく動かしました。',
  clever: '工夫の効いた選択が、次につながる手がかりを残しました。',
  stealth: '気配をひそめたことで、まだ誰にも気づかれていません。',
  chaos: '思いもよらない展開に、物語はいつもと違う方向へ転がり始めました。',
  affection: 'まっすぐな想いが伝わり、相手との距離が少し縮まりました。',
  curious: '好奇心が新しい発見につながり、次の道が見えてきました。',
};

const continuationText = {
  care: '相手への気づかいが伝わり、その場の緊張がほどけました。',
  bold: '思い切った行動に、周囲も思わず息をのみます。',
  clever: 'ちょっとした工夫が功を奏し、先へ進む手がかりが見つかりました。',
  stealth: '静かな立ち回りのおかげで、誰にも見つからず先へ進めそうです。',
  chaos: '予想外の騒ぎに巻き込まれ、物語の流れが一変しました。',
  affection: '想いが届き、相手の表情にも親しみが浮かびました。',
  curious: '気になったものを確かめると、次へつながる発見がありました。',
};

function classifyIntent(values) {
  const text = Object.values(values).join(' ');
  const matches = Object.entries(intentPatterns)
    .filter(([, pattern]) => pattern.test(text))
    .map(([intent]) => intent);
  const priority = ['chaos', 'affection', 'stealth', 'bold', 'clever', 'care', 'curious'];
  return priority.find((intent) => matches.includes(intent)) || 'curious';
}

function buildStorySummary() {
  return rewriteHistory.map((entry, index) => [
    '場面' + (index + 1) + '「' + entry.title + '」',
    entry.passage,
    entry.reaction,
    entry.sceneText ? '続き: ' + entry.sceneText : '',
  ].filter(Boolean).join('\n')).join('\n').slice(-3200);
}

async function requestStoryContinuation(story, scene, values, nextAnswers, passage, opening, localBranch) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 18000);
  const nextScene = story.scenes[sceneIndex + 1];

  try {
    const response = await fetch('/api/story/continue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        storyTitle: story.title,
        storySoFar: buildStorySummary(),
        currentScene: {
          index: sceneIndex + 1,
          title: localBranch ? '物語のつづき' : scene.title,
          place: localBranch ? '新しい展開' : scene.place,
          opening,
          text: fillTemplate(passage, nextAnswers),
          isFinalScene: !nextScene,
        },
        nextScene: nextScene ? {
          title: '次の場面',
          place: '物語の先',
          opening: '直近のユーザー入力から自然につながる展開。',
        } : null,
        answers: scene.fields.map((field) => ({ label: field.label, value: values[field.id] })),
      }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      console.warn('[story-generation] API request failed', { status: response.status, error: error.error || 'unknown' });
      return { generated: null, diagnostic: formatGenerationDiagnostic(error.diagnostic) };
    }
    const data = await response.json();
    if (typeof data.sceneText !== 'string' || !data.sceneText.trim() || typeof data.isEnding !== 'boolean') {
      return { generated: null, diagnostic: '' };
    }
    if (data.isEnding && (typeof data.endingTitle !== 'string' || typeof data.endingReason !== 'string')) {
      return { generated: null, diagnostic: '' };
    }
    return {
      generated: {
        sceneText: Array.from(data.sceneText.trim()).slice(0, 110).join(''),
        isEnding: data.isEnding,
        endingTitle: typeof data.endingTitle === 'string' ? Array.from(data.endingTitle.trim()).slice(0, 48).join('') : '',
        endingReason: typeof data.endingReason === 'string' ? Array.from(data.endingReason.trim()).slice(0, 110).join('') : '',
      },
      diagnostic: '',
    };
  } catch (error) {
    console.warn('[story-generation] Request did not complete', {
      reason: error?.name === 'AbortError' ? 'browser_timeout' : 'network_error',
    });
    return { generated: null, diagnostic: '' };
  } finally {
    window.clearTimeout(timeout);
  }
}

function formatGenerationDiagnostic(diagnostic) {
  if (!diagnostic || typeof diagnostic !== 'object' || typeof diagnostic.reason !== 'string') return '';
  const reasons = {
    missing_api_key: 'OPENAI_API_KEY が未設定',
    invalid_story_input: '送信データが不正',
    upstream_http_error: 'OpenAI API のHTTPエラー',
    upstream_incomplete: 'API応答が未完了',
    empty_output: 'API応答に生成テキストがない',
    invalid_structured_output: '生成内容の形式または安全性が不正',
    timeout: 'サーバー側タイムアウト',
    invalid_upstream_json: 'API応答JSONの解析失敗',
    invalid_structured_json: '生成JSONの解析失敗',
    network_or_processing_error: 'サーバー処理エラー',
  };
  const parts = [reasons[diagnostic.reason] || diagnostic.reason];
  if (Number.isInteger(diagnostic.httpStatus)) parts.push('HTTP ' + diagnostic.httpStatus);
  if (typeof diagnostic.code === 'string' && /^[\w.-]{1,80}$/.test(diagnostic.code)) parts.push(diagnostic.code);
  if (typeof diagnostic.stage === 'string' && /^[\w.-]{1,80}$/.test(diagnostic.stage)) parts.push('stage=' + diagnostic.stage);
  if (typeof diagnostic.model === 'string' && diagnostic.model.length <= 100) parts.push('model=' + diagnostic.model);
  return '（開発診断: ' + parts.join(' / ') + '）';
}

function findIntermediateEnding(values) {
  const text = Object.values(values).join(' ');
  const deniedEscape = /逃げない|逃げず|逃げるつもりはない|逃走を防/;
  const deniedRisk = /無茶(?:は|を)?しない|無茶を避け|爆発(?:を)?止め|爆発させない|火を消|火をつけない|崖から飛び降りない/;
  const deniedReconciliation = /仲直りしない|和解しない|話し合わない|謝らない/;
  const deniedProvocation = /挑発しない|からかわない|煽らない|けんかを売らない/;

  if (hasAny(text, /即エンド/)) {
    return { type: '即エンド', title: 'ここで物語の幕を閉じる', description: '物語をすぐ終える選択をしたため、冒険はこの場で完結しました。', icon: '✦' };
  }
  if (hasAny(text, /即クリア|一瞬で解決|一発で解決|全部解決/)) {
    return { type: '即クリア', title: '最短ルートで大団円', description: '一気に問題を解決して目的を果たし、物語はここで幕を閉じました。', icon: '✦' };
  }
  if (!hasAny(text, deniedReconciliation) && hasAny(text, /仲直り|和解|謝る|謝って|謝罪|ごめん|話し合|手を取り合|許し合/)) {
    return { type: '和解エンド', title: 'わかり合って冒険完了', description: '和解の言葉で争いが解けました。みんなで目的を果たし、旅を終えます。', icon: '♡' };
  }
  if (!hasAny(text, deniedEscape) && hasAny(text, /逃げ|逃走|撤退|立ち去|冒険をやめ|旅をやめ|ここから帰る/)) {
    return { type: '逃走エンド', title: 'ここで旅を切り上げる', description: '危険から離れる選択をしたため、主人公は旅をやめて帰路につきました。', icon: '↩' };
  }
  if (hasAny(text, /珍エンド|ネタ|ギャグ|ダジャレ|だじゃれ|大喜利|おなら|うんち|早口言葉|変な歌|ふざけ/)) {
    return { type: '珍エンド', title: '笑いが止まらず幕引き', description: '思わぬネタが大うけ。みんなが笑い疲れ、冒険は珍妙な大団円を迎えました。', icon: '☄' };
  }
  if (!hasAny(text, deniedProvocation) && hasAny(text, /挑発|からか|煽|けんかを売|怒鳴/)) {
    return { type: '挑発エンド', title: 'その場で決着', description: '挑発の言葉が勝負を呼び、決着がついたところで物語も幕を閉じました。', icon: '⚔' };
  }
  if (!hasAny(text, deniedRisk) && hasAny(text, /無茶|無謀|自爆|爆発|火をつけ|崖から飛び/)) {
    return { type: '無茶エンド', title: '勢い余って大騒ぎ', description: '無茶な行動が思わぬ騒ぎを呼び、旅はここで大団円（？）を迎えました。', icon: '☄' };
  }
  return null;
}

function renderContinuation(scene) {
  if (sceneIndex === 0 || !rewriteHistory.length) return '';
  const previousEntry = rewriteHistory[rewriteHistory.length - 1];
  const continuation = previousEntry.sceneText
    || scene.continuations?.[previousEntry.intent]
    || continuationText[previousEntry.intent];
  return '<span class="scene-continuation">' + escapeHtml(continuation) + ' </span>';
}

function createLocalContinuation(answers, intent) {
  const choice = Array.from(answers.map((answer) => answer.value).join('、')).slice(0, 36).join('');
  const premise = '「' + choice + '」';
  const continuations = {
    care: premise + 'という行動に相手の心が動き、周りにも新しい縁が広がりました。',
    bold: premise + 'という思い切った一手に周囲の空気が変わり、予想外の展開が始まりました。',
    clever: premise + 'が思いがけない手がかりを呼び、次へ進む道が見つかりました。',
    stealth: premise + 'をきっかけに、誰にも知られていない道が見つかりました。',
    chaos: premise + 'から騒ぎが広がり、思いがけない冒険が始まりました。',
    affection: premise + 'から始まったやりとりに相手も笑顔を返し、新しい縁が芽生えました。',
    curious: premise + 'をきっかけに思いがけない発見があり、物語が新しい方向へ動き出しました。',
  };
  return Array.from(continuations[intent] || continuations.curious).slice(0, 110).join('');
}

function createLocalReaction(values) {
  const choice = Array.from(Object.values(values).join('、')).slice(0, 70).join('');
  return '「' + choice + '」という選択が、物語を思いがけない方向へ進めました。';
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

function determineEnding(story) {
  const answerText = Object.values(storyAnswers).join(' ');
  const target = storyAnswers[story.romanceTargetField] || '';
  const counts = rewriteHistory.reduce((result, entry) => {
    result[entry.intent] = (result[entry.intent] || 0) + 1;
    return result;
  }, {});
  const romanceIntent = hasAny(answerText, /好き|大好き|愛して|恋人|恋|結婚|ずっと一緒|一緒にいたい|そばにいたい/);
  const romanticTarget = hasAny(target, /恋人|好きな人|愛する人|運命の人|王子|王女|乙姫|人魚|幼なじみ|姫/);

  if (romanceIntent && romanticTarget) {
    return { type: '想いを結ぶエンド', title: 'ふたりで選んだ未来', description: '相手を大切に思う気持ちを言葉にし、ふたりらしい結末を迎えました。', icon: '♡' };
  }
  if ((counts.chaos || 0) >= 2) {
    return { type: '奇想天外エンド', title: '予想外が伝説になった', description: '型破りな発想が重なり、おとぎ話は誰も知らない結末へ進みました。', icon: '☄' };
  }
  if (hasAny(answerText, /仲直り|話し合|交渉|相談|和解|約束|交換|協力|力を合わせ/)) {
    return { type: '和解エンド', title: 'みんなで結んだ約束', description: '知恵と言葉で相手と向き合い、争いのない結末を選びました。', icon: '✦' };
  }
  if ((counts.care || 0) >= 2) {
    return { type: '思いやりエンド', title: 'やさしさがつないだ物語', description: '相手を気づかう言葉が少しずつ広がり、みんなが安心できる結末になりました。', icon: '❀' };
  }
  if ((counts.stealth || 0) >= 2) {
    return { type: 'ひそやかエンド', title: '秘密の道のその先へ', description: '慎重に選んだ道が、静かで平和な結末へつながりました。', icon: '☾' };
  }
  if ((counts.bold || 0) >= 2) {
    return { type: '冒険エンド', title: '勇気でひらいた新しい道', description: 'ためらわず踏み出した一歩が、次の冒険への扉をひらきました。', icon: '⚔' };
  }
  return { type: '王道エンド', title: '物語を導く勇者', description: 'あなたが選んだ言葉が道しるべとなり、物語は希望のある結末を迎えました。', icon: '✦' };
}

function render() {
  const story = activeStory();
  if (!story) return renderHome();
  if (earlyEnding) return renderEarlyEnding(story);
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
  earlyEnding = null;
  const cards = stories.map((story, index) => '<button class="story-card story-' + escapeHtml(story.id) + '" type="button" data-story="' + escapeHtml(story.id) + '">' +
    '<span class="story-card-art"><span class="story-number">0' + (index + 1) + '</span><span class="story-emblem" aria-hidden="true">' + escapeHtml(story.emblem) + '</span><span class="card-sparkle" aria-hidden="true">✦</span></span>' +
    '<span class="story-card-body"><span class="story-category">' + escapeHtml(story.category) + '</span><strong>' + escapeHtml(story.title) + '</strong><span class="story-subtitle">' + escapeHtml(story.subtitle) + '</span><span class="story-description">' + escapeHtml(story.description) + '</span><span class="story-card-bottom"><span>' + story.scenes.length + ' SCENES</span><span class="card-arrow" aria-hidden="true">→</span></span></span></button>').join('');

  app.innerHTML = '<div class="site-shell">' + renderHeader() +
    '<main class="home-main"><section class="hero"><div class="hero-copy"><p class="eyebrow"><span></span> YOUR WORDS, YOUR TALE <span></span></p><h1>物語のつづきを、<br><em>あなたの言葉で。</em></h1><p class="hero-description">おなじみのおとぎ話をひらいて、場面の言葉を書き換えよう。<br>入力した言葉から、物語の景色が変わります。</p></div><div class="hero-decoration" aria-hidden="true"><span class="moon"></span><span class="hill hill-back"></span><span class="hill hill-front"></span><span class="hero-book">✦</span></div></section>' +
    '<section class="library-section"><div class="section-heading"><div><p class="section-kicker">THE STORY BOOKS</p><h2>どの物語を旅する？</h2></div><span class="book-count">' + String(stories.length).padStart(2, '0') + '冊の物語</span></div><div class="story-grid">' + cards + '</div></section>' +
    '<aside class="how-to"><span class="how-to-icon" aria-hidden="true">✎</span><p><strong>あそびかた</strong><span>（ ）に言葉を入れて進みます。書いた言葉の雰囲気で次の場面や結末が変わります。迷ったら三択サンプルか「おまかせ」を使えます。</span></p><span class="how-to-step">えらぶ <b>→</b> 書き換える <b>→</b> 読み進める</span></aside></main>' +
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
  rewriteHistory = [];
  storyDiverged = false;
  lastInputNotice = '';
  earlyEnding = null;
  aiGenerationNotice = '';
  render();
}

function renderPassage(scene, values, passage = scene.passage) {
  const fields = new Map(scene.fields.map((field) => [field.id, field]));
  return passage.split(/(\{[A-Za-z0-9_]+\})/g).map((part) => {
    const match = part.match(/^\{([A-Za-z0-9_]+)\}$/);
    if (!match) return escapeHtml(part);
    const field = fields.get(match[1]);
    if (!field) return values[match[1]] === undefined ? escapeHtml(part) : escapeHtml(values[match[1]]);
    return '<input class="blank-input" type="text" name="' + escapeHtml(field.id) + '" data-answer-field="' + escapeHtml(field.id) + '" maxlength="2000" placeholder="（　　）" aria-label="' + escapeHtml(field.label) + '">';
  }).join('');
}

function getScenePassage(scene, previousEntry) {
  if (!storyDiverged && previousEntry?.aiGenerated !== false) return scene.passage;
  const choices = scene.fields.map((field) => '「' + field.label + '」は「{' + field.id + '}」').join('、');
  return 'この先の展開は、' + choices + '。この選択から物語が動き出します。';
}

function renderFieldHelpers(fields) {
  return fields.map((field) => '<div class="answer-helper"><div class="answer-helper-heading"><span class="answer-field-label">' + escapeHtml(field.label) + '<small>例：' + escapeHtml(field.placeholder) + '</small></span><button class="sample-toggle" type="button" data-sample-toggle="' + escapeHtml(field.id) + '" aria-expanded="false" aria-controls="samples-' + escapeHtml(field.id) + '">おまかせ／三択サンプル <span aria-hidden="true">▾</span></button></div>' +
    '<div class="sample-panel" id="samples-' + escapeHtml(field.id) + '" data-sample-panel="' + escapeHtml(field.id) + '" hidden><button class="auto-sample" type="button" data-pick-random="' + escapeHtml(field.id) + '">✦ おまかせ</button><div class="sample-options">' + field.samples.map((sample, index) => '<button type="button" data-pick-sample="' + escapeHtml(field.id) + '" data-sample-value="' + escapeHtml(sample) + '"><span>0' + (index + 1) + '</span>' + escapeHtml(sample) + '</button>').join('') + '</div></div></div>').join('');
}

function renderScene(story) {
  const scene = story.scenes[sceneIndex];
  const progress = story.scenes.map((_item, index) => '<span class="progress-dot ' + (index < sceneIndex ? 'done' : index === sceneIndex ? 'current' : '') + '" aria-label="場面 ' + (index + 1) + '"></span>').join('');
  const previousEntry = rewriteHistory[rewriteHistory.length - 1];
  const displayEntry = hasRewritten ? rewriteHistory[rewriteHistory.length - 1] : null;
  const branchContext = displayEntry || previousEntry;
  const localBranch = storyDiverged || branchContext?.aiGenerated === false;
  const passage = getScenePassage(scene, previousEntry);
  const sceneOpeningText = localBranch
    ? branchContext.sceneText
    : sceneIndex > 0 && previousEntry?.sceneText
      ? previousEntry.sceneText
    : fillTemplate(scene.opening, storyAnswers);
  const sceneOpening = localBranch
    ? escapeHtml(branchContext.sceneText)
    : sceneIndex > 0 && previousEntry?.sceneText
      ? escapeHtml(previousEntry.sceneText)
    : renderContinuation(scene) + renderTemplate(scene.opening, storyAnswers);
  const sceneTitle = localBranch ? '思いがけない展開' : scene.title;
  const scenePlace = localBranch ? '物語のつづき' : scene.place;
  const notices = [lastInputNotice, aiGenerationNotice].filter(Boolean).join(' ');
  const sceneContent = hasRewritten
    ? '<div class="rewritten-result"><span class="result-label">あなたのことば</span><p>' + escapeHtml(displayEntry.passage) + '</p><span class="result-sparkle" aria-hidden="true">✦</span></div>' +
      '<div class="scene-reaction"><span>物語のつづき</span><p>' + escapeHtml(displayEntry.reaction) + '</p></div>' +
      (notices ? '<p class="input-fallback-notice" role="status">' + escapeHtml(notices) + '</p>' : '') +
      '<button class="primary-button" type="button" data-next>' + (sceneIndex + 1 === story.scenes.length ? '物語の結末へ' : '次の場面へ') + '<span aria-hidden="true">→</span></button>'
    : '<form class="rewrite-form" id="rewrite-form"><p class="rewrite-instruction">（ ）に入る言葉を考えてみよう。好きな言葉を入力できます。</p><div class="sentence-editor">' + renderPassage(scene, storyAnswers, passage) + '</div><div class="answer-helpers">' + renderFieldHelpers(scene.fields) + '</div><div class="rewrite-controls"><span>各欄40文字まで</span><button class="primary-button" type="submit">この言葉で物語をつづる<span aria-hidden="true">→</span></button></div><p class="generation-status" role="status" hidden>AIが続きを紡いでいます…</p></form>';

  app.innerHTML = '<div class="site-shell story-shell">' + renderHeader() + '<main class="story-main">' +
    '<div class="story-toolbar"><span class="story-label"><span aria-hidden="true">' + escapeHtml(story.emblem) + '</span> ' + escapeHtml(story.title) + '</span><span class="scene-count">SCENE ' + String(sceneIndex + 1).padStart(2, '0') + ' / ' + String(story.scenes.length).padStart(2, '0') + '</span></div>' +
    '<div class="progress-track" aria-label="物語の進行">' + progress + '</div>' +
    '<section class="scene-card"><div class="scene-art scene-art-' + escapeHtml(story.id) + '"><span class="scene-location">' + escapeHtml(scenePlace) + '</span><span class="scene-emblem" aria-hidden="true">' + escapeHtml(story.emblem) + '</span><span class="scene-art-glow" aria-hidden="true"></span></div><div class="scene-content"><p class="scene-index">PAGE ' + String(sceneIndex + 1).padStart(2, '0') + '</p><h1>' + escapeHtml(sceneTitle) + '</h1><p class="scene-opening">' + sceneOpening + '</p>' + sceneContent + '</div></section></main><footer class="site-footer"><span> ' + escapeHtml(story.title) + '</span><span>SCENE ' + String(sceneIndex + 1).padStart(2, '0') + '</span></footer></div>';

  app.querySelectorAll('[data-home]').forEach((button) => button.addEventListener('click', renderHome));
  bindSampleControls(scene.fields);
  const form = app.querySelector('#rewrite-form');
  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (form.dataset.pending === 'true') return;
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
      const intent = classifyIntent(values);
      const nextScene = story.scenes[sceneIndex + 1];
      const localEnding = findIntermediateEnding(values);
      const submitButton = form.querySelector('[type="submit"]');
      const generationStatus = form.querySelector('.generation-status');
      form.dataset.pending = 'true';
      form.setAttribute('aria-busy', 'true');
      submitButton.disabled = true;
      submitButton.textContent = '続きを生成中…';
      generationStatus.hidden = false;
      const generationResult = await requestStoryContinuation(story, scene, values, nextAnswers, passage, sceneOpeningText, localBranch);
      const generated = generationResult.generated;
      if (!generated) storyDiverged = true;
      const sceneText = generated?.sceneText || createLocalContinuation(scene.fields.map((field) => ({
        label: field.label,
        value: values[field.id],
      })), intent);
      const aiEnding = generated?.isEnding ? {
        type: 'AI途中エンド',
        title: generated.endingTitle || '物語はここで幕を閉じました',
        description: generated.endingReason || 'あなたの選択が物語を結末へ導きました。',
        icon: '✦',
      } : null;
      const noticeText = {
        empty: '空欄はサンプルの言葉で補いました。',
        long: '長文は40文字以内に整えました。',
        unsafe: '不適切またはHTML等の危険な文字列は、安全なサンプルに置き換えました。',
        invalid: '読み取れない入力はサンプルに置き換えました。',
      };
      lastInputNotice = [...notices].map((reason) => noticeText[reason]).join(' ');
      aiGenerationNotice = generated ? '' : 'AI生成を利用できないため、ローカルの物語で続けます。' + (generationResult.diagnostic ? ' ' + generationResult.diagnostic : '');
      rewriteHistory.push({
        title: storyDiverged ? '思いがけない展開' : scene.title,
        passage: fillTemplate(passage, nextAnswers),
        reaction: storyDiverged
          ? createLocalReaction(values)
          : fillTemplate(scene.reaction, nextAnswers) + ' ' + fillTemplate(intentText[intent], { place: scene.place }),
        sceneText,
        aiGenerated: Boolean(generated),
        intent,
        answers: scene.fields.map((field) => ({ label: field.label, value: values[field.id] })),
      });
      storyAnswers = nextAnswers;
      hasRewritten = true;
      earlyEnding = localEnding || aiEnding;
      render();
    });
  }
  const nextButton = app.querySelector('[data-next]');
  if (nextButton) {
    nextButton.addEventListener('click', () => {
      sceneIndex += 1;
      hasRewritten = false;
      lastInputNotice = '';
      aiGenerationNotice = '';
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
  const summaries = rewriteHistory.map((entry, index) => '<article class="summary-entry"><div class="summary-number">' + String(index + 1).padStart(2, '0') + '</div><div class="summary-body"><p class="summary-location">SCENE ' + String(index + 1).padStart(2, '0') + '</p><h3>' + escapeHtml(entry.title) + '</h3><p class="summary-passage">' + escapeHtml(entry.passage) + '</p><p class="summary-reaction">' + escapeHtml(entry.reaction) + '</p>' + (entry.sceneText ? '<p class="summary-ai-continuation"><strong>' + (entry.aiGenerated ? 'AIが紡いだ続き' : '物語のつづき') + '</strong>' + escapeHtml(entry.sceneText) + '</p>' : '') + '<div class="summary-answers">' + entry.answers.map((answer) => '<span><small>' + escapeHtml(answer.label) + '</small><b>' + escapeHtml(answer.value) + '</b></span>').join('') + '</div></div></article>').join('');
  app.innerHTML = '<div class="site-shell story-shell">' + renderHeader('書庫へ戻る') + '<main class="ending-main"><section class="ending-hero"><div class="ending-emblem" aria-hidden="true">' + escapeHtml(ending.icon) + '</div><p class="eyebrow"><span></span> ' + escapeHtml(story.title) + ' · THE END <span></span></p><p class="ending-type">' + escapeHtml(ending.type) + '</p><h1>' + escapeHtml(ending.title) + '</h1><p class="ending-description">' + escapeHtml(ending.description) + '</p></section><section class="summary-section"><div class="summary-heading"><div><p class="section-kicker">YOUR REWRITTEN TALE</p><h2>今回の書き換えあらすじ</h2></div><span>' + rewriteHistory.length + ' SCENES</span></div><div class="summary-list">' + summaries + '</div></section><button class="primary-button ending-home" type="button" data-home>ほかの物語をえらぶ<span aria-hidden="true">→</span></button></main><footer class="site-footer"><span>ページをめくれば、まだ知らない物語。</span><span>' + escapeHtml(ending.type) + '</span></footer></div>';
  app.querySelectorAll('[data-home]').forEach((button) => button.addEventListener('click', renderHome));
}

function renderEarlyEnding(story) {
  app.innerHTML = '<div class="site-shell story-shell">' + renderHeader('書庫へ戻る') + '<main class="early-ending-main"><div class="ending-emblem" aria-hidden="true">' + escapeHtml(earlyEnding.icon) + '</div><p class="eyebrow"><span></span> ' + escapeHtml(story.title) + ' · THE END <span></span></p><p class="ending-type">途中エンド · ' + escapeHtml(earlyEnding.type) + '</p><h1>' + escapeHtml(earlyEnding.title) + '</h1><p class="ending-description">' + escapeHtml(earlyEnding.description) + '</p><div class="ending-actions"><button class="primary-button" type="button" data-restart>最初からやり直す<span aria-hidden="true">↻</span></button><button class="secondary-ending-button" type="button" data-home>別の物語を選ぶ</button></div></main><footer class="site-footer"><span>' + escapeHtml(story.title) + '</span><span>' + escapeHtml(earlyEnding.type) + '</span></footer></div>';
  app.querySelectorAll('[data-home]').forEach((button) => button.addEventListener('click', renderHome));
  app.querySelector('[data-restart]').addEventListener('click', () => startStory(activeStoryId));
}

renderHome();
