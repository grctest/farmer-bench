# Stage 6 - Live path versus advisory

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is the Night path live, and does the largest overflow fine derive from state?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Night path | `advanceManureStorageNight` called from `src/farmbench/engine/finance-system.ts:198`; the finance Night runs inside `runTick`'s canonical order (`src/farmbench/engine/tick.ts:33-50`). |
| Overflow fine | Read per facility kind from `MANURE_STORAGE_KINDS[facility.kind].overflowFineCents` (`manure-storage.ts:595`) - state-derived from the kind, not a literal in the Night code. Lagoon is the largest at 18,000c. |
| Guardrail helpers | `manureStorageSafe` (alerts, spread freeboard), `manureReconciliation` (Night fill, daysToFull, alerts, status), `daysToFull`, `mmpCadenceView` all have live callers (see pit stage 6 for the exact call sites). |
| Prompt claim | The prompt says `manureStorageSafe`/`manureReconciliation` "appear to have no production callers"; current source contradicts that. |
| Exact symbols | `advanceManureStorageNight`, `MANURE_STORAGE_KINDS`, `manureReconciliation`. |

## Trace

1. Night: the storage advance fills, fines, cures and reconciles inside the tick.
2. Reads: status/observation consume the same helpers.
3. The fine amount is looked up from the kind table, so a kind change moves it.

## What holds

- Live path inside the canonical tick.
- The largest fine is state-derived (kind table).

## Gaps

None.
