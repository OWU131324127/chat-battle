import dotenv from 'dotenv';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getTurnResponse } from './src/ai.js';
import {
  applyTurn,
  createBattle,
  getActiveCharacters,
  getPublicBattle,
} from './src/game.js';
import { getRankings, saveRanking } from './src/rankings.js';

dotenv.config({ path: '.env.local' });

const app = express();
const port = Number(process.env.PORT) || 3000;
const here = path.dirname(fileURLToPath(import.meta.url));
const battles = new Map();

app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(here, 'public')));

app.get('/api/status', (_req, res) => {
  res.json({ aiEnabled: Boolean(process.env.OPENAI_API_KEY) });
});

app.get('/api/rankings', async (_req, res, next) => {
  try {
    res.json({ rankings: await getRankings() });
  } catch (error) {
    next(error);
  }
});

app.post('/api/battles', (req, res) => {
  const nickname = String(req.body?.nickname ?? '').trim().slice(0, 12) || '名無し';
  const battle = createBattle(nickname, req.body?.playerIcon);
  battles.set(battle.id, battle);
  res.status(201).json({ battle: getPublicBattle(battle) });
});

app.post('/api/battles/:id/turn', async (req, res, next) => {
  const battle = battles.get(req.params.id);
  if (!battle) {
    return res.status(404).json({ error: '対戦が見つかりません。新しい対戦を始めてください。' });
  }
  if (battle.finished) {
    return res.status(409).json({ error: 'この対戦は終了しています。' });
  }
  if (battle.busy) {
    return res.status(409).json({ error: '相手の返事を待っています。' });
  }

  const line = String(req.body?.line ?? '').trim();
  if (!line) {
    return res.status(400).json({ error: 'セリフを入力してください。' });
  }
  if ([...line].length > 100) {
    return res.status(400).json({ error: 'セリフは100文字以内で入力してください。' });
  }

  battle.busy = true;
  try {
    const activeCharacters = getActiveCharacters(battle);
    const turnResponse = await getTurnResponse({
      line,
      activeCharacters,
      phase: battle.phases[battle.phaseIndex],
      turn: battle.phaseTurns + 1,
      recentHistory: battle.history.slice(-4),
    });
    const result = applyTurn(battle, line, turnResponse);

    if (battle.finished && battle.won) {
      const ranking = await saveRanking({
        id: battle.id,
        nickname: battle.nickname,
        playerIcon: battle.playerIcon,
        score: battle.score,
        rank: battle.rank,
      });
      battle.rankPosition = ranking.findIndex((entry) => entry.id === battle.id) + 1 || null;
    }

    res.json({
      battle: getPublicBattle(battle),
      rankings: battle.finished ? await getRankings() : undefined,
      aiMode: turnResponse.mode,
      warning: turnResponse.warning || null,
    });
  } catch (error) {
    next(error);
  } finally {
    battle.busy = false;
  }
});

app.use((error, _req, res, _next) => {
  console.error('Request failed:', error);
  if (res.headersSent) return;
  res.status(500).json({ error: '処理に失敗しました。少し待ってからもう一度お試しください。' });
});

app.listen(port, '0.0.0.0', () => {
  console.log('Chat Battle is listening on port ' + port);
});
