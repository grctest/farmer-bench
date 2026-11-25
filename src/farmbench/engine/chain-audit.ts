/** Lifecycle-chain duty completion and missing-record audit rows. */
import { uniqueId } from '../core/ids.ts';
import { LIFECYCLE_CHAINS } from './lifecycle-chains.ts';
import { loggedActionsFor } from './operations-log.ts';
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
export function dutyEvidenceFor(
  state: FarmState,
  chainId: string,
  dutyId: string,
): boolean {
  const chain = LIFECYCLE_CHAINS.find((candidate) => candidate.id === chainId);
  const duty = chain?.duties.find((candidate) => candidate.id === dutyId);
  if (duty === undefined) return false;
  const actions = loggedActionsFor(state);
  if (duty.toolNames.some((tool) => actions.includes(tool))) return true;
  return state.workOrders.some(
    (order) =>
      order.status === 'complete' &&
      (order.operation === dutyId ||
        duty.toolNames.includes(order.operation)),
  );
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
  const duty = chain?.duties.find(
    (candidate) => candidate.id === input.dutyId,
  );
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
    (record) =>
      record.chainId === input.chainId &&
      record.dutyId === input.dutyId &&
      record.yearIndex === state.clock.yearIndex &&
      record.day === state.clock.day,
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
      records: nextRecords.slice(-64),
      lastAuditYearIndex: state.clock.yearIndex,
      lastAuditDay: state.clock.day,
    },
  };
}
