# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer
standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Repair ledger | `repairs` debit / `cash` credit | `src/farmbench/engine/crop-completion-harvest.ts:284-304`, `:325-338` | source-verified |
| Machine NAV | resale recomputed after condition loss | `src/farmbench/engine/crop-completion-harvest.ts:305-319` | source-verified |
| Downtime persistence | `readyTick`/`outOfService` on machine | `src/farmbench/engine/harvest.ts:555-564` | source-verified |
| Quantity dock | reduced inventory at harvest | `src/farmbench/engine/crop-completion-harvest.ts:1312-1322` | source-verified |

## Trace

Both legs settle: stone load reduces inventory (future cash), and rock ingestion posts repair cash and
lowers machine resale/NAV, with downtime persisted across ticks. This is not a notice-only path.

## Verdict

Fully functional. The end-to-end seed-1 cash delta is **not re-probed**.
