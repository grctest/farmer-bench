/** Round-45c agent-2 sweep: desk-level observe-views projections. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { automationStatusSlice } from '../../src/_astro/src/game/automation-plan.ts';
import { elevatorView } from '../../src/_elysia/app/src/sessions/observation.ts';

const catalog = await loadCatalogBundle();

describe('automation purchase-gate catalog', () => {
  test('publishes per-kind capital, upkeep, load and minimum scale', () => {
    const observation = buildObservation(buildStartingState(catalog), {});
    const automation = (
      observation.infrastructure as {
        automation?: {
          maxAssets?: number;
          catalog?: readonly {
            kind: string;
            capitalCents: number;
            powerKw: number;
            minScale?: number;
            scaleBasis?: string;
          }[];
        };
      }
    ).automation;
    expect(automation?.maxAssets).toBe(20);
    const feeder = automation?.catalog?.find((row) => row.kind === 'auto_feeder');
    expect(feeder?.capitalCents).toBe(2_500_000);
    expect(feeder?.powerKw).toBe(3);
    expect(feeder?.minScale).toBe(40);
    expect(feeder?.scaleBasis).toBe('head');

    const slice = automationStatusSlice(automation);
    expect(slice.catalog?.length).toBe(automation?.catalog?.length);
    expect(slice.catalog?.[0]?.label).toBeTruthy();
  });
});

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r45c',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 10,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('elevator queue wait projection', () => {
  test('forwards the per-slot wait days/hours and the top-level wait through the desk', () => {
    const view = elevatorView({
      slots: [
        {
          slotId: 'SLOT-1',
          elevatorId: 'EL-1',
          day: 12,
          capacityUnits: 10_000,
          bookedUnits: 2_000,
          farmBookedUnits: 0,
          availableUnits: 8_000,
          ownerId: 'farm',
          queueWaitDays: 2,
          queueWaitHours: 20,
        },
      ],
      capacityUnits: 10_000,
      bookedUnits: 2_000,
      queueDays: 2,
      queueWaitDays: 2,
      queueWaitHours: 20,
      operatingHoursPerDay: 10,
      deliverySlots: ['morning', 'afternoon'],
    });
    expect(view?.queueWaitDays).toBe(2);
    expect(view?.queueWaitHours).toBe(20);
    expect(view?.slots[0]?.queueWaitDays).toBe(2);
    expect(view?.slots[0]?.queueWaitHours).toBe(20);
  });

  test('keeps an explicit null wait distinct from an absent value', () => {
    const view = elevatorView({
      slots: [],
      queueDays: 0,
      queueWaitDays: null,
      queueWaitHours: null,
    });
    expect(view?.queueWaitDays).toBeNull();
    expect(view?.queueWaitHours).toBeNull();
  });
});
