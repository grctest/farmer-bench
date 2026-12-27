import { describe, expect, test } from 'bun:test';
import { adviceQuestionFit } from '../../src/farmbench/engine/info-network.ts';

describe('advisor question fit', () => {
  test('scores a source against the question class', () => {
    expect(adviceQuestionFit('paid_weather_service', 'storm')).toBe('fit');
    expect(adviceQuestionFit('market_analyst', 'supply_shock')).toBe('fit');
    expect(adviceQuestionFit('neighbour_coffee', 'price')).toBe('partial');
    expect(adviceQuestionFit('equipment_dealer', 'price')).toBe('off-topic');
  });

  test('returns unknown for a topic with no published class', () => {
    expect(adviceQuestionFit('extension_bulletin', 'unheard_topic')).toBe(
      'unknown',
    );
  });
});
