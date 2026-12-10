import { randomUUID } from 'node:crypto';

export const PLAYER_ICON_IDS = ['brave', 'mage', 'fox', 'robot'];

export const CHARACTERS = {
  brother: {
    id: 'brother',
    name: '生意気な弟',
    emoji: '😏',
    persona: '生意気で煽りがち。プレイヤーの余裕あるクールな返しにはムキになりやすい。',
    weakness: '余裕・クールな切り返し',
    openingHint: '強がるほど、口が先に出る',
    openingLines: [
      'お、余裕じゃん。……って、ちょっと強がってない？',
      'その顔、焦ってる？ まあ落ち着いて返してみなよ。',
      'はいはい、平気なフリね。どこまでクールでいられるかな？',
      'そんなにムキにならなくてもいいじゃん。余裕なんでしょ？',
    ],
    goodHint: '冷静さ◎',
    badHint: '煽りに注意',
    maxHp: 58,
    turnLimit: 5,
    type: 'solo',
  },
  mother: {
    id: 'mother',
    name: '厳しいお母さん',
    emoji: '🧹',
    persona: '鋭く現実的。素直な謝罪と具体的な数字や行動を評価し、言い訳はすぐ見抜く。',
    weakness: '素直さ・具体的な数字や行動',
    openingHint: '言葉より、約束の中身を見る',
    openingLines: [
      '「あとで」じゃ困るの。いつ、何をするのか言ってみて。',
      '謝るだけで終わり？ 次は何を変えるつもり？',
      '口約束ならいくらでもできるわ。今日の予定を聞かせて。',
      '言い訳はあと。まず、何分やるか決めましょう。',
    ],
    goodHint: '具体策◎',
    badHint: '言い訳に注意',
    maxHp: 58,
    turnLimit: 5,
    type: 'solo',
  },
  father: {
    id: 'father',
    name: '厳格なお父さん',
    emoji: '🧔',
    persona: '威厳があり短く核心を突く。筋の通った一言、覚悟、責任感を見る。',
    weakness: '筋の通った一言・覚悟や責任感',
    openingHint: '軽い返事には、眉をひそめる',
    openingLines: [
      'やると言うなら、最後まで責任を持てるのか。',
      '軽い返事はいらん。自分の言葉に覚悟はあるか。',
      '誰かのせいにするな。お前はどう責任を取る。',
      '筋を通すなら、まず自分の約束を守ってみせろ。',
    ],
    goodHint: '覚悟◎',
    badHint: '軽口に注意',
    maxHp: 58,
    turnLimit: 5,
    type: 'solo',
  },
  grandfather: {
    id: 'grandfather',
    name: 'おじいちゃん',
    emoji: '👴',
    persona: '昔気質で少し頑固。筋や覚悟を見る。「〜じゃろう」「〜のう」「〜わい」など威厳ある短い口調。',
    weakness: '筋・覚悟・責任',
    openingHint: '軽口には、じっと目を向ける',
    openingLines: [
      'まず筋を通さんとな。口だけでなく、覚悟を見せてみい。',
      '約束は守ってこそじゃ。最後までやり抜けるかのう。',
      '逃げ道を探す前に、己の責任を考えてみい。',
      '言葉の重みは行いで決まる。腹は決まったか。',
    ],
    goodHint: '筋が通った◎',
    badHint: '逃げ口上に注意',
    maxHp: 48,
    turnLimit: 6,
    type: 'tag',
  },
  grandmother: {
    id: 'grandmother',
    name: 'おばあちゃん',
    emoji: '👵',
    persona: '生活感と気配りがあり、本音や具体性を見抜く。「〜だよ」「〜だねぇ」「〜じゃないか」など温かく鋭い口調。',
    weakness: '素直さ・具体的な行動',
    openingHint: '言葉の奥まで聞いている',
    openingLines: [
      'じいちゃんは厳しいねぇ。何をいつ始めるのか聞かせておくれ。',
      'そんなに力まなくていいんだよ。無理のない段取りを考えようか。',
      '責めたいんじゃないよ。今日から何をするのか教えてごらん。',
      'ふふ、焦らなくていいさ。まず最初の一歩を聞かせておくれ。',
    ],
    goodHint: '本音と段取り◎',
    badHint: 'ごまかしに注意',
    maxHp: 48,
    turnLimit: 6,
    type: 'tag',
  },
};

const ROUND_DEFINITIONS = [
  { id: 'brother', title: 'ROUND 1', characterIds: ['brother'], baseScore: 100, recovery: 25, turnLimit: 5 },
  { id: 'mother', title: 'ROUND 2', characterIds: ['mother'], baseScore: 100, recovery: 25, turnLimit: 5 },
  { id: 'father', title: 'ROUND 3', characterIds: ['father'], baseScore: 100, recovery: 25, turnLimit: 5 },
  { id: 'grandparents', title: 'FINAL BATTLE', characterIds: ['grandfather', 'grandmother'], baseScore: 300, recovery: 0, turnLimit: 6 },
];

const DAMAGE_TO_OPPONENT = { strong: 24, normal: 17, weak: 9 };
const BOSS_DAMAGE_TO_OPPONENT = { strong: 19, normal: 13, weak: 7 };
const COUNTER_DAMAGE = { strong: 0, normal: 5, weak: 9 };
const BOSS_COUNTER_DAMAGE = { strong: 0, normal: 6, weak: 10 };

const FALLBACK_KEYWORDS = {
  brother: {
    strong: ['落ち着', '焦るな', '余裕', '大丈夫', '気にしない', '別に', 'ゆっくり', 'まあいい'],
    weak: ['バカ', '黙れ', 'うるさい', 'ガキ', 'むかつく', '生意気'],
  },
  mother: {
    strong: ['ごめん', 'ごめんなさい', '明日', '今日', '毎日', '分', '回', '時', 'する', 'やる', '約束', 'から始め'],
    weak: ['あとで', 'だって', '知らない', 'たぶん', '適当に', '無理'],
  },
  father: {
    strong: ['責任', '覚悟', '約束', '必ず', '筋', '逃げない', 'やり遂げ', '自分で', '引き受け'],
    weak: ['めんど', '知らね', 'まあいい', '逃げ', '適当', '無理'],
  },
  grandfather: {
    strong: ['責任', '覚悟', '約束', '必ず', '筋', '逃げない', 'やり遂げ', '自分で', '引き受け'],
    weak: ['めんど', '知らね', 'あとで', '適当', '逃げ', '無理'],
  },
  grandmother: {
    strong: ['ごめん', 'ごめんなさい', '明日', '今日', '毎日', '分', '回', '時', 'する', 'やる', '約束', 'から始め'],
    weak: ['あとで', 'だって', '知らない', 'たぶん', '適当に', '無理'],
  },
};

const FALLBACK_LINES = {
  brother: {
    strong: '…なんだよ、別に余裕だし！',
    normal: 'へー、言うじゃん。で、どうすんの？',
    weak: 'は？その言い方ムカつくんだけど！',
  },
  mother: {
    strong: 'その約束、忘れないからね。',
    normal: '話は分かったわ。次は行動ね。',
    weak: '言い訳はいいから、ちゃんとしなさい。',
  },
  father: {
    strong: 'よし。その覚悟、見せてもらおう。',
    normal: '言葉だけでは足りん。行動で示せ。',
    weak: '逃げるな。自分の責任を果たせ。',
  },
  grandfather: {
    strong: '筋は通った。やり遂げるんじゃぞ。',
    normal: '口先だけでは、まだ足りんのう。',
    weak: '逃げ口上は聞かん。腹を決めい。',
  },
  grandmother: {
    strong: 'ちゃんと考えてるねぇ。いつ始めるんだい？',
    normal: 'それで、何をいつやるんだい？',
    weak: 'ごまかしても分かるよ。正直にお言い。',
  },
};

export function createBattle(nickname, playerIcon = PLAYER_ICON_IDS[0]) {
  return {
    id: randomUUID(),
    nickname,
    playerIcon: PLAYER_ICON_IDS.includes(playerIcon) ? playerIcon : PLAYER_ICON_IDS[0],
    playerHp: 100,
    playerMaxHp: 100,
    phaseIndex: 0,
    phaseTurns: 0,
    totalTurns: 0,
    score: 0,
    rank: null,
    rankPosition: null,
    finished: false,
    won: false,
    busy: false,
    history: [],
    phases: ROUND_DEFINITIONS.map((phase) => {
      // Grandparents share an index so their opening lines form one of four paired exchanges.
      const openingVariant = Math.floor(Math.random() * 4);
      return {
        ...phase,
        characters: phase.characterIds.map((id) => ({
          id,
          hp: CHARACTERS[id].maxHp,
          maxHp: CHARACTERS[id].maxHp,
          defeated: false,
          openingLine: CHARACTERS[id].openingLines[openingVariant],
        })),
      };
    }),
  };
}

export function getActiveCharacters(battle) {
  const phase = battle.phases[battle.phaseIndex];
  return phase.characters
    .filter((character) => !character.defeated)
    .map((character) => CHARACTERS[character.id]);
}

export function analyzeFallback(line, activeCharacters) {
  const analysis = {};
  for (const character of activeCharacters) {
    const keywords = FALLBACK_KEYWORDS[character.id];
    const strong = keywords.strong.some((word) => line.includes(word));
    const weak = keywords.weak.some((word) => line.includes(word));
    analysis[character.id] = weak ? 'weak' : strong ? 'strong' : 'normal';
  }
  return analysis;
}

export function makeFallbackTurn(line, activeCharacters) {
  const analysis = analyzeFallback(line, activeCharacters);
  const generation = {};
  for (const character of activeCharacters) {
    generation[character.id] = FALLBACK_LINES[character.id][analysis[character.id]];
  }
  const grades = activeCharacters.map((character) => analysis[character.id]);
  const comment = grades.every((grade) => grade === 'strong')
    ? '切り返しが決まった！'
    : grades.some((grade) => grade === 'weak')
      ? '相手のペースだ…'
      : 'まだ様子見。次の一言！';
  generation.judgeComment = comment;
  return { analysis, generation };
}

export function applyTurn(battle, line, response) {
  const phase = battle.phases[battle.phaseIndex];
  const activeBeforeTurn = phase.characters.filter((character) => !character.defeated);
  const analysis = response.analysis || analyzeFallback(line, activeBeforeTurn.map((item) => CHARACTERS[item.id]));
  const generation = response.generation || makeFallbackTurn(line, activeBeforeTurn.map((item) => CHARACTERS[item.id])).generation;
  const damageDealt = [];
  const hints = [];

  for (const characterState of activeBeforeTurn) {
    const character = CHARACTERS[characterState.id];
    const fit = ['strong', 'normal', 'weak'].includes(analysis[character.id]) ? analysis[character.id] : 'normal';
    const damage = Math.min(characterState.hp, phase.characterIds.length > 1
      ? BOSS_DAMAGE_TO_OPPONENT[fit]
      : DAMAGE_TO_OPPONENT[fit]);
    characterState.hp = Math.max(0, characterState.hp - damage);
    characterState.defeated = characterState.hp === 0;
    damageDealt.push({ id: character.id, name: character.name, amount: damage, fit });
    hints.push({ id: character.id, name: character.name, text: fit === 'strong' ? character.goodHint : fit === 'weak' ? character.badHint : '観察中…' });
  }

  const worstFit = activeBeforeTurn.some((character) => analysis[character.id] === 'weak')
    ? 'weak'
    : activeBeforeTurn.every((character) => analysis[character.id] === 'strong')
      ? 'strong'
      : 'normal';
  const damageTaken = phase.characterIds.length > 1
    ? BOSS_COUNTER_DAMAGE[worstFit]
    : COUNTER_DAMAGE[worstFit];
  battle.playerHp = Math.max(0, battle.playerHp - damageTaken);
  battle.phaseTurns += 1;
  battle.totalTurns += 1;

  const opponentLines = activeBeforeTurn.map((characterState) => ({
    id: characterState.id,
    name: CHARACTERS[characterState.id].name,
    text: cleanText(generation[characterState.id], 42) || FALLBACK_LINES[characterState.id][analysis[characterState.id] || 'normal'],
  }));
  const historyEntry = {
    turn: battle.totalTurns,
    phaseId: phase.id,
    phaseTitle: phase.id === 'grandparents' ? 'ラスボス戦' : phase.title,
    playerLine: cleanText(line, 100),
    opponentLines,
    damageDealt,
    damageTaken,
    hints,
    judgeComment: cleanText(generation.judgeComment, 28) || '判定完了',
  };
  battle.history.push(historyEntry);

  const phaseCleared = phase.characters.every((character) => character.defeated);
  let notice = null;
  if (phaseCleared) {
    battle.score += phase.baseScore + Math.max(0, phase.turnLimit - battle.phaseTurns) * 10;
    if (phase.id !== 'grandparents') {
      const before = battle.playerHp;
      battle.playerHp = Math.min(battle.playerMaxHp, battle.playerHp + phase.recovery);
      const healed = battle.playerHp - before;
      notice = '突破！休憩でメンタル +' + healed;
      battle.phaseIndex += 1;
      battle.phaseTurns = 0;
    } else {
      battle.finished = true;
      battle.won = true;
      battle.score += battle.playerHp * 2;
      battle.rank = getRank(battle.score);
      notice = '全員突破！キャンペーンクリア！';
    }
  } else if (battle.playerHp <= 0 || battle.phaseTurns >= phase.turnLimit) {
    battle.finished = true;
    battle.won = false;
    battle.rank = getRank(battle.score);
    notice = battle.playerHp <= 0 ? 'メンタルHPが尽きた…' : 'ターン切れ！相手に押し切られた…';
  }

  historyEntry.notice = notice;
  return { historyEntry, phaseCleared, notice };
}

export function getPublicBattle(battle) {
  const phase = battle.phases[battle.phaseIndex];
  const activePhase = phase || battle.phases[battle.phases.length - 1];
  return {
    id: battle.id,
    nickname: battle.nickname,
    playerIcon: battle.playerIcon,
    status: battle.finished ? (battle.won ? 'won' : 'lost') : 'playing',
    finished: battle.finished,
    won: battle.won,
    rank: battle.rank,
    rankPosition: battle.rankPosition,
    score: battle.score,
    playerHp: battle.playerHp,
    playerMaxHp: battle.playerMaxHp,
    phaseIndex: Math.min(battle.phaseIndex, battle.phases.length - 1),
    phaseCount: battle.phases.length,
    phaseId: activePhase.id,
    phaseTitle: activePhase.id === 'grandparents' ? 'FINAL BATTLE' : activePhase.title,
    phaseTurns: battle.phaseTurns,
    turnLimit: activePhase.turnLimit,
    phaseCharacters: activePhase.characters.map((character) => ({
      id: character.id,
      name: CHARACTERS[character.id].name,
      emoji: CHARACTERS[character.id].emoji,
      hp: character.hp,
      maxHp: character.maxHp,
      defeated: character.defeated,
      openingHint: CHARACTERS[character.id].openingHint,
      openingLine: character.openingLine,
    })),
    defeatedCharacters: battle.phases
      .flatMap((item) => item.characters)
      .filter((character) => character.defeated)
      .map((character) => character.id),
    history: battle.history.slice(-5),
    lastExchange: battle.history[battle.history.length - 1] || null,
  };
}

function getRank(score) {
  if (score >= 850) return 'S';
  if (score >= 700) return 'A';
  if (score >= 550) return 'B';
  return 'C';
}

function cleanText(value, maxLength) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLength);
}
