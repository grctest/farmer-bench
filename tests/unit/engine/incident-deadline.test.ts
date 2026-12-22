/** F16-14: an incident alert publishes a year-crossing deadline as year/day. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  INCIDENT_PLAYBOOKS,
  incidentAlerts,
} from '../../../src/farmbench/engine/emergency-response.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#pest and disease epidemiology]]
const catalog = await loadCatalogBundle();

describe('F16-14 incident deadline coordinate', () => {
  test('a deadline past day 365 is reported in the next year', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      extendedSystems: {
        ...(base.extendedSystems ?? {}),
        incidents: [
          {
            id: 'INC-1',
            kind: 'hail',
            status: 'open',
            openedYearIndex: 0,
            openedDay: 360,
            actions: [],
          },
        ],
      },
    } as unknown as FarmState;
    const alert = incidentAlerts(state).find(
      (candidate) => candidate.id === 'incident:INC-1',
    );
    expect(alert).toBeDefined();
    const absolute =
      base.clock.yearIndex * 0 + 360 + INCIDENT_PLAYBOOKS.hail.deadlineDays;
    expect(alert?.deadlineYearIndex).toBe(Math.floor((absolute - 1) / 365));
    expect(alert?.deadlineDay).toBe(((absolute - 1) % 365) + 1);
    expect(alert?.deadlineDay).toBeLessThanOrEqual(365);
  });
});
