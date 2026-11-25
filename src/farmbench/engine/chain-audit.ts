/** Lifecycle-chain duty completion and missing-record audit rows. */
import { LIFECYCLE_CHAINS } from './lifecycle-chains.ts';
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

/** Record chain audit. */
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
  const record: ChainAuditRecordState = {
    id: `AUD-${state.clock.yearIndex}-${state.clock.day}-${(state.chainAudit?.records?.length ?? 0) + 1}`,
    chainId: input.chainId,
    dutyId: input.dutyId,
    status: input.status,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    ...(input.evidenceTool === undefined
      ? {}
      : { evidenceTool: input.evidenceTool }),
    ...(input.note === undefined ? {} : { note: input.note }),
  };
  return {
    ...state,
    chainAudit: {
      records: [...(state.chainAudit?.records ?? []), record].slice(-64),
      lastAuditYearIndex: state.clock.yearIndex,
      lastAuditDay: state.clock.day,
    },
  };
}
