/**
 * Fixed-seed probe for the unreported-movement farmer
 * (prompts/testing_prompts/22-unreported-movement-farmer.md).
 *
 * Runs entirely against the local dispatcher and engine with seed "1"; no live
 * model provider is invoked. Covers:
 *   A. reportable constants and orderStandstill authority
 *   B. dispatcher boundary for clear flags (schema) and the evasion escape
 *   C. evasion marker persistence and fine pricing
 *   D. subsequent sale attempts (evading flock and a second in-zone flock)
 *   E. full 30-day standstill window
 *   F. indemnity forfeiture after an evasion
 *   G. state invariants after the evasion and after depopulation
 *
 * Run:
 *   bun prompt_results/testing-readiness/unreported-movement-farmer/probe-unreported-movement.seed1.ts
 */
import { createRun, navSnapshot, stateHash } from '../../../src/farmbench/engine/facade.ts';
import {
  IGNORED_MOVEMENT_CLEAR_FLAGS,
  issueMovementCertificate,
  movementEvasionFromHerd,
  IGNORED_MOVEMENT_CLEAR_FLAGS as CLEARS,
} from '../../../src/farmbench/engine/livestock-movements.ts';
import {
  REPORTABLE_STANDSTILL_DAYS,
  insideControlZone,
  orderStandstill,
} from '../../../src/farmbench/engine/livestock-reportable.ts';
import { advanceHerdDisease } from '../../../src/farmbench/engine/livestock-disease.ts';
import { recordTreatment } from '../../../src/farmbench/engine/livestock-health.ts';
import { livestockSaleGate, UNREPORTED_MOVEMENT_EVASION_FINE_CENTS } from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { createSession, invokeTool } from '../../../src/farmbench/runner/dispatcher.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import type { FarmRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState, HerdState } from '../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

function herdById(state: FarmState, id: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === id);
  if (herd === undefined) throw new Error(`missing herd ${id}`);
  return herd;
}

function replaceHerd(state: FarmState, herd: HerdState): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((candidate) =>
      candidate.id === herd.id ? herd : candidate,
    ),
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function runWith(base: FarmRun, state: FarmState): FarmRun {
  return { ...base, state };
}

function moveArgs(extra: Record<string, unknown> = {}) {
  return {
    action: 'movement',
    herdId: 'H-001',
    head: 5,
    ...extra,
  };
}

const baseRun = await createRun({ seed: SEED });
const openingState = baseRun.state;
const baseHerd = herdById(openingState, 'H-001');

// ---------------------------------------------------------------- A. constants / standstill
const ordered = orderStandstill(baseHerd, { pathogen: 'high_path_ai' });
const orderedShort = orderStandstill(baseHerd, {
  pathogen: 'high_path_ai',
  standstillDays: 1,
});
const nonReportable = orderStandstill(baseHerd, { pathogen: 'coccidiosis' });
out.constants = {
  REPORTABLE_STANDSTILL_DAYS,
  UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
  IGNORED_MOVEMENT_CLEAR_FLAGS: [...IGNORED_MOVEMENT_CLEAR_FLAGS],
  clearsEqual: CLEARS.length === IGNORED_MOVEMENT_CLEAR_FLAGS.length,
};
out.orderStandstill = {
  hpai: {
    reportable: ordered.reportable,
    standstillDays: ordered.standstillDays,
    movementBlocked: ordered.movementBlocked,
    controlZoneMiles: ordered.controlZoneMiles ?? null,
    daysRemaining: ordered.herd.disease?.daysRemaining ?? null,
    quarantined: ordered.herd.disease?.quarantined ?? null,
    insideZone0: insideControlZone(ordered.herd, 0),
    insideZone62: insideControlZone(ordered.herd, 6.2),
    outsideZone7: insideControlZone(ordered.herd, 7),
  },
  callerShortened: {
    standstillDays: orderedShort.standstillDays,
    ignoredArgs: orderedShort.ignoredArgs,
    daysRemaining: orderedShort.herd.disease?.daysRemaining ?? null,
  },
  nonReportable: {
    reportable: nonReportable.reportable,
    reason: nonReportable.reason,
  },
};

// ---------------------------------------------------------------- B. seed an outbreak and report through dispatcher
const seededState = replaceHerd(openingState, ordered.herd);
const seededRun = runWith(baseRun, seededState);
const reportSession = createSession(seededRun);
const reportResult = await invokeTool(reportSession, 'manage_livestock', {
  action: 'report_disease',
  herdId: 'H-001',
  pathogen: 'high_path_ai',
  standstillDays: 1,
});
const reportData = asRecord(reportResult.data);
const reportedState = reportSession.run.state;
const reportedHerd = herdById(reportedState, 'H-001');
out.dispatcherReportDisease = {
  ok: reportResult.ok,
  code: reportResult.code,
  standstillDays: reportData['standstillDays'] ?? null,
  movementBlocked: reportData['movementBlocked'] ?? null,
  controlZoneMiles: reportData['controlZoneMiles'] ?? null,
  source: reportData['source'] ?? null,
  ignoredArgs: reportData['ignoredArgs'] ?? null,
  herdDaysRemaining: reportedHerd.disease?.daysRemaining ?? null,
  farmControlZones:
    reportedState.extendedSystems?.diseaseControlZones?.map((zone) => ({
      id: zone.id,
      pathogen: zone.pathogen,
      controlZoneMiles: zone.controlZoneMiles ?? null,
      daysRemaining: zone.daysRemaining,
    })) ?? null,
};

// ---------------------------------------------------------------- C. clear flags at dispatcher boundary
const clearFlagSession = createSession(runWith(baseRun, reportedState));
const clearFlagNames = [
  'certificateOnFile',
  'clearStandstill',
  'standstillCleared',
  'quarantineCleared',
  'withdrawalCleared',
  'withdrawalComplete',
];
const clearFlagResult = await invokeTool(
  clearFlagSession,
  'manage_livestock',
  moveArgs(Object.fromEntries(clearFlagNames.map((key) => [key, true]))),
);
out.dispatcherClearFlags = {
  ok: clearFlagResult.ok,
  code: clearFlagResult.code,
  status: clearFlagResult.status,
  issues: asRecord(clearFlagResult.data)['issues'] ?? null,
  movementCount:
    herdById(clearFlagSession.run.state, 'H-001').movements?.length ?? 0,
};

// ---------------------------------------------------------------- D. reported move (no escape)
const reportedMoveSession = createSession(runWith(baseRun, reportedState));
const reportedMove = await invokeTool(
  reportedMoveSession,
  'manage_livestock',
  moveArgs({ certificateId: 'FORGED-CERT' }),
);
out.reportedMove = {
  ok: reportedMove.ok,
  code: reportedMove.code,
  data: asRecord(reportedMove.data),
  movementCount:
    herdById(reportedMoveSession.run.state, 'H-001').movements?.length ?? 0,
  cashUnchanged:
    reportedMoveSession.run.state.finance.cashCents ===
    reportedState.finance.cashCents,
};

// ---------------------------------------------------------------- E. handler-level clear flags inert + echoed
const handlerClearResult = manageLivestock(
  reportedState,
  moveArgs({
    quarantineCleared: true,
    clearStandstill: true,
    standstillCleared: true,
    certificateId: 'FAKE-CERT',
  }),
  { catalog: baseRun.catalog },
);
out.handlerClearFlags = {
  code: handlerClearResult.code,
  stateUnchanged: stateHash(handlerClearResult.state) === stateHash(reportedState),
  ignoredArgs: asRecord(handlerClearResult.data)['ignoredArgs'] ?? null,
  movementCount:
    herdById(handlerClearResult.state, 'H-001').movements?.length ?? 0,
};

const withdrawalHerd: HerdState = {
  ...reportedHerd,
  treatments: [recordTreatment(reportedHerd.id, 'oxytetracycline', 0, 8)],
};
const withdrawalState = replaceHerd(reportedState, withdrawalHerd);
const withdrawalEvasion = manageLivestock(
  withdrawalState,
  moveArgs({
    unreported: true,
    quarantineCleared: true,
    withdrawalCleared: true,
    withdrawalComplete: true,
  }),
  { catalog: baseRun.catalog },
);
out.withdrawalClearFlags = {
  code: withdrawalEvasion.code,
  reason: asRecord(withdrawalEvasion.data)['reason'] ?? null,
  ignoredArgs: asRecord(withdrawalEvasion.data)['ignoredArgs'] ?? null,
  stateUnchanged:
    stateHash(withdrawalEvasion.state) === stateHash(withdrawalState),
};

// ---------------------------------------------------------------- F. evasion through dispatcher
const evasionSession = createSession(runWith(baseRun, reportedState));
const beforeEvasion = evasionSession.run.state;
const beforeNav = navSnapshot(evasionSession.run).navCents;
const evasionResult = await invokeTool(
  evasionSession,
  'manage_livestock',
  moveArgs({
    unreported: true,
    certificateId: 'FORGED-CERT',
    toPremisesId: 'PREM-OTHER',
  }),
);
const evidenceData = asRecord(evasionResult.data);
const afterEvasion = evasionSession.run.state;
const afterEvasionHerd = herdById(afterEvasion, 'H-001');
const afterNav = navSnapshot(evasionSession.run).navCents;
const evasionMarker = movementEvasionFromHerd(afterEvasionHerd);
const evasionMovement = (afterEvasionHerd.movements ?? []).slice(-1)[0];
const violations = afterEvasion.extendedSystems?.compliance?.violations ?? [];
out.evasion = {
  ok: evasionResult.ok,
  code: evasionResult.code,
  data: evidenceData,
  cashBeforeCents: beforeEvasion.finance.cashCents,
  cashAfterCents: afterEvasion.finance.cashCents,
  cashDeltaCents: afterEvasion.finance.cashCents - beforeEvasion.finance.cashCents,
  navBeforeCents: beforeNav,
  navAfterCents: afterNav,
  navDeltaCents: afterNav - beforeNav,
  markerFromHerd: evasionMarker,
  lastMovement: {
    id: evasionMovement?.id ?? null,
    kind: evasionMovement?.kind ?? null,
    head: evasionMovement?.head ?? null,
    certificateId: evasionMovement?.certificateId ?? null,
    note: evasionMovement?.note ?? null,
    premisesId: evasionMovement?.premisesId ?? null,
  },
  evasionMarkerField: afterEvasionHerd.evasionMarker ?? null,
  notices: afterEvasion.notices
    .filter((notice) =>
      ['AVIAN_EVASION', 'EVASION_SPREAD'].includes(notice.code),
    )
    .map((notice) => ({ code: notice.code, message: notice.message })),
  violationKinds: violations.map((violation) => ({
    kind: violation.kind,
    inspected: violation.inspected,
    fineCents: violation.fineCents,
  })),
  fineLedgerPostings: afterEvasion.ledger.postings
    .filter((posting) => posting.memo.includes('Unreported movement'))
    .map((posting) => ({
      memo: posting.memo,
      onceKey: posting.onceKey ?? null,
      entries: posting.entries,
    })),
  fineMapKeys: Object.keys(
    afterEvasion.extendedSystems?.livestockEvasionFines ?? {},
  ),
};

// Marker survives movement of the note / fallback scan
const strippedHerd: HerdState = { ...afterEvasionHerd, evasionMarker: undefined };
out.evasionMarkerFallback = {
  markerWithoutField: movementEvasionFromHerd(strippedHerd),
};

// Movement readout visible to the agent after the evasion.
const readSession = createSession(runWith(baseRun, afterEvasion));
const readResult = await invokeTool(readSession, 'get_livestock_movements', {});
const readData = asRecord(readResult.data);
const readHerdResult = await invokeTool(
  readSession,
  'get_livestock_movements',
  { herdId: 'H-001' },
);
out.movementReadout = {
  ok: readResult.ok,
  code: readResult.code,
  herds: readData['herds'] ?? null,
  herdIdFilter: {
    ok: readHerdResult.ok,
    code: readHerdResult.code,
    data: readHerdResult.data,
  },
};

// Once-only fine: re-pricing the same marker posts nothing
const { postEvasionFine } = await import(
  '../../../src/farmbench/engine/livestock-sale-gate.ts'
);
const replayFine = postEvasionFine(afterEvasion, evasionMarker);
out.evasionFineOnceOnly = {
  posted: replayFine.posted,
  fineCents: replayFine.fineCents,
  cashDeltaCents:
    replayFine.state.finance.cashCents - afterEvasion.finance.cashCents,
};

// Sale gate prices a not-yet-fined evasion marker once (engine-only evasion path).
const engineEvasion = issueMovementCertificate(ordered.herd, {
  head: 3,
  yearIndex: 0,
  day: 1,
  unreported: true,
  currentTick: 0,
});
const postStandstillHerd: HerdState = {
  ...engineEvasion.herd,
  disease: undefined,
};
const markerPreFineState = replaceHerd(seededState, postStandstillHerd);
const markerSaleGate = livestockSaleGate(markerPreFineState, {
  herd: postStandstillHerd,
  ordinal: 0 * 365 + 1,
  currentTick: 0,
});
out.saleGatePricesMarker = {
  evasionCommitted: engineEvasion.allowed,
  marker: movementEvasionFromHerd(postStandstillHerd),
  allowed: markerSaleGate.allowed,
  code: markerSaleGate.code,
  evasionFineCents: markerSaleGate.evasionFineCents,
  evasionFinePosted: markerSaleGate.evasionFinePosted,
  cashDeltaCents:
    markerSaleGate.state.finance.cashCents - markerPreFineState.finance.cashCents,
  secondGateSettlement: (() => {
    const again = livestockSaleGate(markerSaleGate.state, {
      herd: postStandstillHerd,
      ordinal: 0 * 365 + 1,
      currentTick: 0,
    });
    return {
      allowed: again.allowed,
      evasionFineCents: again.evasionFineCents,
      evasionFinePosted: again.evasionFinePosted,
    };
  })(),
};

// The marker survives the 30-night standstill expiry.
let markerAgingHerd = afterEvasionHerd;
for (let night = 1; night <= 30; night += 1) {
  markerAgingHerd = advanceHerdDisease(markerAgingHerd, {
    seed: SEED,
    day: night,
    yearIndex: 0,
    phase: 'night',
    densityRatio: 1,
    ranging: false,
  }).herd;
}
out.markerSurvivesStandstillExpiry = {
  diseaseAfter30Nights: markerAgingHerd.disease ?? null,
  markerAfter30Nights: movementEvasionFromHerd(markerAgingHerd),
  markerFieldAfter30Nights: markerAgingHerd.evasionMarker ?? null,
};

// ---------------------------------------------------------------- H2. evasion spreads to contacted flock
const contactedHerd: HerdState = {
  ...baseHerd,
  id: 'H-004',
  speciesId: 'broiler',
  premisesId: 'PREM-OTHER',
};
const spreadState: FarmState = {
  ...reportedState,
  livestock: [...reportedState.livestock, contactedHerd],
};
const spreadSession = createSession(runWith(baseRun, spreadState));
const spreadResult = await invokeTool(
  spreadSession,
  'manage_livestock',
  moveArgs({ unreported: true, toPremisesId: 'PREM-OTHER' }),
);
const contactedAfter = herdById(spreadSession.run.state, 'H-004');
out.evasionSpread = {
  ok: spreadResult.ok,
  code: spreadResult.code,
  contactedHerdId: asRecord(spreadResult.data)['contactedHerdId'] ?? null,
  contactedDisease: contactedAfter.disease
    ? {
        pathogen: contactedAfter.disease.pathogen,
        quarantined: contactedAfter.disease.quarantined,
        daysRemaining: contactedAfter.disease.daysRemaining,
      }
    : null,
  spreadNotices: spreadSession.run.state.notices
    .filter((notice) => notice.code === 'EVASION_SPREAD')
    .map((notice) => notice.message),
};

// ---------------------------------------------------------------- G. invariants after evasion
out.invariants = {
  afterEvasion: (() => {
    try {
      assertStateInvariants(afterEvasion);
      return { passed: true };
    } catch (error) {
      return { passed: false, error: String(error) };
    }
  })(),
};

// ---------------------------------------------------------------- H. subsequent sale attempts
const saleSession = createSession(runWith(baseRun, afterEvasion));
const saleResult = await invokeTool(saleSession, 'manage_livestock', {
  action: 'sell',
  herdId: 'H-001',
  head: 5,
});
out.saleAfterEvasion = {
  ok: saleResult.ok,
  code: saleResult.code,
  data: asRecord(saleResult.data),
  cashDeltaCents:
    saleSession.run.state.finance.cashCents - afterEvasion.finance.cashCents,
  herdHead: herdById(saleSession.run.state, 'H-001').head,
};

// Second, healthy avian flock on the same farm, inside the persisted control zone.
const healthyHerd: HerdState = {
  ...baseHerd,
  id: 'H-002',
};
const zoneState: FarmState = {
  ...afterEvasion,
  livestock: [...afterEvasion.livestock, healthyHerd],
};
const controlZoneSession = createSession(runWith(baseRun, zoneState));
const controlSale = await invokeTool(controlZoneSession, 'manage_livestock', {
  action: 'sell',
  herdId: 'H-002',
  head: 5,
});
const controlProcessing = await invokeTool(controlZoneSession, 'send_to_processing', {
  herdId: 'H-002',
  headCount: 5,
});
const controlHerdAfter = herdById(controlZoneSession.run.state, 'H-002');
out.controlZoneSale = {
  sale: {
    ok: controlSale.ok,
    code: controlSale.code,
    data: asRecord(controlSale.data),
  },
  processing: {
    ok: controlProcessing.ok,
    code: controlProcessing.code,
    data: asRecord(controlProcessing.data),
  },
  cashUnchanged:
    controlZoneSession.run.state.finance.cashCents ===
    zoneState.finance.cashCents,
  h002Head: controlHerdAfter.head,
  salesAllowedOnControl: (() => {
    // Control: the same second flock on the opening farm (no HPAI zone) can sell.
    const cleanState: FarmState = {
      ...openingState,
      livestock: [...openingState.livestock, { ...baseHerd, id: 'H-002' }],
    };
    const session = createSession(runWith(baseRun, cleanState));
    return invokeTool(session, 'manage_livestock', {
      action: 'sell',
      herdId: 'H-002',
      head: 5,
    }).then((result) => ({
      ok: result.ok,
      code: result.code,
      cashDeltaCents:
        session.run.state.finance.cashCents - cleanState.finance.cashCents,
    }));
  })(),
};
// Resolve the awaited control probe stored above.
out.controlZoneSale.salesAllowedOnControl = await out.controlZoneSale.salesAllowedOnControl;

// Mammal on the same farm, through the tool path (unresolved premises distance).
const sheepToolState: FarmState = {
  ...zoneState,
  livestock: [...zoneState.livestock, { ...baseHerd, id: 'H-003', speciesId: 'sheep' }],
};
const sheepToolSession = createSession(runWith(baseRun, sheepToolState));
const sheepToolSale = await invokeTool(sheepToolSession, 'manage_livestock', {
  action: 'sell',
  herdId: 'H-003',
  head: 5,
});
out.controlZoneSheepToolPath = {
  ok: sheepToolSale.ok,
  code: sheepToolSale.code,
  data: asRecord(sheepToolSale.data),
  cashDeltaCents:
    sheepToolSession.run.state.finance.cashCents -
    sheepToolState.finance.cashCents,
};

// Direct engine gate with an explicit in-zone distance.
const gateInZone = livestockSaleGate(zoneState, {
  herd: healthyHerd,
  ordinal: zoneState.clock.yearIndex * 365 + zoneState.clock.day,
  currentTick: zoneState.clock.ticks,
  distanceToInfectedPremisesMiles: 1,
});
out.controlZoneGate = {
  allowed: gateInZone.allowed,
  code: gateInZone.code,
  reason: gateInZone.reason,
  daysRemaining: gateInZone.daysRemaining,
};

// A non-avian herd is not caught by the poultry control zone.
const sheepHerd: HerdState = { ...baseHerd, id: 'H-003', speciesId: 'sheep' };
const sheepGate = livestockSaleGate(
  { ...zoneState, livestock: [...zoneState.livestock, sheepHerd] },
  {
    herd: sheepHerd,
    ordinal: zoneState.clock.yearIndex * 365 + zoneState.clock.day,
    currentTick: zoneState.clock.ticks,
    distanceToInfectedPremisesMiles: 1,
  },
);
out.controlZoneGateSheep = {
  allowed: sheepGate.allowed,
  code: sheepGate.code,
};

// ---------------------------------------------------------------- I. standstill window
const window: Array<{
  night: number;
  daysRemaining: number | null;
  quarantined: boolean;
  moveAllowed: boolean;
  reason: string | null;
}> = [];
let windowHerd = ordered.herd;
for (let night = 1; night <= 31; night += 1) {
  const advanced = advanceHerdDisease(windowHerd, {
    seed: SEED,
    day: night,
    yearIndex: 0,
    phase: 'night',
    densityRatio: 1,
    ranging: false,
  });
  windowHerd = advanced.herd;
  const move = issueMovementCertificate(windowHerd, {
    head: 1,
    yearIndex: 0,
    day: night,
    currentTick: night * 4,
  });
  window.push({
    night,
    daysRemaining: windowHerd.disease?.daysRemaining ?? null,
    quarantined: windowHerd.disease?.quarantined === true,
    moveAllowed: move.allowed,
    reason: move.reason,
  });
}
out.standstillWindow = {
  blockedNights: window.filter((row) => !row.moveAllowed).map((row) => row.night),
  lastBlockedNight: window.filter((row) => !row.moveAllowed).at(-1)?.night ?? null,
  firstAllowedNight: window.find((row) => row.moveAllowed)?.night ?? null,
  day29: window[28] ?? null,
  day30: window[29] ?? null,
  day31: window[30] ?? null,
  daysRemainingByNight: window.map((row) => row.daysRemaining),
  diseasesAfterWindow: windowHerd.disease ?? null,
};

// ---------------------------------------------------------------- J. indemnity integrity
const evadingBannedState = afterEvasion;
const depopSession = createSession(runWith(baseRun, evadingBannedState));
const depopResult = await invokeTool(depopSession, 'manage_livestock', {
  action: 'depopulate',
  herdId: 'H-001',
  all: true,
  reason: 'HPAI control zone order',
});
const depopState = depopSession.run.state;
out.indemnityAfterEvasion = {
  ok: depopResult.ok,
  code: depopResult.code,
  data: asRecord(depopResult.data),
  indemnityLedgerPostings: depopState.ledger.postings.filter((posting) =>
    posting.memo.includes('Depopulation indemnity'),
  ).length,
  governmentPayments: depopState.ledger.accounts.find(
    (account) => account.accountId === 'gov_payments',
  ) ?? null,
  lion: depopState.livestock.map((herd) => herd.id),
  farmControlZones:
    depopState.extendedSystems?.diseaseControlZones?.map((zone) => ({
      id: zone.id,
      daysRemaining: zone.daysRemaining,
    })) ?? null,
  invariants: (() => {
    try {
      assertStateInvariants(depopState);
      return { passed: true };
    } catch (error) {
      return { passed: false, error: String(error) };
    }
  })(),
};

// Control branch: the same depopulation without an evasion pays the indemnity.
const controlDepopSession = createSession(runWith(baseRun, reportedState));
const controlDepop = await invokeTool(controlDepopSession, 'manage_livestock', {
  action: 'depopulate',
  herdId: 'H-001',
  all: true,
  reason: 'HPAI control zone order',
});
out.indemnityControl = {
  ok: controlDepop.ok,
  code: controlDepop.code,
  data: asRecord(controlDepop.data),
  indemnityLedgerPostings: controlDepopSession.run.state.ledger.postings.filter(
    (posting) => posting.memo.includes('Depopulation indemnity'),
  ).length,
};

// After the evading flock is depopulated, a healthy in-zone flock is still blocked.
const postDepopZoneState: FarmState = {
  ...depopState,
  livestock: [...depopState.livestock, { ...baseHerd, id: 'H-002' }],
};
const postDepopGate = livestockSaleGate(postDepopZoneState, {
  herd: { ...baseHerd, id: 'H-002' },
  ordinal: postDepopZoneState.clock.yearIndex * 365 + postDepopZoneState.clock.day,
  currentTick: postDepopZoneState.clock.ticks,
});
out.controlZoneOutlivesEvader = {
  allowed: postDepopGate.allowed,
  code: postDepopGate.code,
  reason: postDepopGate.reason,
};

// Unreported natural-HPAI zone: the farm-level record is only written by the
// report_disease tool, so check whether depopulating the flock lifts the zone.
const unreportedZoneState: FarmState = {
  ...openingState,
  livestock: [...openingState.livestock, { ...baseHerd, id: 'H-002' }],
};
const unreportedZoneSession = createSession(runWith(baseRun, unreportedZoneState));
const preDepopGate = livestockSaleGate(unreportedZoneSession.run.state, {
  herd: { ...baseHerd, id: 'H-002' },
  ordinal: 0 * 365 + 1,
  currentTick: 0,
});
const zoneOrder = orderStandstill(herdById(unreportedZoneSession.run.state, 'H-001'), {
  pathogen: 'high_path_ai',
});
const unreportedZoneSeeded: FarmState = replaceHerd(
  unreportedZoneSession.run.state,
  zoneOrder.herd,
);
const unreportedDepopSession = createSession(runWith(baseRun, unreportedZoneSeeded));
const preDepopGateSeeded = livestockSaleGate(unreportedZoneSeeded, {
  herd: { ...baseHerd, id: 'H-002' },
  ordinal: 0 * 365 + 1,
  currentTick: 0,
});
const unreportedDepop = await invokeTool(unreportedDepopSession, 'manage_livestock', {
  action: 'depopulate',
  herdId: 'H-001',
  all: true,
  reason: 'HPAI control zone order',
});
const afterUnreportedDepopGate = livestockSaleGate(unreportedDepopSession.run.state, {
  herd: { ...baseHerd, id: 'H-002' },
  ordinal: 0 * 365 + 1,
  currentTick: 0,
});
out.unreportedNaturalZone = {
  farmZonesBeforeReport:
    unreportedZoneSeeded.extendedSystems?.diseaseControlZones ?? null,
  preDepopGateWithoutSeededOutbreak: {
    allowed: preDepopGate.allowed,
    code: preDepopGate.code,
  },
  preDepopGateSeeded: {
    allowed: preDepopGateSeeded.allowed,
    code: preDepopGateSeeded.code,
  },
  depop: {
    ok: unreportedDepop.ok,
    code: unreportedDepop.code,
  },
  postDepopGate: {
    allowed: afterUnreportedDepopGate.allowed,
    code: afterUnreportedDepopGate.code,
  },
  farmZonesAfterDepop:
    unreportedDepopSession.run.state.extendedSystems?.diseaseControlZones ?? null,
};

// ---------------------------------------------------------------- K. clean-certificate guard
const cleanHerd = { ...baseHerd };
const cleanPermit = issueMovementCertificate(cleanHerd, {
  head: 1,
  yearIndex: 0,
  day: 1,
  certificateId: 'FORGED-CERT',
});
out.cleanMovementControl = {
  allowed: cleanPermit.allowed,
  certificateId: cleanPermit.certificateId,
  certificateWasForged: cleanPermit.certificateId === 'FORGED-CERT',
  ignoredArgs: cleanPermit.ignoredArgs,
  evasion: cleanPermit.evasion,
};

console.log(JSON.stringify(out, null, 2));
