import { describe, expect, test } from 'bun:test';
import { layoutFields } from '../src/game/map-layout.ts';

const bounds = { x: 0, y: 0, width: 100, height: 60 };

describe('farm map layout', () => {
  test('returns nothing for an empty farm', () => {
    expect(layoutFields([], bounds)).toEqual([]);
  });

  test('gives one field the whole plot', () => {
    const [rect] = layoutFields([{ id: 'F-001', label: 'F-001' }], bounds, 0);
    expect(rect?.x).toBe(0);
    expect(rect?.y).toBe(0);
    expect(rect?.width).toBeCloseTo(100);
    expect(rect?.height).toBeCloseTo(60);
  });

  test('keeps every rectangle inside the plot', () => {
    const rects = layoutFields(
      [
        { id: 'F-001', label: 'F-001', acres: 40 },
        { id: 'F-002', label: 'F-002', acres: 10 },
        { id: 'F-003', label: 'F-003', acres: 5 },
      ],
      bounds,
    );
    for (const rect of rects) {
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(100);
      expect(rect.y + rect.height).toBeLessThanOrEqual(60);
    }
  });

  test('does not overlap', () => {
    const rects = layoutFields(
      [
        { id: 'F-001', label: 'F-001', acres: 40 },
        { id: 'F-002', label: 'F-002', acres: 10 },
        { id: 'F-003', label: 'F-003', acres: 5 },
        { id: 'F-004', label: 'F-004', acres: 25 },
      ],
      bounds,
    );
    for (let left = 0; left < rects.length; left += 1) {
      for (let right = left + 1; right < rects.length; right += 1) {
        const a = rects[left];
        const b = rects[right];
        if (a === undefined || b === undefined) continue;
        const overlapX =
          Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const overlapY =
          Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        expect(overlapX <= 0 || overlapY <= 0).toBe(true);
      }
    }
  });

  test('scales area with acreage', () => {
    const rects = layoutFields(
      [
        { id: 'big', label: 'big', acres: 80 },
        { id: 'small', label: 'small', acres: 20 },
      ],
      bounds,
      0,
    );
    const big = rects.find((rect) => rect.id === 'big');
    const small = rects.find((rect) => rect.id === 'small');
    expect(big).toBeDefined();
    expect(small).toBeDefined();
    if (big === undefined || small === undefined) return;
    expect(big.width * big.height).toBeGreaterThan(small.width * small.height);
  });
});
