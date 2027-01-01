/** Agent-readiness v6 acreage-report and spot-check farmer regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  FSA_ELECTION_WINDOWS,
  fsaElectionDeadlineFor,
  fsaElectionWindowOpen,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { fsaPaymentReadout } from '../../../src/farmbench/engine/fsa.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  namedDeadlines,
  noticeEnablingTool,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  acreageReportKey,
  arcBaseHistoryKey,
  FSA_ACREAGE_SPOT_TOLERANCE_PCT,
  fsaDocumentClosureReady,
  postFsaArcPlc,
  programDocsClosedKey,
  programDocumentClosure,
  recordArcBenchmark,
  validateArcBenchmarkAgainstState,
} from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-acreage-report-spot-check';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

/**
 * F-01: caller-supplied ARC benchmark prices are bracketed by the calibrated
 * reference, and an over-band stored fund is withheld at settlement.
 */
describe('v6 F-01 ARC benchmark price authority', () => {
  test('rejects an out-of-band caller price at the engine and tool surface', async () => {
    expect(() =>
      recordArcBenchmark({
        crop: 'corn',
        yieldsBuPerAcre: [180, 180, 180],
        priceCentsPerBu: 100_000,
        latestYearIndex: 2,
      }),
    ).toThrow(/outside 25% of reference/);

    const run = await createRun({ seed: SEED });
    const rejected = invoke('record_arc_benchmark', run.state, {
      crop: 'corn',
      yields: [180, 180, 180],
      priceCentsPerBu: 100_000,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(rejected.state).toBe(run.state);

    const accepted = invoke('record_arc_benchmark', run.state, {
      crop: 'corn',
      yields: [180, 180, 180],
      priceCentsPerBu: 442,
    });
    expect(accepted.code).toBe('OK');
  });

  test('a pre-existing over-band fund withholds with ARC_BENCHMARK_INVALID', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 215 },
      programsState: {
        applications: [
          'arc_plc:ARC:corn',
          'fsa_election_day:0:corn:10',
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 20 }),
          'fsa_acreage_day:0:corn:10',
          programDocsClosedKey('arc_plc', 0),
          arcBaseHistoryKey('corn', 0, 180),
          arcBaseHistoryKey('corn', 1, 180),
          arcBaseHistoryKey('corn', 2, 180),
        ],
        funds: { fsa_arc_benchmark_corn: 18_000_000 },
      },
    };
    expect(validateArcBenchmarkAgainstState(state, 'corn').status).toBe(
      'invalid',
    );
    const settled = postFsaArcPlc(state, state.clock);
    expect(
      settled.notices.some((notice) => notice.code === 'ARC_BENCHMARK_INVALID'),
    ).toBe(true);
  });
});

/**
 * F-02: one election-window authority is published by every readout and the
 * live handler, with no contradicting day-30 basis label.
 */
describe('v6 F-02 FSA election window authority', () => {
  test('windows resolve to the active deadline on both sides of the year', () => {
    expect(fsaElectionDeadlineFor(10)).toBe(30);
    expect(fsaElectionDeadlineFor(220)).toBe(286);
    expect(fsaElectionWindowOpen(31)).toBe(false);
    expect(fsaElectionWindowOpen(220)).toBe(true);
    expect(FSA_ELECTION_WINDOWS).toHaveLength(2);
  });

  test('reads publish windows without a contradicting deadline basis', async () => {
    const run = await createRun({ seed: SEED });
    const obligations = invoke('get_upcoming_obligations', run.state, {
      horizonDays: 365,
    });
    const data = obligations.data as Record<string, unknown>;
    expect(data['electionWindows']).toEqual([...FSA_ELECTION_WINDOWS]);
    expect(Object.hasOwn(data, 'deadlineBasis')).toBe(false);
    expect(data['electionDeadlineDay']).toBe(fsaElectionDeadlineFor(1));

    const deadlines = namedDeadlines(
      {
        ...run.state,
        clock: { ...run.state.clock, day: 220 },
        programsState: {
          applications: ['arc_plc:PLC:corn'],
          funds: {},
        },
      },
      0,
      220,
    );
    expect(deadlines.some((item) => item.kind === 'fsa_election_basis')).toBe(
      false,
    );
    expect(deadlines.find((item) => item.kind === 'fsa_election')?.dueDay).toBe(
      286,
    );
  });

  test('apply_grant rejects outside the windows naming the closed window', async () => {
    const run = await createRun({ seed: SEED });
    const late: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 346 },
    };
    const rejected = invoke('apply_grant', late, {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn' },
    });
    expect(rejected.code).toBe('DEADLINE_PASSED');
    const data = rejected.data as Record<string, unknown>;
    expect(data['windowClosed']).toBe(true);
    expect(data['electionWindows']).toEqual([...FSA_ELECTION_WINDOWS]);
  });
});

/**
 * F-03: ARC base history may predate crop year zero, so ARC is usable in the
 * opening season.
 */
describe('v6 F-03 ARC in the opening crop year', () => {
  test('year 0 records three pre-opening yield years and validates', () => {
    const record = recordArcBenchmark({
      crop: 'corn',
      yieldsBuPerAcre: [180, 180, 180],
      priceCentsPerBu: 442,
      latestYearIndex: 0,
    });
    expect(record.historyYears).toBe(3);
    expect(record.applicationKeys).toEqual([
      'arc_base:corn:-2:180',
      'arc_base:corn:-1:180',
      'arc_base:corn:0:180',
    ]);
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      programsState: {
        applications: ['arc_plc:ARC:corn', ...record.applicationKeys],
        funds: record.fundEntries,
      },
    };
    expect(validateArcBenchmarkAgainstState(state, 'corn').status).toBe(
      'verified',
    );
  });

  test('short histories and out-of-tolerance yields still fail', () => {
    expect(() =>
      recordArcBenchmark({
        crop: 'corn',
        yieldsBuPerAcre: [180, 180],
        priceCentsPerBu: 442,
        latestYearIndex: 0,
      }),
    ).toThrow(/needs 3 yield years/);
    expect(() =>
      recordArcBenchmark({
        crop: 'corn',
        yieldsBuPerAcre: [180, 500, 180],
        priceCentsPerBu: 442,
        latestYearIndex: 0,
        referenceYieldBuPerAcre: 180,
      }),
    ).toThrow(/outside 25% of reference/);
  });
});

/**
 * F-04: closure markers are year-scoped and match only FSA programme ids.
 */
describe('v6 F-04 FSA document closure scope', () => {
  test('year and programme id are enforced', () => {
    expect(
      fsaDocumentClosureReady([programDocsClosedKey('arc_plc', 0)], 'corn', 0),
    ).toBe(true);
    expect(
      fsaDocumentClosureReady([programDocsClosedKey('arc_plc', 0)], 'corn', 1),
    ).toBe(false);
    expect(
      fsaDocumentClosureReady(
        [programDocsClosedKey('custom:corn', 0)],
        'corn',
        0,
      ),
    ).toBe(false);
    expect(
      fsaDocumentClosureReady(
        [programDocsClosedKey('arc_plc:ARC:corn', 0)],
        'corn',
        0,
      ),
    ).toBe(true);
    expect(
      fsaDocumentClosureReady(
        [programDocsClosedKey('arc_plc:ARC:corn', 0)],
        'soybean',
        0,
      ),
    ).toBe(false);
  });
});

/**
 * F-05, F-06 and F-17: document closure needs state backing, is idempotent and
 * bounds the reference graph.
 */
describe('v6 F-05/F-06/F-17 document closure safety', () => {
  test('unbacked document strings are refused', () => {
    const base = buildStartingState(catalog);
    const result = invoke('close_program_documents', base, {
      programId: 'bee_disaster',
      documents: ['apiary_inventory', 'loss_evidence'],
    });
    expect(result.code).toBe('DOCUMENT_UNBACKED');
    expect(result.state).toBe(base);
  });

  test('retrying a closure is idempotent and invariant-clean', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          acreageReportKey({
            yearIndex: base.clock.yearIndex,
            crop: 'corn',
            filedAcres: 20,
          }),
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
    const first = invoke('close_program_documents', state, {
      programId: 'arc_plc',
    });
    expect(first.code).toBe('OK');
    const second = invoke('close_program_documents', first.state, {
      programId: 'arc_plc',
    });
    expect(second.code).toBe('OK');
    expect(() => assertStateInvariants(second.state)).not.toThrow();
    const docs = (second.state.programsState?.applications ?? []).filter(
      (entry) => entry.startsWith('program_doc:'),
    );
    expect(new Set(docs).size).toBe(docs.length);
  });

  test('oversized and over-deep reference graphs are bounded', () => {
    const base = buildStartingState(catalog);
    const references: Record<string, string[]> = {};
    for (let index = 0; index < 70; index += 1) {
      references[`doc${index}`] = [];
    }
    const oversized = invoke('close_program_documents', base, {
      requiredDocuments: ['doc0'],
      documents: [],
      references,
    });
    expect(oversized.code).toBe('VALIDATION_ERROR');

    const deep: Record<string, string[]> = {};
    for (let index = 0; index < 12; index += 1) {
      deep[`d${index}`] = [`d${index + 1}`];
    }
    expect(() => programDocumentClosure(['d0'], deep)).toThrow(
      /closure exceeds depth/,
    );
  });
});

/**
 * F-07: a fall signup election's filed acres target the coming crop year.
 */
describe('v6 F-07 fall signup acreage year', () => {
  test('writes the next-year report and leaves the current year untouched', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 220 },
      programsState: {
        applications: [
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 20 }),
        ],
        funds: {},
      },
    };
    const result = invoke('apply_grant', state, {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn', filedAcres: 24 },
    });
    expect(result.code).toBe('OK');
    const apps = result.state.programsState?.applications ?? [];
    expect(
      apps.some((entry) => entry.startsWith('acreage_report:1:corn:24')),
    ).toBe(true);
    expect(
      apps.find((entry) => entry.startsWith('acreage_report:0:corn:')),
    ).toBe('acreage_report:0:corn:20');
  });
});

/**
 * F-08: base acres and APH are discoverable before an election.
 */
describe('v6 F-08 pre-election discoverability', () => {
  test('get_programs publishes the base-acre and APH maps', async () => {
    const run = await createRun({ seed: SEED });
    const result = invoke('get_programs', run.state, {});
    const data = result.data as Record<string, unknown>;
    expect(data['baseAcres']).toMatchObject({
      corn: 20,
      soybean: 16,
      winter_wheat: 4,
    });
    expect(data['aph']).toMatchObject({
      corn: 180,
      soybean: 55,
      winter_wheat: 65,
    });
    expect(data['eligibleCrops']).toEqual(['corn', 'soybean', 'winter_wheat']);
  });

  test('observation publishes the programs slice before an election', async () => {
    const run = await createRun({ seed: SEED });
    const observation = buildObservation(run.state);
    expect(observation.programs?.baseAcres).toMatchObject({
      corn: 20,
      soybean: 16,
      winter_wheat: 4,
    });
    expect(observation.programs?.aph).toMatchObject({
      corn: 180,
      soybean: 55,
      winter_wheat: 65,
    });
    expect(observation.programs?.eligibleCrops).toEqual([
      'corn',
      'soybean',
      'winter_wheat',
    ]);
  });
});

/**
 * F-09/F-16: FSA notices map to the corrective tool.
 */
describe('v6 F-09/F-16 notice enabling tools', () => {
  test('FSA notice codes advertise a registered corrective tool', () => {
    expect(noticeEnablingTool('ACREAGE_SPOT_CHECK_FAILED')).toBe(
      'file_acreage_report',
    );
    expect(noticeEnablingTool('ACREAGE_REPORT_LATE')).toBe(
      'file_acreage_report',
    );
    expect(noticeEnablingTool('FSA_DOCUMENTS_INCOMPLETE')).toBe(
      'close_program_documents',
    );
    expect(noticeEnablingTool('FSA_BENCHMARK_MISSING')).toBe(
      'record_arc_benchmark',
    );
    expect(noticeEnablingTool('ARC_BENCHMARK_INVALID')).toBe(
      'record_arc_benchmark',
    );
    expect(noticeEnablingTool('FSA_PAYMENT_WITHHELD')).toBe('get_fsa_payment');
    expect(noticeEnablingTool('FSA_ALREADY_PAID')).toBe('get_fsa_payment');
  });
});

/**
 * F-10/F-11/F-15: tolerance is a constant, the payment readout honours the
 * requested year, and the haircut is an advisory estimate.
 */
describe('v6 F-10/F-11/F-15 FSA payment readout', () => {
  test('readout uses the tolerance constant', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 215 },
      programsState: {
        applications: [
          'arc_plc:PLC:corn',
          'fsa_election_day:0:corn:10',
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 20 }),
        ],
        funds: {},
      },
    };
    const readout = fsaPaymentReadout(state, { crop: 'corn', yearIndex: 0 });
    expect(readout.verification?.tolerancePct).toBe(
      FSA_ACREAGE_SPOT_TOLERANCE_PCT,
    );
  });

  test('honours a valid requested year and rejects a future one', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 300 },
      programsState: {
        applications: [
          'arc_plc:PLC:corn',
          acreageReportKey({ yearIndex: 1, crop: 'corn', filedAcres: 20 }),
        ],
        funds: {},
      },
    };
    const nextYear = invoke('get_fsa_payment', state, {
      programId: 'arc_plc',
      crop: 'corn',
      yearIndex: 1,
    });
    expect(nextYear.code).toBe('OK');
    const data = nextYear.data as Record<string, unknown>;
    expect(data['yearIndex']).toBe(1);
    expect(data['filedAcres']).toBe(20);
    expect(data['advisoryOnly']).toBe(true);
    expect(Object.hasOwn(data, 'prepaymentEstimate')).toBe(true);
    expect(Object.hasOwn(data, 'receivableValuation')).toBe(false);

    const future = invoke('get_fsa_payment', state, {
      programId: 'arc_plc',
      crop: 'corn',
      yearIndex: 2,
    });
    expect(future.code).toBe('VALIDATION_ERROR');
  });
});

/**
 * F-12: program invariants cover base maps, ledger-backed payments, closure
 * shape and one report per crop-year.
 */
describe('v6 F-12 program invariants', () => {
  test('rejects malformed program state', async () => {
    const run = await createRun({ seed: SEED });
    const badBase: FarmState = {
      ...run.state,
      programs: {
        ...run.state.programs,
        baseAcres: { ...run.state.programs.baseAcres, corn: -1 },
      },
    };
    expect(() => assertStateInvariants(badBase)).toThrow(/baseAcres/);

    const duplicateReport: FarmState = {
      ...run.state,
      programsState: {
        applications: [
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 20 }),
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 21 }),
        ],
        funds: {},
      },
    };
    expect(() => assertStateInvariants(duplicateReport)).toThrow(
      /duplicate acreage report/,
    );

    const orphanPaid: FarmState = {
      ...run.state,
      programsState: {
        applications: ['fsa_paid:0:corn'],
        funds: {},
      },
    };
    expect(() => assertStateInvariants(orphanPaid)).toThrow(
      /no matching ledger posting/,
    );

    const badClosure: FarmState = {
      ...run.state,
      programsState: {
        applications: ['program_docs_closed:arc_plc'],
        funds: {},
      },
    };
    expect(() => assertStateInvariants(badClosure)).toThrow(
      /document closure marker/,
    );
  });
});

/**
 * F-13/F-14: unknown programmes are rejected and the wheat alias normalises.
 */
describe('v6 F-13/F-14 program ids and crop aliases', () => {
  test('apply_grant rejects an unknown programme id', async () => {
    const run = await createRun({ seed: SEED });
    const result = invoke('apply_grant', run.state, {
      programId: 'mystery_program',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(run.state);
    expect(
      (result.data as { knownPrograms: string[] }).knownPrograms,
    ).toContain('arc_plc');
  });

  test('record_arc_benchmark normalises the wheat alias', async () => {
    const run = await createRun({ seed: SEED });
    const result = invoke('record_arc_benchmark', run.state, {
      crop: 'wheat',
      yields: [65, 65, 65],
      priceCentsPerBu: 635,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.programsState?.funds?.['fsa_arc_benchmark_winter_wheat'],
    ).toBe(65 * 635);
  });
});
