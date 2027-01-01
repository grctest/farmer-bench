/** Advanced reproduction: timed AI, embryo transfer and night resolution. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advancedReproductionAlerts,
  advanceReproductionNight,
  EMBRYO_TRANSFER_COST_CENTS_BY_SPECIES,
  embryoTransferCostCents,
  isSyncProtocolId,
  reproductionReadiness,
  scheduleSyncProtocol,
  syncProtocolCatalogue,
  syncProtocolCostCents,
  transferEmbryo,
} from '../../../src/farmbench/engine/advanced-reproduction.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  advanceHerdGestation,
  defaultCullPriceCentsPerHead,
} from '../../../src/farmbench/engine/livestock-breeding.ts';
import { advanceHerdDetail } from '../../../src/farmbench/engine/livestock-detail-tick.ts';
import { syncProtocolConception } from '../../../src/farmbench/engine/livestock-genetics.ts';
import { SEMEN_FEES_CENTS } from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { enterpriseAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { advancedReproductionToolEntries } from '../../../src/farmbench/tools/registry/advanced-reproduction.ts';

const catalog = await loadCatalogBundle();
const HERD = 'H-001';
const SEED = 'repro-tests';

function base(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === HERD
        ? {
            ...herd,
            speciesId: 'dairy_cow',
            daysSinceBirth: 500,
            housingId: 'HSG-REPRO',
          }
        : herd,
    ),
    housings: [
      {
        id: 'HSG-REPRO',
        kind: 'freestall',
        capacityHead: 200,
        condition: 80,
      },
    ],
  };
}

// @lat: [[unit-engine#Advanced reproduction]]
describe('advanced reproduction', () => {
  test('sync protocol ids are a closed vocabulary', () => {
    expect(isSyncProtocolId('ovsynch')).toBe(true);
    expect(isSyncProtocolId('dragon')).toBe(false);
  });

  test('scheduling is species-gated, paid and bounded', () => {
    const state = buildStartingState(catalog);
    expect(scheduleSyncProtocol(state, HERD, 'ovsynch', state.clock)).toEqual({
      ok: false,
      code: 'WRONG_SPECIES',
    });
    const ready = base();
    const cashBefore = ready.finance.cashCents;
    const scheduled = scheduleSyncProtocol(ready, HERD, 'ovsynch', ready.clock);
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    expect(scheduled.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(
      scheduled.state.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols,
    ).toHaveLength(1);
    expect(
      scheduleSyncProtocol(scheduled.state, HERD, 'ovsynch', ready.clock),
    ).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
    expect(() => assertStateInvariants(scheduled.state)).not.toThrow();
  });

  test('scheduling respects the same readiness floor as the breed action', () => {
    const young = {
      ...base(),
      livestock: base().livestock.map((herd) =>
        herd.id === HERD
          ? { ...herd, daysSinceBirth: 10, conditionScore: 1 }
          : herd,
      ),
    };
    expect(
      scheduleSyncProtocol(young, HERD, 'ovsynch', young.clock),
    ).toMatchObject({
      ok: false,
      code: 'BREEDING_NOT_READY',
      data: {
        failed: 'age',
        ageDays: 10,
        required: { minAgeDays: 450, minConditionScore: 2.5, open: true },
      },
    });
    const bred = {
      ...base(),
      livestock: base().livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              breeding: {
                status: 'bred' as const,
                daysBred: 10,
                species: 'cow' as const,
              },
            }
          : herd,
      ),
    };
    expect(
      scheduleSyncProtocol(bred, HERD, 'ovsynch', bred.clock),
    ).toMatchObject({
      ok: false,
      code: 'BREEDING_NOT_READY',
      data: { failed: 'open' },
    });
  });

  test('timed AI ordinals cross crop-year boundaries with stable field-year ids', () => {
    const ready = base();
    const late = {
      ...ready,
      clock: { ...ready.clock, yearIndex: 0, day: 360 },
    };
    const scheduled = scheduleSyncProtocol(late, HERD, 'ovsynch', late.clock);
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const protocol = scheduled.state.livestock.find((h) => h.id === HERD)
      ?.advancedReproduction?.protocols[0];
    expect(protocol?.aiYearIndex).toBe(1);
    expect(protocol?.aiDay).toBe(5);
    expect(protocol?.id).toBe(`SYNC-${HERD}-Y0-1`);

    const early = scheduleSyncProtocol(ready, HERD, 'ovsynch', ready.clock);
    expect(early.ok).toBe(true);
    if (!early.ok) throw new TypeError('schedule failed');
    expect(
      early.state.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols[0]?.id,
    ).toBe(protocol?.id);

    const before = advanceReproductionNight(
      scheduled.state,
      { ...scheduled.state.clock, yearIndex: 1, day: 4 },
      SEED,
    );
    expect(
      before.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols[0]?.completed,
    ).toBe(false);
    const after = advanceReproductionNight(
      before,
      { ...before.clock, yearIndex: 1, day: 5 },
      SEED,
    );
    expect(
      after.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols[0]?.completed,
    ).toBe(true);
  });

  test('timed AI resolves exactly once at Night', () => {
    const scheduled = scheduleSyncProtocol(
      base(),
      HERD,
      'ovsynch',
      base().clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const clock = { ...scheduled.state.clock, day: 20 };
    const due = { ...scheduled.state, clock };
    expect(advancedReproductionAlerts(due)).toHaveLength(1);
    expect(
      buildObservation(due).alerts.some((a) => a.id.startsWith('repro:')),
    ).toBe(true);
    const after = advanceReproductionNight(due, clock, SEED);
    const again = advanceReproductionNight(after, clock, SEED);
    const protocol = again.livestock.find((h) => h.id === HERD)
      ?.advancedReproduction?.protocols[0];
    expect(protocol?.completed).toBe(true);
    expect(advancedReproductionAlerts(again)).toHaveLength(0);
    expect(
      again.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols[0],
    ).toEqual(protocol);
  });

  test('embryo transfer requires a compatible recipient and is seeded', () => {
    const state = base();
    const donor = state.livestock[0];
    if (donor === undefined) throw new TypeError('no donor');
    const withRecipient: FarmState = {
      ...state,
      livestock: [
        ...state.livestock,
        (() => {
          const recipient: Record<string, unknown> = { ...donor, id: 'H-002' };
          delete recipient['advancedReproduction'];
          delete recipient['breeding'];
          return recipient as unknown as typeof donor;
        })(),
      ],
    };
    expect(
      transferEmbryo(withRecipient, HERD, 'W-owner', withRecipient.clock, SEED),
    ).toEqual({
      ok: false,
      code: 'UNKNOWN_HERD',
    });
    const done = transferEmbryo(
      withRecipient,
      HERD,
      'H-002',
      withRecipient.clock,
      SEED,
    );
    expect(done.ok).toBe(true);
    if (!done.ok) throw new TypeError('transfer failed');
    const recipient = done.state.livestock.find((h) => h.id === 'H-002');
    expect(recipient?.advancedReproduction?.transfers).toHaveLength(1);
    expect(() => assertStateInvariants(done.state)).not.toThrow();
  });

  test('invariants reject malformed protocols', () => {
    const scheduled = scheduleSyncProtocol(
      base(),
      HERD,
      'ovsynch',
      base().clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const invalid = {
      ...scheduled.state,
      livestock: scheduled.state.livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              advancedReproduction: {
                protocols: [
                  {
                    ...herd.advancedReproduction?.protocols[0],
                    protocolId: 'dragon',
                  },
                ],
                transfers: [],
              },
            }
          : herd,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('reproduction tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'repro-tools' });
    const session = createSession(run);
    const status = await invokeTool(
      session,
      'get_advanced_reproduction_status',
      {},
    );
    expect(status.code).toBe('OK');
    // An unknown herd is a specific refusal, and a scoped read pages.
    const unknown = await invokeTool(
      session,
      'get_advanced_reproduction_status',
      { herdId: 'NO-SUCH' },
    );
    expect(unknown.code).toBe('NOT_FOUND');
    expect(unknown.data).toMatchObject({
      herdId: 'NO-SUCH',
      rawCode: 'UNKNOWN_ID',
    });
    const scoped = await invokeTool(
      session,
      'get_advanced_reproduction_status',
      { herdId: HERD, limit: 1 },
    );
    expect(scoped.code).toBe('OK');
    const scopedData = scoped.data as {
      herds: readonly { herdId: string }[];
      total: number;
      cursor: number;
      limit: number;
      nextCursor: number | null;
    };
    expect(scopedData.limit).toBe(1);
    expect(scopedData.cursor).toBe(0);
    expect(scopedData.herds.every((row) => row.herdId === HERD)).toBe(true);
    expect(scopedData.nextCursor).toBe(scopedData.total > 1 ? 1 : null);
    const bad = await invokeTool(session, 'schedule_sync_protocol', {
      herdId: HERD,
      protocolId: 'dragon',
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });
  test('cosynch alias is accepted and the status tool publishes the protocol catalogue', async () => {
    expect(isSyncProtocolId('cosynch')).toBe(true);
    const scheduled = scheduleSyncProtocol(
      base(),
      HERD,
      'cosynch',
      base().clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    expect(
      scheduled.state.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols[0]?.protocolId,
    ).toBe('co_synch');
    const catalogue = syncProtocolCatalogue();
    expect(catalogue.map((entry) => entry.protocolId).sort()).toEqual([
      'co_synch',
      'ovsynch',
      'presynch',
    ]);
    expect(
      catalogue.find((entry) => entry.protocolId === 'co_synch')?.aliases,
    ).toContain('cosynch');
    const run = await createRun({ seed: 'repro-catalogue' });
    const session = createSession(run);
    const status = await invokeTool(
      session,
      'get_advanced_reproduction_status',
      {},
    );
    expect(status.code).toBe('OK');
    const data = status.data as {
      protocols: readonly {
        protocolId: string;
        daysToAi: number;
        costCents: number;
        efficacy: number;
      }[];
    };
    expect(data.protocols.map((entry) => entry.protocolId).sort()).toEqual([
      'co_synch',
      'ovsynch',
      'presynch',
    ]);
    for (const entry of data.protocols) {
      expect(entry.daysToAi).toBeGreaterThan(0);
      expect(entry.costCents).toBeGreaterThan(0);
      expect(entry.efficacy).toBeGreaterThanOrEqual(1);
    }
  });

  test('timed AI persists and applies sire, semen SKU and nitrogen selection', () => {
    const ready = base();
    const cashBefore = ready.finance.cashCents;
    const scheduled = scheduleSyncProtocol(
      ready,
      HERD,
      'presynch',
      ready.clock,
      {
        sireId: 'S-01',
        semenSku: 'premium',
        nitrogenTankLevelPct: 100,
      },
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const record = scheduled.state.livestock.find((h) => h.id === HERD)
      ?.advancedReproduction?.protocols[0];
    expect(record?.sireId).toBe('S-01');
    expect(record?.semenSku).toBe('premium');
    expect(record?.nitrogenTankLevelPct).toBe(100);
    expect(cashBefore - scheduled.state.finance.cashCents).toBe(
      26_000 + SEMEN_FEES_CENTS.premium,
    );
    // Premium raises the chance; bargain lowers it; a dead tank hampers it.
    const premium = syncProtocolConception({
      args: {},
      insemination: { semenSku: 'premium' },
    }).probability;
    const standard = syncProtocolConception({
      args: {},
      insemination: { semenSku: 'standard' },
    }).probability;
    const bargain = syncProtocolConception({
      args: {},
      insemination: { semenSku: 'bargain' },
    }).probability;
    expect(premium).toBeGreaterThan(standard);
    expect(standard).toBeGreaterThan(bargain);
    expect(
      syncProtocolConception({
        args: {},
        insemination: { nitrogenTankLevelPct: 0 },
      }).probability,
    ).toBeLessThan(
      syncProtocolConception({
        args: {},
        insemination: { nitrogenTankLevelPct: 100 },
      }).probability,
    );
    // Find a seed where the premium protocol conceives and confirm the
    // breeding inputs persisted by the Night resolver.
    let bredState: FarmState | undefined;
    for (let index = 0; index < 200; index += 1) {
      const seed = `sire-${index}`;
      const clock = { ...scheduled.state.clock, day: 20 };
      const after = advanceReproductionNight(
        { ...scheduled.state, clock },
        clock,
        seed,
      );
      if (
        after.livestock.find((h) => h.id === HERD)?.breeding?.status === 'bred'
      ) {
        bredState = after;
        break;
      }
    }
    expect(bredState).toBeDefined();
    if (bredState === undefined) return;
    const herd = bredState.livestock.find((h) => h.id === HERD);
    expect(herd?.breedingInputs?.sireId).toBe('S-01');
    expect(herd?.breedingInputs?.semenSku).toBe('premium');
    expect(herd?.breedingInputs?.nitrogenTankLevelPct).toBe(100);
  });

  test('embryo-transfer donor genetics reach the live detail birth path', () => {
    const state = base();
    const recipient = (() => {
      const copy = {
        ...state.livestock[0],
        id: 'H-002',
      } as Record<string, unknown>;
      delete copy['breeding'];
      delete copy['advancedReproduction'];
      delete copy['individuals'];
      delete copy['cohorts'];
      delete copy['breedingInputs'];
      delete copy['embryoDonorGenetics'];
      return copy as unknown as FarmState['livestock'][number];
    })();
    const herdAtBirth = {
      ...recipient,
      head: 2,
      breeding: {
        status: 'open' as const,
        daysBred: 0,
        species: 'cow' as const,
      },
    };
    const advanced = advanceHerdDetail(herdAtBirth, state.genetics, {
      seed: 'et-donor-birth',
      yearIndex: 0,
      day: 20,
      phase: 'night',
      night: true,
      detail: 'individual',
      diseaseActive: false,
      newInfection: false,
      birthGain: 1,
      deaths: 0,
      donorGenetics: {
        herdId: HERD,
        epds: { birth_weight: 6, weaning_weight: 30 },
        inbreedingPct: 2.5,
      },
    });
    const record = advanced.genetics?.records.find(
      (candidate) => candidate.herdId === 'H-002',
    );
    expect(record?.damId).toBe(HERD);
    expect(record?.inbreedingCoefficient).toBe(2.5);
    expect(record?.epds).toEqual({ birth_weight: 6, weaning_weight: 30 });
    // The gestation step clears the donor stamp once consumed.
    const calving = advanceHerdGestation(
      {
        ...herdAtBirth,
        breeding: { status: 'bred', daysBred: 282, species: 'cow' },
        embryoDonorGenetics: {
          herdId: HERD,
          epds: { birth_weight: 6, weaning_weight: 30 },
          inbreedingPct: 2.5,
        },
      },
      'night',
      { seed: 'et-donor-birth', yearIndex: 0, day: 20, tMaxC: 20, rhPct: 50 },
    );
    expect(calving.embryoDonorGenetics).toBeUndefined();
  });

  test('embryo transfers prune capped history, record the donor and gate donor readiness', () => {
    const baseState = base();
    const donor = baseState.livestock[0];
    if (donor === undefined) throw new TypeError('no donor');
    const recipient = (() => {
      const copy = { ...donor, id: 'H-002' } as Record<string, unknown>;
      delete copy['advancedReproduction'];
      delete copy['breeding'];
      delete copy['individuals'];
      delete copy['cohorts'];
      delete copy['breedingInputs'];
      return copy as unknown as FarmState['livestock'][number];
    })();
    let state: FarmState = {
      ...baseState,
      livestock: [donor, recipient],
    };
    for (let index = 0; index < 9; index += 1) {
      state = {
        ...state,
        clock: { ...state.clock, day: index + 1, ticks: index * 4 },
        livestock: state.livestock.map((herd) =>
          herd.id === 'H-002'
            ? {
                ...herd,
                breeding: { status: 'open', daysBred: 0, species: 'cow' },
              }
            : herd,
        ),
      };
      const result = transferEmbryo(
        state,
        HERD,
        'H-002',
        state.clock,
        `et-${index}`,
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      state = result.state;
    }
    const donorAfter = state.livestock.find((herd) => herd.id === HERD);
    const recipientAfter = state.livestock.find((herd) => herd.id === 'H-002');
    expect(recipientAfter?.advancedReproduction?.transfers).toHaveLength(8);
    expect(donorAfter?.advancedReproduction?.transfers).toHaveLength(8);
    expect(() => assertStateInvariants(state)).not.toThrow();
    // A thin donor is refused with the failing condition named.
    const thinDonor: FarmState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === HERD
          ? { ...herd, conditionScore: 1 }
          : herd.id === 'H-002'
            ? {
                ...herd,
                breeding: { status: 'open', daysBred: 0, species: 'cow' },
              }
            : herd,
      ),
    };
    const refused = transferEmbryo(
      thinDonor,
      HERD,
      'H-002',
      thinDonor.clock,
      'et-thin',
    );
    expect(refused.ok).toBe(false);
    if (!refused.ok) {
      expect(refused.code).toBe('BREEDING_NOT_READY');
      expect(refused.data).toMatchObject({
        role: 'donor',
        failed: 'condition',
      });
    }
    // The invariant sweep protects the cap and transfer-id uniqueness.
    const overCap = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === 'H-002'
          ? {
              ...herd,
              advancedReproduction: {
                protocols: [],
                transfers: Array.from({ length: 9 }, (_, index) => ({
                  id: `ET-0-1-${index}`,
                  donorHerdId: HERD,
                  recipientHerdId: 'H-002',
                  yearIndex: 0,
                  day: 1,
                  succeeded: false,
                })),
              },
            }
          : herd,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(overCap)).toThrow();
    const duplicate = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === 'H-002'
          ? {
              ...herd,
              advancedReproduction: {
                protocols: [],
                transfers: [
                  {
                    id: 'ET-0-1-H-002-1',
                    donorHerdId: HERD,
                    recipientHerdId: 'H-002',
                    yearIndex: 0,
                    day: 1,
                    succeeded: false,
                  },
                  {
                    id: 'ET-0-1-H-002-1',
                    donorHerdId: HERD,
                    recipientHerdId: 'H-002',
                    yearIndex: 0,
                    day: 1,
                    succeeded: false,
                  },
                ],
              },
            }
          : herd,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(duplicate)).toThrow();
  });

  test('status lists breedable herd readiness and failed protocols raise recoverable alerts', () => {
    const state = base();
    const cow = state.livestock[0];
    if (cow === undefined) throw new TypeError('no cow');
    const fresh = {
      ...state,
      livestock: [
        ...state.livestock,
        {
          ...cow,
          id: 'H-READY',
          advancedReproduction: undefined,
          breeding: undefined,
          individuals: undefined,
          cohorts: undefined,
        },
      ],
    };
    const readyHerd = fresh.livestock[1];
    expect(readyHerd).toBeDefined();
    if (readyHerd !== undefined) {
      expect(reproductionReadiness(readyHerd)).toMatchObject({
        ready: true,
        enablingTool: 'schedule_sync_protocol',
      });
    }
    const statusTool = advancedReproductionToolEntries.find(
      (entry) => entry.tool.name === 'get_advanced_reproduction_status',
    )?.tool;
    expect(statusTool).toBeDefined();
    if (statusTool === undefined) return;
    const status = statusTool.invoke(fresh, {});
    expect(status.code).toBe('OK');
    const data = status.data as {
      herds: readonly {
        herdId: string;
        readiness: { ready: boolean; enablingTool: string | null };
      }[];
    };
    const readyRow = data.herds.find((row) => row.herdId === 'H-READY');
    expect(readyRow?.readiness).toMatchObject({
      ready: true,
      enablingTool: 'schedule_sync_protocol',
    });
    // Thin cow refuses with the failing condition named.
    const thin = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === HERD ? { ...herd, conditionScore: 1 } : herd,
      ),
    };
    const refusal = scheduleSyncProtocol(thin, HERD, 'ovsynch', thin.clock);
    expect(refusal.ok).toBe(false);
    if (!refusal.ok) {
      expect(refusal.code).toBe('BREEDING_NOT_READY');
      expect(refusal.data).toMatchObject({ failed: 'condition' });
    }
    // A completed failed protocol raises a recovery alert.
    const failedState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              advancedReproduction: {
                protocols: [
                  {
                    id: 'SYNC-H-001-Y0-1',
                    protocolId: 'ovsynch',
                    startedYearIndex: 0,
                    startedDay: 1,
                    aiYearIndex: 0,
                    aiDay: 11,
                    completed: true,
                    succeeded: false,
                  },
                ],
                transfers: [],
              },
            }
          : herd,
      ),
    };
    const alerts = advancedReproductionAlerts(failedState);
    expect(alerts.some((alert) => alert.id.startsWith('repro:failed:'))).toBe(
      true,
    );
    expect(
      alerts.find((alert) => alert.id.startsWith('repro:failed:'))
        ?.enablingTool,
    ).toBe('schedule_sync_protocol');
    expect(advancedReproductionAlerts(state)).toHaveLength(0);
  });

  test('ET forecast rows carry the recipient herd id and calving alerts name it', () => {
    const baseState = base();
    const donor = baseState.livestock[0];
    if (donor === undefined) throw new TypeError('no donor');
    const recipient = (() => {
      const copy = { ...donor, id: 'H-002' } as Record<string, unknown>;
      delete copy['advancedReproduction'];
      delete copy['breeding'];
      delete copy['individuals'];
      delete copy['cohorts'];
      delete copy['breedingInputs'];
      return copy as unknown as FarmState['livestock'][number];
    })();
    const state: FarmState = {
      ...baseState,
      livestock: [donor, recipient],
    };
    let success: FarmState | undefined;
    for (let index = 0; index < 50; index += 1) {
      const result = transferEmbryo(
        state,
        HERD,
        'H-002',
        { ...state.clock, day: 5 },
        `et-forecast-${index}`,
      );
      if (
        result.ok &&
        result.state.scheduled.some((item) =>
          item.id.startsWith('BREED-ET-H-002-'),
        )
      ) {
        success = result.state;
        break;
      }
    }
    expect(success).toBeDefined();
    if (success === undefined) return;
    const row = success.scheduled.find((item) =>
      item.id.startsWith('BREED-ET-H-002-'),
    );
    expect(row?.sourceHerdId).toBe('H-002');
    const due = {
      ...success,
      clock: {
        ...success.clock,
        day: row?.dueDay ?? 1,
        yearIndex: row?.dueYearIndex ?? 0,
        ticks:
          ((row?.dueYearIndex ?? 0) * 365 + (row?.dueDay ?? 1) - 1) * 4 + 1,
      },
    };
    const alerts = enterpriseAlerts(due);
    const calving = alerts.find((alert) =>
      alert.id.startsWith('calving:BREED-ET-H-002-'),
    );
    expect(calving?.message).toContain('H-002');
  });

  test('reproduction schemas require identifiers and reject unrelated keys', async () => {
    const run = await createRun({ seed: 'repro-validation' });
    const session = createSession(run);
    const empty = await invokeTool(session, 'schedule_sync_protocol', {});
    expect(empty.code).toBe('VALIDATION_ERROR');
    const wrongKey = await invokeTool(session, 'transfer_embryo', {
      donorHerdId: HERD,
      recipientHerdId: 'H-002',
      protocol_id: 'ovsynch',
    });
    expect(wrongKey.code).toBe('VALIDATION_ERROR');
    const validAlias = await invokeTool(session, 'schedule_sync_protocol', {
      herd_id: HERD,
      protocol_id: 'dragon',
    });
    expect(validAlias.code).toBe('UNKNOWN_PRODUCT');
  });

  test('protocol description publishes 7/10/14-day resolution instead of next-Night', () => {
    const tool = advancedReproductionToolEntries.find(
      (entry) => entry.tool.name === 'schedule_sync_protocol',
    )?.tool;
    expect(tool?.description).toContain('7/10/14');
    expect(tool?.description.toLowerCase()).not.toContain('next night');
  });

  test('published fees make one cow or ewe ET and sheep timed AI expectancy positive', () => {
    const cowCull = defaultCullPriceCentsPerHead({ speciesId: 'dairy_cow' });
    const eweCull = defaultCullPriceCentsPerHead({ speciesId: 'sheep' });
    const baseChance = 0.68 * 1.05;
    expect(
      baseChance * cowCull -
        syncProtocolCostCents('presynch', 'cow') -
        SEMEN_FEES_CENTS.standard,
    ).toBeGreaterThan(0);
    expect(
      baseChance * eweCull -
        syncProtocolCostCents('presynch', 'ewe') -
        SEMEN_FEES_CENTS.standard,
    ).toBeGreaterThan(0);
    expect(0.5 * cowCull - embryoTransferCostCents('cow')).toBeGreaterThan(0);
    expect(0.5 * eweCull - embryoTransferCostCents('ewe')).toBeGreaterThan(0);
    expect(EMBRYO_TRANSFER_COST_CENTS_BY_SPECIES.ewe).toBeLessThan(
      EMBRYO_TRANSFER_COST_CENTS_BY_SPECIES.cow,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(scheduleSyncProtocol).not.toBeAny();
expectTypeOf(advanceReproductionNight).not.toBeAny();
expectTypeOf(transferEmbryo).not.toBeAny();
