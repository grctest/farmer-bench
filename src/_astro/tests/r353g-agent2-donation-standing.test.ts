/** Round-353g agent-2 sweep: donation causes say the standing gain is not added to the score. */
import { describe, expect, test } from 'bun:test';
import { counterpartyCauses } from '../src/game/counterparty-plan.ts';

const community = {
  standing: { complaintChain: [] },
  neighbours: [
    {
      id: 'C-1',
      donationHistory: [{ day: 3, standingGain: 4, amountCents: 5000 }],
    },
  ],
  reputation: [],
};

describe('donation standing causes', () => {
  test('labels a donation as standing only and not added to the score', () => {
    const causes = counterpartyCauses(community, 'C-1');
    const donation = causes.find((cause) => cause.source === 'donation');
    expect(donation?.delta).toBe(4);
    expect(donation?.detail).toBe(
      '$50.00 · standing only, not added to the score',
    );
  });
});
