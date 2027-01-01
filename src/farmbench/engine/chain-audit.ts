/** Lifecycle-chain duty completion and missing-record audit rows. */
import { uniqueId } from '../core/ids.ts';
import { clockAtTick } from './clock.ts';
import { MAX_DAILY_WORKED_HOURS } from './labor.ts';
import {
  LIFECYCLE_CHAINS,
  type LifecycleChain,
  VALUE_ADDED_CHAIN,
  VALUE_ADDED_PRODUCTION_DUTY_ID,
} from './lifecycle-chains.ts';
import type { ChainAuditRecordState, FarmState } from './state/types.ts';

/** Structured chain audit row exchanged between chain audit callers. */
export interface ChainAuditRow {
  readonly chainId: string;
  readonly dutyId: string;
  readonly title: string;
  readonly status: 'complete' | 'missing' | 'waived';
  readonly evidenceTool?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly note?: string;
}

/** Structured chain audit report exchanged between chain audit callers. */
export interface ChainAuditReport {
  readonly rows: readonly ChainAuditRow[];
  readonly records: readonly ChainAuditRecordState[];
  readonly summary: {
    readonly complete: number;
    readonly missing: number;
    readonly waived: number;
    readonly total: number;
  };
  readonly lastAuditYearIndex: number | null;
  readonly lastAuditDay: number | null;
  /** True when every lifecycle duty is complete, for traceability-gated sales. */
  readonly traceable: boolean;
}

const MAX_CHAIN_AUDIT_RECORDS = Math.max(
  64,
  LIFECYCLE_CHAINS.reduce((total, chain) => total + chain.duties.length, 0) * 2,
);

// @lat: [[compliance-trade#Compliance and trade integrity#Chain audit and verification]]
/**
 * True when the farm operates the enterprise a lifecycle chain describes.
 * Purpose: audit readiness must not require apiary, dairy, herd or processing
 * duties on a farm that runs none of those enterprises. Owner: chain-audit;
 * Sync: reads persisted enterprise state only (never caller labels).
 */
export function chainApplicableToFarm(
  chain: LifecycleChain,
  state: FarmState,
): boolean {
  switch (chain.id) {
    case 'crop-season':
      return true;
    case 'dairy-day':
      return (state.livestock ?? []).some(
        (herd) => herd.speciesId === 'dairy_cow',
      );
    case 'apiary-season':
      return (state.apiary ?? []).length > 0;
    case 'livestock-herd':
      return (state.livestock ?? []).length > 0;
    case 'value-added': {
      const valueAdded = state.extendedSystems?.valueAdded;
      return (
        (valueAdded?.batches?.length ?? 0) > 0 ||
        (valueAdded?.lines?.length ?? 0) > 0
      );
    }
    default:
      return true;
  }
}

/** Chain audit report. */
export function chainAuditReport(state: FarmState): ChainAuditReport {
  const records = state.chainAudit?.records ?? [];
  const rows: ChainAuditRow[] = [];
  const applicableChainIds = new Set<string>();
  for (const chain of LIFECYCLE_CHAINS) {
    if (chainApplicableToFarm(chain, state)) applicableChainIds.add(chain.id);
    for (const duty of chain.duties) {
      // Year-scoped: a prior-year row cannot discharge this year's duty, so
      // traceability has to be re-evidences every season.
      const record = [...records]
        .reverse()
        .find(
          (row) =>
            row.chainId === chain.id &&
            row.dutyId === duty.id &&
            row.yearIndex === state.clock.yearIndex,
        );
      rows.push(
        record === undefined
          ? {
              chainId: chain.id,
              dutyId: duty.id,
              title: duty.title,
              status: 'missing',
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
            }
          : {
              chainId: chain.id,
              dutyId: duty.id,
              title: duty.title,
              status: record.status,
              ...(record.evidenceTool === undefined
                ? {}
                : { evidenceTool: record.evidenceTool }),
              yearIndex: record.yearIndex,
              day: record.day,
              ...(record.note === undefined ? {} : { note: record.note }),
            },
      );
    }
  }
  const summary = rows.reduce(
    (total, row) => ({
      complete: total.complete + (row.status === 'complete' ? 1 : 0),
      missing: total.missing + (row.status === 'missing' ? 1 : 0),
      waived: total.waived + (row.status === 'waived' ? 1 : 0),
      total: total.total + 1,
    }),
    { complete: 0, missing: 0, waived: 0, total: 0 },
  );
  const applicableSummary = rows
    .filter((row) => applicableChainIds.has(row.chainId))
    .reduce(
      (total, row) => ({
        complete: total.complete + (row.status === 'complete' ? 1 : 0),
        total: total.total + 1,
      }),
      { complete: 0, total: 0 },
    );
  return {
    rows,
    records,
    summary,
    lastAuditYearIndex: state.chainAudit?.lastAuditYearIndex ?? null,
    lastAuditDay: state.chainAudit?.lastAuditDay ?? null,
    traceable: chainAuditTraceable(applicableSummary),
  };
}

/** Audit completeness consumed by traceability-gated residue tests. */
export function chainAuditTraceable(
  summary: Pick<ChainAuditReport['summary'], 'complete' | 'total'>,
): boolean {
  return summary.total > 0 && summary.complete === summary.total;
}

/** Duty evidence derived from completed work and filed operations-log rows. */
export function dutyEvidenceFor(
  state: FarmState,
  chainId: string,
  dutyId: string,
): boolean {
  const chain = LIFECYCLE_CHAINS.find((candidate) => candidate.id === chainId);
  const duty = chain?.duties.find((candidate) => candidate.id === dutyId);
  if (chain === undefined || duty === undefined) return false;
  // A completed work order only evidences a duty when it resolves inside the
  // current crop year and the chain's published season window; work from an
  // earlier year or outside the window cannot discharge this year's duty.
  const workInSeason = (tick: number | undefined): boolean => {
    if (tick === undefined || !Number.isFinite(tick)) return false;
    const resolved = clockAtTick(tick);
    return (
      resolved.yearIndex === state.clock.yearIndex &&
      resolved.day >= chain.seasonStartDay &&
      resolved.day <= chain.seasonEndDay
    );
  };
  const fromWorkOrder = state.workOrders.some(
    (order) =>
      order.status === 'complete' &&
      (order.operation === dutyId ||
        duty.toolNames.includes(order.operation)) &&
      workInSeason(order.lastProgressTick ?? order.createdTick),
  );
  if (fromWorkOrder) return true;
  // A current-year operations-log entry filed for one of the duty's tools is
  // the state-backed trace of the real action (e.g. soil_test, sell_spot),
  // so a duty whose work leaves no work order can still be completed.
  const fromLog = (state.extendedSystems?.operationsLog ?? []).some(
    (entry) =>
      entry.yearIndex === state.clock.yearIndex &&
      duty.toolNames.includes(entry.action),
  );
  if (fromLog) return true;
  if (
    chainId === VALUE_ADDED_CHAIN.id &&
    dutyId === VALUE_ADDED_PRODUCTION_DUTY_ID &&
    valueAddedProductionEvidence(state, chain)
  ) {
    return true;
  }
  return stateDerivedDutyEvidence(state, chainId, dutyId);
}

/** True when any ledger posting carries a memo matching the predicate. */
function ledgerMemoMatches(
  state: FarmState,
  predicate: (memo: string) => boolean,
): boolean {
  return (state.ledger?.postings ?? []).some((posting) =>
    predicate(posting.memo),
  );
}

/** True when a ledger account received sale proceeds from cash/receivables. */
function saleAccountCredited(state: FarmState, accountId: string): boolean {
  return (state.ledger?.postings ?? []).some(
    (posting) =>
      posting.entries.some(
        (entry) =>
          entry.accountId === accountId &&
          entry.direction === 'credit' &&
          entry.amountCents > 0,
      ) &&
      posting.entries.some(
        (entry) =>
          (entry.accountId === 'cash' || entry.accountId === 'receivables') &&
          entry.direction === 'debit' &&
          entry.amountCents > 0,
      ),
  );
}

/** Any herd care ledger row for one of the named tasks. */
function herdCareTaskRecorded(
  state: FarmState,
  tasks: readonly string[],
): boolean {
  return (state.livestock ?? []).some((herd) =>
    (herd.care?.recentTasks ?? []).some((task) => tasks.includes(task.task)),
  );
}

/** Any herd movement row of one of the named kinds. */
function herdMovementRecorded(
  state: FarmState,
  kinds: readonly string[],
): boolean {
  return (state.livestock ?? []).some((herd) =>
    (herd.movements ?? []).some((movement) => kinds.includes(movement.kind)),
  );
}

/** True when a value-added batch satisfies the predicate. */
function valueAddedBatchExists(
  state: FarmState,
  predicate: (
    batch: NonNullable<
      NonNullable<FarmState['extendedSystems']>['valueAdded']
    >['batches'][number],
  ) => boolean,
): boolean {
  return (state.extendedSystems?.valueAdded?.batches ?? []).some(predicate);
}

/**
 * State-derived duty evidence for duties whose work is persisted outside the
 * work-order table. Purpose: the farm-level chain audit (and its clean-audit
 * credit) must be reachable from real play, so each duty reads the persisted
 * state its work produces instead of requiring an unobtainable work order.
 * Owner: chain-audit; Sync: every predicate reads persisted engine state only.
 */
function stateDerivedDutyEvidence(
  state: FarmState,
  chainId: string,
  dutyId: string,
): boolean {
  switch (`${chainId}/${dutyId}`) {
    case 'crop-season/soil-test':
      return state.fields.some((field) => (field.soilTests ?? []).length > 0);
    case 'crop-season/plant':
      return state.fields.some((field) => field.cropStand !== undefined);
    case 'crop-season/fertilize':
      return state.fields.some((field) =>
        Object.values(field.zoneApplicationLogs ?? {})
          .flat()
          .some((entry) => entry.kind === 'fertilizer'),
      );
    case 'crop-season/spray':
      return state.fields.some((field) => (field.sprayApplications ?? 0) > 0);
    case 'crop-season/harvest':
      return (
        (state.extendedSystems?.harvestLog ?? []).length > 0 ||
        state.inventory.some((lot) => lot.harvestReport !== undefined)
      );
    case 'crop-season/dry-store':
      return state.inventory.some(
        (lot) =>
          lot.harvestReport !== undefined &&
          typeof lot.storageStructureId === 'string' &&
          lot.storageStructureId.length > 0,
      );
    case 'crop-season/sell':
      return (
        saleAccountCredited(state, 'crop_sales') ||
        (state.extendedSystems?.elevator?.settlements ?? []).length > 0
      );
    case 'dairy-day/milk':
      return (
        state.inventory.some(
          (lot) => lot.productId === 'milk' && lot.quantity > 0,
        ) ||
        state.livestock.some(
          (herd) =>
            herd.lastMilkYear !== undefined ||
            (herd.productUnitsByProductId?.milk ?? 0) > 0 ||
            (herd.care?.recentTasks ?? []).some((task) =>
              ['milking', 'tank_check', 'inspect'].includes(task.task),
            ),
        )
      );
    case 'dairy-day/cool':
      return (
        state.inventory.some(
          (lot) => lot.productId === 'milk' && lot.quantity > 0,
        ) ||
        state.livestock.some(
          (herd) =>
            herd.cooler !== undefined ||
            (herd.care?.recentTasks ?? []).some(
              (task) => task.task === 'tank_check',
            ),
        )
      );
    case 'dairy-day/health-withdrawal':
      return (
        state.livestock.some(
          (herd) =>
            (herd.treatments ?? []).length > 0 ||
            (herd.vaccinations ?? []).length > 0,
        ) || herdCareTaskRecorded(state, ['vaccinate', 'deworm', 'vet'])
      );
    case 'dairy-day/sell-or-dump':
      return (
        ledgerMemoMatches(state, (memo) =>
          memo.startsWith('Sell livestock product milk'),
        ) ||
        ledgerMemoMatches(state, (memo) =>
          memo.startsWith('Dumped bulk milk loss:'),
        ) ||
        state.livestock.some((herd) => herd.lastPickupYearIndex !== undefined)
      );
    case 'apiary-season/inspect':
      return state.apiary.some(
        (entry) => entry.lastInspectionYearIndex !== undefined,
      );
    case 'apiary-season/treat':
      return state.apiary.some((entry) => entry.miteTreatment !== undefined);
    case 'apiary-season/split-place':
      return (
        state.apiary.length > 1 ||
        state.apiary.some(
          (entry) =>
            entry.placement !== undefined || entry.placementConfigured === true,
        )
      );
    case 'apiary-season/harvest-sell':
      return (
        state.inventory.some(
          (lot) =>
            lot.productId === 'honey_extracted' &&
            lot.quantity > 0 &&
            traceabilityApiaryOrigin(lot),
        ) ||
        state.apiary.some(
          (entry) => entry.lastHoneyHarvestYearIndex !== undefined,
        ) ||
        ledgerMemoMatches(state, (memo) =>
          memo.startsWith('Sell livestock product honey_extracted'),
        )
      );
    case 'livestock-herd/acquire':
      return (
        herdMovementRecorded(state, ['purchase']) ||
        ledgerMemoMatches(state, (memo) => memo.startsWith('Buy '))
      );
    case 'livestock-herd/housing':
      return (
        (state.housings ?? []).length > 0 ||
        (state.paddocks ?? []).length > 0 ||
        herdCareTaskRecorded(state, ['bedding', 'clean', 'pen_cleaning'])
      );
    case 'livestock-herd/feed-water':
      return (
        state.livestock.some(
          (herd) =>
            herd.care?.lastFedYearIndex !== undefined ||
            herd.care?.lastWaterCheckYearIndex !== undefined,
        ) || herdCareTaskRecorded(state, ['feed', 'water'])
      );
    case 'livestock-herd/health':
      return (
        state.livestock.some(
          (herd) =>
            (herd.treatments ?? []).length > 0 ||
            (herd.vaccinations ?? []).length > 0,
        ) || herdCareTaskRecorded(state, ['vaccinate', 'deworm', 'vet'])
      );
    case 'livestock-herd/breed':
      return (
        state.livestock.some(
          (herd) =>
            herd.breeding?.status === 'bred' ||
            herd.lastFarrowingDay !== undefined ||
            herd.colostrum?.lastBirthYearIndex !== undefined ||
            herd.colostrum?.lastFedYearIndex !== undefined,
        ) || herdCareTaskRecorded(state, ['breeding'])
      );
    case 'livestock-herd/growth':
      return (
        state.livestock.some((herd) => herd.avgWeightKg !== undefined) ||
        herdCareTaskRecorded(state, ['shear'])
      );
    case 'livestock-herd/pasture':
      return (
        (state.paddocks ?? []).length > 0 ||
        herdCareTaskRecorded(state, ['move_herd'])
      );
    case 'livestock-herd/manure':
      return (
        (state.extendedSystems?.compliance?.manureApplicationRecords ?? [])
          .length > 0
      );
    case 'livestock-herd/market':
      return (
        herdMovementRecorded(state, ['sale']) ||
        ledgerMemoMatches(state, (memo) =>
          memo.startsWith('Sell livestock product'),
        )
      );
    case 'livestock-herd/records':
      return state.livestock.some(
        (herd) =>
          herd.premisesId !== undefined || (herd.movements ?? []).length > 0,
      );
    case 'value-added/cleanout':
      return valueAddedBatchExists(state, () => true);
    case 'value-added/label':
      return valueAddedBatchExists(state, () => true);
    case 'value-added/traceability':
      return valueAddedBatchExists(
        state,
        (batch) => batch.sourceLotId !== undefined,
      );
    case 'value-added/withdrawal':
      return valueAddedBatchExists(
        state,
        (batch) => batch.withdrawalCheckedTick !== undefined,
      );
    case 'value-added/sell':
      return ledgerMemoMatches(
        state,
        (memo) =>
          memo.startsWith('Spot sale: processed_') ||
          memo.startsWith('Sell livestock product processed_'),
      );
    case 'value-added/expired_disposal':
      return ledgerMemoMatches(state, (memo) =>
        memo.startsWith('Expired finished-good disposal:'),
      );
    default:
      return false;
  }
}

/** True when a lot carries an apiary origin marker (harvest lineage). */
function traceabilityApiaryOrigin(
  lot: FarmState['inventory'][number],
): boolean {
  const origin = (lot as { origin?: unknown }).origin;
  return (
    origin !== null &&
    typeof origin === 'object' &&
    typeof (origin as { apiaryId?: unknown }).apiaryId === 'string' &&
    ((origin as { apiaryId?: string }).apiaryId as string).length > 0
  );
}

/**
 * State-derived evidence for the direct-tool value-added production duty: a
 * live `valueAdded.batches` row with a source-lot lineage and a production day
 * inside the chain season, or an operations-log row bound to that batch id.
 * Purpose: the production duty is written by a direct engine helper, not a
 * work order, so the audit cannot require one. Owner: chain-audit; Sync: no
 * caller flag is trusted here — only persisted batch/lineage/log state.
 */
function valueAddedProductionEvidence(
  state: FarmState,
  chain: { readonly seasonStartDay?: number; readonly seasonEndDay?: number },
): boolean {
  const batches = state.extendedSystems?.valueAdded?.batches ?? [];
  if (batches.length === 0) return false;
  const seasonStart = chain.seasonStartDay ?? 1;
  const seasonEnd = chain.seasonEndDay ?? 365;
  const log = state.extendedSystems?.operationsLog ?? [];
  return batches.some((batch) => {
    if (batch.spoiled) return false;
    const logged = log.some(
      (entry) =>
        entry.targetId === batch.id &&
        entry.yearIndex === state.clock.yearIndex &&
        entry.day >= seasonStart &&
        entry.day <= seasonEnd,
    );
    if (logged) return true;
    const inSeason =
      batch.producedYearIndex === state.clock.yearIndex &&
      batch.producedDay >= seasonStart &&
      batch.producedDay <= seasonEnd;
    if (!inSeason) return false;
    const lineageExists =
      state.inventory.some((lot) => lot.id === batch.outputLotId) ||
      (batch.sourceLotId !== undefined &&
        (state.inventory.some((lot) => lot.id === batch.sourceLotId) ||
          state.inventory.some(
            (lot) => lot.processedFromLotId === batch.sourceLotId,
          )));
    return lineageExists;
  });
}

/** Record chain audit; status and evidence come from state, never the caller. */
export function recordChainAudit(
  state: FarmState,
  input: {
    readonly chainId: string;
    readonly dutyId: string;
    readonly status: 'complete' | 'missing' | 'waived';
    readonly evidenceTool?: string;
    readonly note?: string;
  },
): FarmState {
  const chain = LIFECYCLE_CHAINS.find(
    (candidate) => candidate.id === input.chainId,
  );
  const duty = chain?.duties.find((candidate) => candidate.id === input.dutyId);
  if (duty === undefined) return state;
  if (
    input.evidenceTool !== undefined &&
    !duty.toolNames.includes(input.evidenceTool)
  ) {
    return state;
  }
  const hasEvidence = dutyEvidenceFor(state, input.chainId, input.dutyId);
  const status =
    input.status === 'waived'
      ? (input.note ?? '').trim().length > 0
        ? 'waived'
        : 'missing'
      : hasEvidence && input.status === 'complete'
        ? 'complete'
        : 'missing';
  const records = state.chainAudit?.records ?? [];
  const duplicateIndex = records.findIndex(
    (entry) =>
      entry.chainId === input.chainId &&
      entry.dutyId === input.dutyId &&
      entry.yearIndex === state.clock.yearIndex &&
      entry.day === state.clock.day,
  );
  const record: ChainAuditRecordState = {
    id:
      duplicateIndex >= 0
        ? (records[duplicateIndex]?.id ??
          uniqueId(
            `AUD-${state.clock.yearIndex}-${state.clock.day}-${input.dutyId}`,
            records,
          ))
        : uniqueId(
            `AUD-${state.clock.yearIndex}-${state.clock.day}-${input.dutyId}`,
            records,
          ),
    chainId: input.chainId,
    dutyId: input.dutyId,
    status,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    ...(input.evidenceTool === undefined
      ? {}
      : { evidenceTool: input.evidenceTool }),
    ...(input.note === undefined ? {} : { note: input.note }),
  };
  const nextRecords =
    duplicateIndex >= 0
      ? records.map((existing, index) =>
          index === duplicateIndex ? record : existing,
        )
      : [...records, record];
  const wasCompleteThisYear = records.some(
    (entry) =>
      entry.chainId === input.chainId &&
      entry.dutyId === input.dutyId &&
      entry.yearIndex === state.clock.yearIndex &&
      entry.status === 'complete',
  );
  const next: FarmState = {
    ...state,
    chainAudit: {
      records: nextRecords.slice(-MAX_CHAIN_AUDIT_RECORDS),
      lastAuditYearIndex: state.clock.yearIndex,
      lastAuditDay: state.clock.day,
    },
  };
  // An advertised duty carries operator minutes; charge them once when the
  // duty becomes complete for the year so the cost is real and has one owner.
  return status === 'complete' && !wasCompleteThisYear
    ? chargeDutyMinutes(next, duty.timeCostMinutes)
    : next;
}

/** Charges a completed duty's operator minutes to the shared owner-day budget. */
function chargeDutyMinutes(state: FarmState, minutes: number): FarmState {
  if (!(minutes > 0)) return state;
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) return state;
  const hours = minutes / 60;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        ...wellbeing,
        workedHoursToday: Math.min(
          MAX_DAILY_WORKED_HOURS,
          (wellbeing.workedHoursToday ?? 0) + hours,
        ),
      },
    },
  };
}

/** Chains the farm's persisted enterprises make applicable this season. */
export function applicableChainIdsForState(state: FarmState): Set<string> {
  return new Set(
    LIFECYCLE_CHAINS.filter((chain) => chainApplicableToFarm(chain, state)).map(
      (chain) => chain.id,
    ),
  );
}
