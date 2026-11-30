# Gate 06 — Observable and actionable (Cherry orchard (`cherry`))

Gate 6 passes only when perennial status, block views, block alerts, and observations disclose overdue prune and thin, windows, ids, and enabling tools in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_perennial_status` and `get_perennial_profiles` surface windows before loss | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries (`get_perennial_status`, `get_perennial_profiles`) |
| Registration/availability predicate | Observation tools visible under full observability | src/farmbench/tools/registry/observability.ts |
| Handler | Views and alerts computed from persisted block state | src/farmbench/engine/perennial-blocks.ts#perennialBlockView |
| Engine mutation | Window membership computed by the shared window helper | src/farmbench/engine/perennial-blocks.ts#inWindow; src/farmbench/tools/registry/perennial-blocks.ts#careWindowData |
| Scheduler/Night caller | Alert refresh keeps late-day counts current | src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts |
| Persisted state | Prune window days 355 to 65 (wrap); thin window days 105 to 165; target load 68 | src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES |
| Observation/alert | Prune and thin alerts carry expected window, next open day, enabling tool, and late severity; frost, disease, refusal, and disposal have no alert | src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts; src/farmbench/engine/observe.ts#buildObservation |
| Recovery action | Each alert names the enabling care tool | src/farmbench/tools/registry/perennial-blocks.ts#careWindowData |
| Buyer/disposal gate | MISSING — no buyer-refusal, cold-chain, or disposal observation for low-grade lots | MISSING — refusal, cold-chain, and disposal alert for fruit lots |
| Ledger/NAV settlement | Observations never post ledger entries | src/farmbench/engine/ledger.ts#postLedgerEntry |

Verdict: Partially functional

Evidence class: source-verified
