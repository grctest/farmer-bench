import { describe, expect, test } from 'bun:test';
import type { Achievement } from '../src/game/achievements.ts';
import {
  barnTint,
  cosmeticFor,
  currentTitle,
  earnedCosmetics,
  STARTING_TITLE,
} from '../src/game/cosmetics.ts';

function achievement(id: string, earned = true): Achievement {
  return { id, label: id, hint: id, earned };
}

describe('cosmetics', () => {
  test('maps known achievements to a reward and ignores unknown ids', () => {
    expect(cosmeticFor('harvest')?.title).toBe('Harvester');
    expect(cosmeticFor('not-a-milestone')).toBeUndefined();
  });

  test('lists only earned rewards', () => {
    const rewards = earnedCosmetics([
      achievement('plant'),
      achievement('harvest', false),
    ]);
    expect(rewards.map((entry) => entry.achievementId)).toEqual(['plant']);
  });

  test('shows the highest earned title in ladder order', () => {
    expect(currentTitle([])).toBe(STARTING_TITLE);
    expect(currentTitle([achievement('plant')])).toBe('Seed Sower');
    expect(
      currentTitle([achievement('week'), achievement('plant')]),
    ).toBe('Steadfast');
  });

  test('warms the barn as deeds accumulate', () => {
    const base = barnTint([]);
    expect(barnTint([achievement('sale')])).not.toBe(base);
    expect(barnTint([achievement('week')])).not.toBe(
      barnTint([achievement('sale')]),
    );
  });
});
