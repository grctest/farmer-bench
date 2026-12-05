# Stage 1 - Orientation

## Scope

`get_records_status`, `get_observation` and `get_upcoming_obligations` must disclose
coverage, retained entries, due work, filing deadlines and enabling tools before an
audit samples them.

## Trace

- `get_records_status` is one `documents` entry, phase `*`, read-only
  (`tools/registry/records.ts:57-77`). It returns
  `coveragePct` from `operationsLogCoverage`, the last 20 retained entries, and
  `recordsDue` capped by the caller's `limit` (clamped to 0..50). Retention is 120
  entries (`engine/operations-log.ts:14`), so the readout is deliberately a window,
  not the full log.
- `get_observation` is built by `buildObservation` (`engine/observe.ts:2965`);
  `operationsLogAlerts` (`engine/operations-log.ts:310-322`) surfaces up to 12 due
  rows and `lettersAlerts` (`engine/letters.ts:440-463`) surfaces unrouted/overdue
  mail.
- `get_upcoming_obligations` is one `finance` entry, phase `*`, read-only
  (`tools/registry/finance.ts:937-1002`). It returns payables inside the horizon,
  named deadlines, planning deadlines and the FSA signup window/election deadline.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `get_records_status` | one documents entry, phase `*`, readOnly | records handler | none | none | reads `operationsLog[]`, complete work orders | itself | none | `src/farmbench/tools/registry/records.ts#recordsToolEntries`; `src/farmbench/engine/operations-log.ts#operationsLogCoverage` | source-verified | Exposed pass; Reachable pass |
| `get_observation` | observe entry, phase `*` | `buildObservation` | none | none | full state projection | log alerts, mail alerts, deadlines | none | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Exposed pass |
| `get_upcoming_obligations` | one finance entry, phase `*`, readOnly, closed schema | finance handler | none | none | scheduled items, obligations, premiums, property tax | deadlines + planning deadlines | none | `src/farmbench/tools/registry/finance.ts` (`:940`) | source-verified | Exposed pass |

## Gate assessment

- **Exposed/Reachable:** pass - all three are phase `*`, read-only, provider-visible.
- **Observable and recoverable:** pass - the status tool names coverage and due work
  and the obligation tool names deadlines and the enabling signup window. The
  20-entry display is a bounded window, consistent with the documented 120-entry
  retention.
- Others: n/a (reads).
