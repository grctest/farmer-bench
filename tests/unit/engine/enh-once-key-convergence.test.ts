/**
 * Once-key convergence replays: a settlement guarded by a bespoke persisted
 * marker must not post twice when the surrounding state is re-processed. The
 * ledger once-key is the authority; markers are observation mirrors.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { settleAgronomyCharges } from '../../../src/farmbench/engine/agronomy-charges.ts';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import { createLedgerState } from '../../../src/farmbench/engine/ledger.ts';
import { postEvasionFine } from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-once-key-convergence]]
const catalog = await loadCatalogBundle();

describe('once-key convergence', () => {
  test('a burst-irrigation repair posts once when settlement re-runs', () => {
    const clock = initialClock();
    const ledger = createLedgerState();
    const first = settleAgronomyCharges({
      ledger,
      completedClock: clock,
      burstRepairs: [{ fieldId: 'F-001', repairCostCents: 12_500 }],
      weedCharges: [],
    });
    expect(first.totalChargeCents).toBe(12_500);
    expect(first.ledger.postings).toHaveLength(1);

    const replay = settleAgronomyCharges({
      ledger: first.ledger,
      completedClock: clock,
      burstRepairs: [{ fieldId: 'F-001', repairCostCents: 12_500 }],
      weedCharges: [],
    });
    expect(replay.totalChargeCents).toBe(0);
    expect(replay.ledger.postings).toHaveLength(1);
  });

  test('a burst-irrigation repair is keyed per field and year', () => {
    const clock = initialClock();
    const ledger = createLedgerState();
    const year0 = settleAgronomyCharges({
      ledger,
      completedClock: clock,
      burstRepairs: [{ fieldId: 'F-001', repairCostCents: 10_000 }],
      weedCharges: [],
    });
    const nextYear = settleAgronomyCharges({
      ledger: year0.ledger,
      completedClock: {
        ...clock,
        yearIndex: clock.yearIndex + 1,
        ticks: clock.ticks + 365 * 4,
      },
      burstRepairs: [{ fieldId: 'F-001', repairCostCents: 10_000 }],
      weedCharges: [],
    });
    expect(nextYear.totalChargeCents).toBe(10_000);
    expect(nextYear.ledger.postings).toHaveLength(2);
  });

  test('an evasion fine posts once per movement and heals its marker', () => {
    const state = buildStartingState(catalog);
    const evasion = {
      movementId: 'MOVE-REPLAY-1',
      pathogen: 'Johnes',
      reason: 'unreported',
    } as unknown as Parameters<typeof postEvasionFine>[1];
    const first = postEvasionFine(state, evasion);
    expect(first.posted).toBe(true);
    expect(first.fineCents).toBeGreaterThan(0);
    const replay = postEvasionFine(first.state, evasion);
    expect(replay.posted).toBe(false);
    expect(replay.fineCents).toBe(0);
    expect(replay.state.finance.cashCents).toBe(first.state.finance.cashCents);
    // A dropped observation marker is healed from the ledger, not re-posted.
    const droppedMarker: FarmState = {
      ...first.state,
      extendedSystems: {
        ...first.state.extendedSystems,
        livestockEvasionFines: {},
      },
    };
    const healed = postEvasionFine(droppedMarker, evasion);
    expect(healed.posted).toBe(false);
    expect(
      healed.state.extendedSystems?.livestockEvasionFines?.[
        'MOVE-REPLAY-1'
      ],
    ).toBe(true);
  });
});
