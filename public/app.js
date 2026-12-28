const app = document.querySelector('#app');
const toast = document.querySelector('#toast');
let battle = null;
let rankings = [];
let aiEnabled = false;
let busy = false;
let toastTimer = null;
let impactTurn = null;

const roundNames = ['生意気な弟', '厳しいお母さん', '厳格なお父さん', 'じいちゃん＆ばあちゃん'];
const playerIcons = [
  { id: 'brave', label: '勇者', file: 'player-brave.svg' },
  { id: 'mage', label: '魔法使い', file: 'player-mage.svg' },
  { id: 'fox', label: 'キツネ', file: 'player-fox.svg' },
  { id: 'robot', label: 'ロボ', file: 'player-robot.svg' },
];
const characterRoles = {
  brother: '挑発屋',
  mother: 'お説教番長',
  father: '厳格な家長',
  grandfather: '頑固な長老',
  grandmother: 'やさしい策士',
};

// Each group offers three editable lines. Three groups per cue let the phrasing
// rotate with turns while keeping every suggestion tied to the opponent's weakness.
const replySuggestionPools = {
  brother: {
    cool: [
      ['大丈夫、急いで返す話じゃないよ。', 'へえ、そう見える？ こっちは落ち着いてるよ。', 'その挑発は置いといて、本題に戻ろう。'],
      ['焦らなくていいよ。ちゃんと聞こえてるから。', 'そんなにムキにならなくても、僕は平気。', 'はいはい、深呼吸。ゆっくり話そう。'],
      ['強がるのは自由だけど、僕は急がないよ。', '言いたいことは分かったよ。次は僕の番ね。', 'そのくらいじゃ動じないよ。で、どうしたの？'],
    ],
    playful: [
      ['余裕だよ。そっちはちょっと焦ってない？', 'その顔で言われても、まだ平気だけど？', '煽るの上手だね。今度は普通に話そうか。'],
      ['うんうん、聞いてるよ。続きは落ち着いてどうぞ。', '勝ち負けより、何を言いたいか聞かせてよ。', 'そんなに急かさなくても、答えは逃げないよ。'],
      ['その一言、あとで自分にも返ってきそうだね。', '僕は大丈夫。そっちこそ肩の力を抜きなよ。', 'はい、挑発は受け流して話を続けます。'],
    ],
  },
  mother: {
    concrete: [
      ['ごめん。今日は宿題を30分やって、終わったら見せるね。', '今夜8時までに机を片づけるよ。終わったら報告するね。', '言い訳はしないよ。夕食の前に洗い物をするね。'],
      ['まず英単語を10個覚えるね。寝る前に確認してもらうよ。', '明日は7時に始めて、20分勉強するって決めるよ。', 'ごめんなさい。今日は自分で洗濯物をたたむね。'],
      ['先延ばしにせず、今から15分だけ取りかかるよ。', '今日のうちに終わらせるよ。できたらすぐ伝えるね。', '明日の朝までに予定を立てて、実際に始めるよ。'],
    ],
    honest: [
      ['ごめん、まだできてない。今から20分やるね。', '言い訳してたね。まず自分の分を片づけるよ。', '約束を守れなくてごめん。今日は終わるまで続けるね。'],
      ['本当は後回しにしてた。今夜7時から始めるよ。', 'ごめんなさい。できる量を決めて、今日は10個やるね。', 'ごまかさずに言うね。まだだから、今から取りかかるよ。'],
      ['夕食の前に終わらせるね。', 'できていないことを認めるよ。今から机に向かうね。', 'まず謝るね。明日は朝ごはんの前に15分やるよ。'],
    ],
  },
  father: {
    responsibility: [
      ['誰かのせいにしないよ。ここからは自分でやる。', '自分の責任として、今日中に最後までやり遂げる。', '約束する。明日の朝までに必ず仕上げて見せるよ。'],
      ['最後まで向き合うよ。終わったら結果を報告する。', '口だけにしない。今日から毎日20分続けるよ。', '自分で決めたことだ。最後まで責任を持つよ。'],
      ['筋を通すよ。まず今日やる分を終わらせてくる。', '失敗した分も自分で引き受けて、やり直すよ。', '明日までに形にする。途中で投げ出さないよ。'],
    ],
    resolve: [
      ['軽く考えてないよ。今日中にやり切ると決めた。', '覚悟はできてる。まず今から30分取り組むよ。', '最後までやり遂げる。結果で示させてほしい。'],
      ['約束したことは守る。終わるまで続けるよ。', '言葉だけにしない。今夜、最初の一歩を踏み出す。', '自分の役目を果たすよ。明日、結果を見てほしい。'],
      ['責任は自分にある。言い訳せずにやり直すよ。', '筋を通すために、まず今日の分を終わらせる。', '最後まで引き受ける。途中で投げないと約束する。'],
    ],
  },
  grandparents: {
    steps: [
      ['ごめんね。今日は30分やって、終わったら報告するよ。', 'まず一つ片づけるね。夕食の前に始めるよ。', 'できる範囲で、毎日10分から続けるね。'],
      ['明日の朝に始めて、終わったら二人に伝えるよ。', '今夜できる分を決めたよ。まず15分やってみるね。', '少しずつでも続けるよ。今日は机の上を片づけるね。'],
      ['ごめんなさい。今日やることを一つ決めて動くよ。', 'まず約束を守るところから始めるね。見ていてね。', '今日のうちに始めるよ。できる範囲で毎日続けてみる。'],
    ],
    sincere: [
      ['ごまかさず話すね。まだだから、今から始めるよ。', '二人の言う通りだね。自分の責任で最後までやるよ。', 'ごめんね。口だけにせず、今日できることをするよ。'],
      ['最後までやり遂げるよ。終わったら報告するね。', '本当は後回しにしてた。今夜からやり直すよ。', '筋を通すために、まず自分の分を片づけるね。'],
      ['心配かけてごめん。明日までに必ず一歩進めるよ。', '約束を守るよ。今日始めて、最後まで続けるね。', '言い訳はやめるね。できることから正直にやるよ。'],
    ],
  },
};
let selectedPlayerIcon = readPlayerIcon();

function readPlayerIcon() {
  try {
    const saved = localStorage.getItem('chat-battle-player-icon');
    return playerIcons.some((icon) => icon.id === saved) ? saved : playerIcons[0].id;
  } catch (_error) {
    return playerIcons[0].id;
  }
}

function selectedIcon(iconId = selectedPlayerIcon) {
  return playerIcons.find((icon) => icon.id === iconId) || playerIcons[0];
}

function playerPortrait(className, alt, iconId = selectedPlayerIcon) {
  const icon = selectedIcon(iconId);
  return '<img class="' + className + '" src="/characters/' + icon.file + '" alt="' + escapeHtml(alt || icon.label) + '">';
}

async function request(url, options) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || '通信に失敗しました。');
  return body;
}

async function init() {
  try {
    const results = await Promise.all([
      request('/api/status'),
      request('/api/rankings'),
    ]);
    aiEnabled = results[0].aiEnabled;
    rankings = results[1].rankings || [];
  } catch (_error) {
    showToast('サーバーに接続できません。ページを再読み込みしてください。');
  }
  renderHome();
}

function renderHome() {
  battle = null;
  impactTurn = null;
  app.innerHTML = '<div class="site-shell">' +
    '<header class="topbar"><a class="brand" href="/" aria-label="ことばバトル ホーム"><span class="brand-mark">KB</span><span>ことばバトル</span></a>' +
    '<span class="mode-pill ' + (aiEnabled ? 'mode-ai' : 'mode-demo') + '"><i></i>' + (aiEnabled ? 'AI READY' : 'DEMO MODE') + '</span></header>' +
    '<main class="home-layout"><section class="hero-panel"><div class="eyebrow"><span class="eyebrow-line"></span> FAMILY FIGHTING GAME <span class="eyebrow-line"></span></div>' +
    '<h1>家族会議、<br><span>開幕。</span></h1><p class="hero-copy">ひと言で、形勢逆転。<br>相手の弱点を見抜いて、4連戦を突破しよう。</p>' +
    '<div class="stage-preview" aria-label="対戦相手">' +
    '<div class="preview-person"><img src="/characters/brother.svg" alt=""><b>弟</b></div><span class="preview-arrow">›</span>' +
    '<div class="preview-person"><img src="/characters/mother.svg" alt=""><b>母</b></div><span class="preview-arrow">›</span>' +
    '<div class="preview-person"><img src="/characters/father.svg" alt=""><b>父</b></div><span class="preview-arrow">›</span>' +
    '<div class="preview-pair"><span><img src="/characters/grandfather.svg" alt=""></span><span><img src="/characters/grandmother.svg" alt=""></span><b>ラスボス</b></div></div>' +
    '<form id="start-form" class="start-card"><div class="player-select"><div class="player-select-heading"><strong>自分のアイコン</strong><span>バトルに連れていこう</span></div><div class="player-icon-options" role="group" aria-label="プレイヤーアイコン">' +
    playerIcons.map((icon) => '<button class="player-icon-option ' + (icon.id === selectedPlayerIcon ? 'selected' : '') + '" type="button" data-player-icon="' + icon.id + '" aria-pressed="' + (icon.id === selectedPlayerIcon) + '"><img src="/characters/' + icon.file + '" alt=""><span>' + icon.label + '</span></button>').join('') +
    '</div></div><label for="nickname">プレイヤー名 <span>ランキングに表示</span></label><div class="start-row"><input id="nickname" name="nickname" maxlength="12" placeholder="名無し" autocomplete="nickname"><button class="primary-button" type="submit">バトル開始 <span>→</span></button></div><p class="form-note">名前は12文字まで。セリフは100文字まで。</p></form></section>' +
    '<aside class="home-side"><section class="side-card rules-card"><div class="card-kicker">HOW TO PLAY</div><h2>勝負のルール</h2><ol class="rules-list"><li><span>01</span><p>短いセリフを入力。相手との相性を判定。</p></li><li><span>02</span><p>弱点ヒントを頼りに、ひと言で切り返す。</p></li><li><span>03</span><p>3人を突破したら、祖父母タッグ戦へ。</p></li></ol><div class="rule-stats"><div><b>4</b><span>STAGES</span></div><div><b>100</b><span>MENTAL HP</span></div><div><b>1</b><span>FINAL DUO</span></div></div></section>' +
    '<section class="side-card ranking-card"><div class="ranking-heading"><div><div class="card-kicker">HALL OF FAME</div><h2>ランキング</h2></div><span class="rank-icon">✦</span></div>' + rankingMarkup(rankings) + '</section></aside></main>' +
    '<footer class="site-footer"><span>ことばは、最強の一手。</span><span>PLAY FAIR · TALK SMART</span></footer></div>';

  document.querySelector('#start-form').addEventListener('submit', startBattle);
  document.querySelectorAll('[data-player-icon]').forEach((button) => {
    button.addEventListener('click', () => selectPlayerIcon(button.dataset.playerIcon));
  });
}

function selectPlayerIcon(iconId) {
  if (!playerIcons.some((icon) => icon.id === iconId)) return;
  selectedPlayerIcon = iconId;
  try {
    localStorage.setItem('chat-battle-player-icon', iconId);
  } catch (_error) {
    // The selected icon remains active for this page even when storage is unavailable.
  }
  document.querySelectorAll('[data-player-icon]').forEach((button) => {
    const isSelected = button.dataset.playerIcon === iconId;
    button.classList.toggle('selected', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });
}

async function startBattle(event) {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = '準備中…';
  try {
    const result = await request('/api/battles', {
      method: 'POST',
      body: JSON.stringify({ nickname: document.querySelector('#nickname').value, playerIcon: selectedPlayerIcon }),
    });
    battle = result.battle;
    renderBattle();
  } catch (error) {
    showToast(error.message);
    button.disabled = false;
    button.innerHTML = 'バトル開始 <span>→</span>';
  }
}

function renderBattle() {
  if (!battle) return renderHome();
  if (battle.finished) return renderResult();
  const currentExchange = battle.lastExchange && battle.lastExchange.phaseId === battle.phaseId ? battle.lastExchange : null;
  const transitionNotice = !currentExchange && battle.lastExchange && battle.lastExchange.notice
    ? '<div class="transition-notice">✦ ' + escapeHtml(battle.lastExchange.notice) + '</div>'
    : '';
  const phaseProgress = roundNames.map((name, index) => {
    const done = index < battle.phaseIndex;
    const current = index === battle.phaseIndex;
    return '<div class="progress-step ' + (done ? 'done' : current ? 'current' : '') + '"><span>' +
      (done ? '✓' : '0' + (index + 1)) + '</span><b>' + escapeHtml(name) + '</b></div>';
  }).join('<span class="progress-connector"></span>');
  const animateImpact = impactTurn !== null && currentExchange && currentExchange.turn === impactTurn;
  const opponentCards = battle.phaseCharacters.map((character) => opponentCard(character, currentExchange, animateImpact)).join('');
  const log = battle.history.map((entry, index) => exchangeMarkup(entry, index === battle.history.length - 1)).join('');
  const opening = battle.phaseTurns === 0 ? openingMarkup(battle.phaseCharacters) : '';
  const recentHint = currentExchange
    ? '<div class="hint-tags">' + currentExchange.hints.map((hint) => '<span class="hint-tag ' + hintTone(hint.text) + '"><b>' + escapeHtml(hint.name) + '</b> ' + escapeHtml(hint.text) + '</span>').join('') + '</div>'
    : '<p class="observation-text">' + battle.phaseCharacters.map((character) => escapeHtml(character.openingHint)).join('　·　') + '</p>';
  const suggestions = getReplySuggestions(battle, currentExchange);

  app.innerHTML = '<div class="site-shell battle-shell"><header class="topbar"><a class="brand" href="/" aria-label="ことばバトル ホーム"><span class="brand-mark">KB</span><span>ことばバトル</span></a><div class="battle-top-meta"><span class="score-chip">SCORE <b>' + battle.score + '</b></span><button class="quiet-button" id="quit-button" type="button">あきらめる</button></div></header>' +
    '<main class="battle-layout"><nav class="round-track" aria-label="対戦進行">' + phaseProgress + '</nav>' +
    '<section class="battle-heading"><div><p class="card-kicker">' + escapeHtml(battle.phaseTitle) + ' <span class="heading-dot">●</span> TURN ' + (battle.phaseTurns + 1) + '</p><h1>' + escapeHtml(battle.phaseCharacters.length > 1 ? '祖父母タッグ' : battle.phaseCharacters[0].name + '戦') + '</h1></div><div class="turn-counter"><b>' + String(battle.phaseTurns + 1).padStart(2, '0') + '</b><span>/ ' + String(battle.turnLimit).padStart(2, '0') + ' TURN</span></div></section>' +
    transitionNotice + '<section class="combat-board ' + (battle.phaseCharacters.length > 1 ? 'duo-battle' : '') + '"><div class="player-card ' + (animateImpact && currentExchange.damageTaken ? 'hit-player' : '') + '"><div class="combat-label"><span>YOU</span><b>' + escapeHtml(battle.nickname) + '</b></div><div class="player-avatar">' + playerPortrait('portrait-image', selectedIcon(battle.playerIcon || playerIcons[0].id).label, battle.playerIcon || playerIcons[0].id) + '</div><div class="hp-line"><span>MENTAL HP</span><strong>' + battle.playerHp + '<small> / ' + battle.playerMaxHp + '</small></strong></div><div class="hp-track"><div class="hp-fill player-hp" style="width:' + percent(battle.playerHp, battle.playerMaxHp) + '%"></div></div>' + (animateImpact && currentExchange.damageTaken ? '<span class="damage-number received">−' + currentExchange.damageTaken + '</span>' : '') + '</div>' +
    '<div class="vs-mark"><span>VS</span></div><div class="opponent-area ' + (battle.phaseCharacters.length > 1 ? 'duo-area' : '') + '">' + opponentCards + '</div></section>' +
    '<section class="intel-panel"><div class="intel-icon">⌕</div><div class="intel-copy"><div class="intel-title">OBSERVATION <span>弱点の手がかり</span></div>' + recentHint + '</div></section>' +
    '<section class="exchange-panel"><div class="exchange-header"><span>RECENT EXCHANGE</span><details><summary>過去ログ ' + battle.history.length + '</summary><div class="history-drawer">' + log + '</div></details></div>' + opening +
    (battle.history.length ? '<div class="exchange-log">' + log + '</div>' : (opening ? '' : '<div class="empty-log"><span>✦</span><p>ひと言で、流れを変えよう。</p></div>')) +
    (currentExchange ? '<div class="judge-row"><span class="judge-burst">✦</span><span>' + escapeHtml(currentExchange.judgeComment) + '</span>' + (currentExchange.notice ? '<b class="round-notice">' + escapeHtml(currentExchange.notice) + '</b>' : '') + '</div>' : '') + '</section>' +
    '<form id="turn-form" class="input-dock"><div class="suggestion-picker"><div class="suggestion-heading"><b>切り返しの三択</b><span>選んで入力、自由に調整できます</span></div><div class="suggestion-options" role="group" aria-label="切り返しセリフの候補">' +
    suggestions.map((line, index) => '<button class="reply-suggestion" type="button" data-suggestion="' + escapeHtml(line) + '" ' + (busy ? 'disabled' : '') + '><span>0' + (index + 1) + '</span><b>' + escapeHtml(line) + '</b></button>').join('') +
    '</div></div><div class="input-row"><label class="sr-only" for="player-line">あなたのセリフ</label><textarea id="player-line" maxlength="100" rows="1" placeholder="短いひと言で切り返そう…" ' + (busy ? 'disabled' : '') + '></textarea><div class="input-controls"><span id="char-count">0 / 100</span><button class="send-button" type="submit" ' + (busy ? 'disabled' : '') + '>' + (busy ? '判定中…' : '送信 <span>↗</span>') + '</button></div></div></form>' +
    '<p class="battle-footnote">入力は相手ごとに分析されます。HPとダメージはゲーム側で判定。</p></main></div>';
  impactTurn = null;

  document.querySelector('#turn-form').addEventListener('submit', sendTurn);
  document.querySelectorAll('[data-suggestion]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.querySelector('#player-line');
      if (!input || busy) return;
      input.value = button.dataset.suggestion;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    });
  });
  document.querySelector('#quit-button').addEventListener('click', () => {
    if (window.confirm('この対戦を終了しますか？')) {
      showToast('対戦を終了しました。');
      battle = null;
      renderHome();
    }
  });
  const textarea = document.querySelector('#player-line');
  const counter = document.querySelector('#char-count');
  if (textarea) {
    textarea.addEventListener('input', () => { counter.textContent = [...textarea.value].length + ' / 100'; });
    textarea.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        document.querySelector('#turn-form').requestSubmit();
      }
    });
    textarea.focus();
  }
}

function getReplySuggestions(currentBattle, currentExchange) {
  const characters = currentBattle.phaseCharacters.filter((character) => !character.defeated);
  const cueText = currentExchange
    ? currentExchange.hints.map((hint) => hint.text).filter((text) => text !== '観察中…').join(' ')
    : '';
  const openingText = characters.map((character) => character.openingHint + ' ' + character.openingLine).join(' ');
  const context = cueText || openingText;
  const duo = characters.length > 1 || currentBattle.phaseId === 'grandparents';
  let pool;

  if (duo) {
    const mode = /本音|ごまか|正直|逃げ口上|注意/.test(context) ? 'sincere' : 'steps';
    pool = replySuggestionPools.grandparents[mode];
  } else {
    const id = characters[0]?.id || 'brother';
    const modes = {
      brother: /挑発|ムキ|焦|強が|煽り/.test(context) ? 'cool' : 'playful',
      mother: /言い訳|ごまか|注意|あとで|謝る/.test(context) ? 'honest' : 'concrete',
      father: /軽口|逃げ|注意|責任|筋/.test(context) ? 'resolve' : 'responsibility',
    };
    pool = replySuggestionPools[id]?.[modes[id]] || replySuggestionPools.brother.cool;
  }

  const openerSeed = characters.map((character) => character.openingLine).join('').split('').reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  const rotation = (currentBattle.phaseTurns + currentBattle.phaseIndex + openerSeed) % pool.length;
  return pool[rotation];
}

function opponentCard(character, exchange, animateImpact = false) {
  const currentHit = exchange && exchange.damageDealt.find((hit) => hit.id === character.id);
  const role = characterRoles[character.id] || '対戦相手';
  const finalBoss = character.id === 'grandfather' || character.id === 'grandmother';
  const impactClass = animateImpact && currentHit && currentHit.amount ? ' hit-opponent' : '';
  return '<article class="opponent-card opponent-' + character.id + impactClass + (character.defeated ? ' defeated' : '') + '"><div class="combat-label"><span>OPPONENT</span><b>' + escapeHtml(character.name) + '</b></div><div class="opponent-avatar"><img class="portrait-image" src="/characters/' + character.id + '.svg" alt="' + escapeHtml(character.name) + '">' + (character.defeated ? '<i>DOWN</i>' : '') + '</div><div class="character-role role-' + character.id + ' ' + (finalBoss ? 'final-boss-role' : '') + '"><span>' + (finalBoss ? 'FINAL BOSS' : 'ROLE') + '</span><b>' + escapeHtml(role) + '</b></div><div class="hp-line"><span>MENTAL HP</span><strong>' + character.hp + '<small> / ' + character.maxHp + '</small></strong></div><div class="hp-track"><div class="hp-fill enemy-hp" style="width:' + percent(character.hp, character.maxHp) + '%"></div></div>' + (animateImpact && currentHit && currentHit.amount ? '<span class="damage-number dealt">−' + currentHit.amount + '</span>' : '') + '</article>';
}

function openingMarkup(characters) {
  return '<div class="opening-scene"><div class="opening-heading"><span>ROUND OPENING</span><b>相手の先制セリフ</b></div><div class="opening-lines">' +
    characters.map((character) => '<article class="opening-line"><img src="/characters/' + character.id + '.svg" alt=""><div><b>' + escapeHtml(character.name) + '</b><p>「' + escapeHtml(character.openingLine) + '」</p></div></article>').join('') +
    '</div></div>';
}

function exchangeMarkup(entry, latest) {
  return '<article class="exchange-turn ' + (latest ? 'latest' : '') + '"><div class="turn-stamp">TURN ' + String(entry.turn).padStart(2, '0') + ' <span>' + escapeHtml(entry.phaseTitle) + '</span></div>' +
    '<div class="speech player-speech"><b>YOU</b><p>' + escapeHtml(entry.playerLine) + '</p></div>' +
    entry.opponentLines.map((line) => '<div class="speech enemy-speech"><b>' + escapeHtml(line.name) + '</b><p>' + escapeHtml(line.text) + '</p></div>').join('') +
    '</article>';
}

async function sendTurn(event) {
  event.preventDefault();
  if (busy || !battle) return;
  const textarea = document.querySelector('#player-line');
  const line = textarea.value.trim();
  if (!line) return showToast('セリフを入力してください。');
  busy = true;
  renderBattle();
  const textareaAfterRender = document.querySelector('#player-line');
  if (textareaAfterRender) textareaAfterRender.placeholder = '相手がひと言を受け止めている…';
  try {
    const result = await request('/api/battles/' + encodeURIComponent(battle.id) + '/turn', {
      method: 'POST',
      body: JSON.stringify({ line }),
    });
    battle = result.battle;
    impactTurn = battle.finished ? null : (battle.lastExchange && battle.lastExchange.turn) || null;
    if (result.rankings) rankings = result.rankings;
    if (result.warning) showToast(result.warning);
    busy = false;
    if (battle.finished) renderResult();
    else renderBattle();
  } catch (error) {
    busy = false;
    renderBattle();
    showToast(error.message || 'ターンを処理できませんでした。');
  }
}

function renderResult() {
  const clear = battle.won;
  const defeatedStages = battle.won ? battle.phaseCount : battle.phaseIndex;
  const placement = battle.rankPosition ? '#' + battle.rankPosition : (clear ? 'TOP 10外' : '未登録');
  app.innerHTML = '<div class="site-shell result-shell"><header class="topbar"><a class="brand" href="/" aria-label="ことばバトル ホーム"><span class="brand-mark">KB</span><span>ことばバトル</span></a><button id="home-button" class="quiet-button" type="button">ホームへ</button></header>' +
    '<main class="result-layout"><div class="result-emblem ' + (clear ? 'clear' : 'failed') + '"><span>' + (clear ? '✦' : '…') + '</span></div><p class="card-kicker">' + (clear ? 'CAMPAIGN COMPLETE' : 'BATTLE OVER') + '</p><h1>' + (clear ? '全員、突破。' : '今回はここまで。') + '</h1><p class="result-copy">' + (clear ? '家族会議を制した。見事な切り返し！' : defeatedStages + ' / 4 ステージ突破。次は言葉を変えて挑もう。') + '</p>' +
    '<section class="result-score-card"><div><span>FINAL SCORE</span><b>' + battle.score + '</b></div><div><span>RANK</span><b class="grade grade-' + battle.rank + '">' + battle.rank + '</b></div><div><span>LEADERBOARD</span><b class="placement">' + placement + '</b></div></section>' +
    '<div class="result-actions"><button id="retry-button" class="primary-button" type="button">もう一度挑戦 <span>→</span></button><button id="result-home-button" class="secondary-button" type="button">ホームへ戻る</button></div>' +
    '<section class="result-ranking"><div class="ranking-heading"><div><div class="card-kicker">HALL OF FAME</div><h2>ランキング</h2></div><span class="rank-icon">✦</span></div>' + rankingMarkup(rankings) + '</section></main></div>';
  document.querySelector('#retry-button').addEventListener('click', () => renderHome());
  document.querySelector('#home-button').addEventListener('click', () => renderHome());
  document.querySelector('#result-home-button').addEventListener('click', () => renderHome());
}

function rankingMarkup(items) {
  if (!items || !items.length) return '<div class="ranking-empty">まだ記録はありません。最初のクリアを目指そう。</div>';
  return '<ol class="ranking-list">' + items.slice(0, 10).map((entry, index) => {
    const icon = selectedIcon(entry.playerIcon || playerIcons[0].id);
    return '<li><span class="ranking-place ' + (index < 3 ? 'top-three' : '') + '">' + String(index + 1).padStart(2, '0') + '</span><img class="ranking-avatar" src="/characters/' + icon.file + '" alt="' + escapeHtml(icon.label) + '"><span class="ranking-name">' + escapeHtml(entry.nickname) + '</span><span class="ranking-grade grade-' + escapeHtml(entry.rank) + '">' + escapeHtml(entry.rank) + '</span><b class="ranking-score">' + Number(entry.score).toLocaleString('ja-JP') + '</b></li>';
  }).join('') + '</ol>';
}

function hintTone(text) {
  if (text.includes('◎')) return 'hint-good';
  if (text.includes('注意')) return 'hint-warning';
  return 'hint-neutral';
}

function percent(value, max) {
  return Math.max(0, Math.min(100, max ? value / max * 100 : 0));
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3600);
}

init();
