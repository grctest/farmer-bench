# Stage 4: Welfare reputation to a later sale

**Verdict: PASS.** `recordWelfareReputation` moves the `processor` standing, and a later delivery reads it through the buyer-standing resolver. There is no distance/bearing seam for a processor.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Welfare writes processor standing | PASS | `recordWelfareReputation` → `recordProcessorStanding` → `adjustReputation(COUNTERPARTY.processor)` (`src/farmbench/engine/reputation.ts:404-417`, `:312-318`) |
| Later sale reads it | PASS | `getBuyerStanding(state, processor:<id>)` resolves to the base key when the per-id key is absent (`src/farmbench/engine/buyer-standing.ts:38-54`; `src/farmbench/engine/reputation.ts:326-335`) |
| Per-processor attribution | PARTIAL | the per-id key `processor:<id>` is never written; only the base key moves (`src/farmbench/engine/reputation.ts:312-318`, `:320-345`) | source-verified |
| Bounded | PASS | score clamped 0..100 (`:494-500`) |

## Trace

- Public tool/action: `send_to_processing`.
- Handler: `recordWelfareReputation` (`src/farmbench/engine/reputation.ts:404-417`).
- Engine mutation: score delta +1 when welfare ≥ 50, else `-max(1, round((50-score)/10))` (`:409-416`).
- Persisted state: `reputation.counterparties['processor']`.
- Observation: buyer terms resolve the same key (`src/farmbench/engine/observe-views.ts:1491-1511`).
- Ledger / NAV: the next sale's payout and lag.

## Note

See PR-01.
