import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PLAYER_ICON_IDS } from './game.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const rankingsPath = path.join(here, '..', '.rankings.json');
let saveQueue = Promise.resolve();

export async function getRankings() {
  try {
    const contents = await fs.readFile(rankingsPath, 'utf8');
    const rankings = JSON.parse(contents);
    return Array.isArray(rankings) ? rankings.slice(0, 10) : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    console.error('Could not load rankings:', error.message);
    return [];
  }
}

export function saveRanking(entry) {
  const pending = saveQueue.then(() => writeRanking(entry));
  saveQueue = pending.catch(() => {});
  return pending;
}

async function writeRanking({ id, nickname, playerIcon, score, rank }) {
  const rankings = await getRankings();
  rankings.push({
    id: id || randomUUID(),
    nickname: String(nickname || '名無し').slice(0, 12),
    playerIcon: PLAYER_ICON_IDS.includes(playerIcon) ? playerIcon : PLAYER_ICON_IDS[0],
    score: Math.max(0, Math.floor(Number(score) || 0)),
    rank: String(rank || 'C'),
    clearedAt: new Date().toISOString(),
  });
  rankings.sort((a, b) => b.score - a.score || a.clearedAt.localeCompare(b.clearedAt));
  const topTen = rankings.slice(0, 10);
  const temporaryPath = rankingsPath + '.tmp';
  await fs.writeFile(temporaryPath, JSON.stringify(topTen, null, 2) + '\n', 'utf8');
  await fs.rename(temporaryPath, rankingsPath);
  return topTen;
}
