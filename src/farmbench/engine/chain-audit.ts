/** Lifecycle-chain duty completion and missing-record audit rows. */
import { uniqueId } from '../core/ids.ts';
import {
  LIFECYCLE_CHAINS,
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
/** Chain audit report. */
export function chainAuditReport(state: FarmState): ChainAuditReport {
  const records = state.chainAudit?.records ?? [];
  const rows: ChainAuditRow[] = [];
  for (const chain of LIFECYCLE_CHAINS) {
    for (const duty of chain.duties) {
      const record = [...records]
        .reverse()
        .find((row) => row.chainId === chain.id && row.dutyId === duty.id);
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
  return {
    rows,
    records,
    summary,
    lastAuditYearIndex: state.chainAudit?.lastAuditYearIndex ?? null,
    lastAuditDay: state.chainAudit?.lastAuditDay ?? null,
    traceable: chainAuditTraceable(summary),
  };
}

/** Audit completeness consumed by traceability-gated residue tests. */
export function chainAuditTraceable(
  summary: Pick<ChainAuditReport['summary'], 'complete' | 'total'>,
): boolean {
  return summary.total > 0 && summary.complete === summary.total;
}

/** Duty evidence derived from completed work and filed operations-log rows. */
function dutyEvidenceFor(
  state: FarmState,
  chainId: string,
  dutyId: string,
): boolean {
  const chain = LIFECYCLE_CHAINS.find((candidate) => candidate.id === chainId);
  const duty = chain?.duties.find((candidate) => candidate.id === dutyId);
  if (duty === undefined) return false;
  const fromWorkOrder = state.workOrders.some(
    (order) =>
      order.status === 'complete' &&
      (order.operation === dutyId || duty.toolNames.includes(order.operation)),
  );
  if (fromWorkOrder) return true;
  if (chain === undefined) return false;
  return (
    chainId === VALUE_ADDED_CHAIN.id &&
    dutyId === VALUE_ADDED_PRODUCTION_DUTY_ID &&
    valueAddedProductionEvidence(state, chain)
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
    const logged = log.some((entry) => entry.targetId === batch.id);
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
  return {
    ...state,
    chainAudit: {
      records: nextRecords.slice(-MAX_CHAIN_AUDIT_RECORDS),
      lastAuditYearIndex: state.clock.yearIndex,
      lastAuditDay: state.clock.day,
    },
  };
}
