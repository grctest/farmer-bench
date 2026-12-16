# Verification and limits — futures position

## Checked

- `src/farmbench/engine/markets.ts` (margin/carry/convergence constants and aliases), `src/farmbench/engine/market-system.ts` (`futuresSettlementEntries`, `futuresMaintenanceFloorCents`, `depositFuturesMargin`, margin call and liquidation loop, marks), `src/farmbench/tools/registry/markets.ts` (`buy_futures`, `close_position`, `deposit_futures_margin`).
- Shared `lat.md/` finance documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes FUT-01..FUT-03 (cross-checked) |

## Confidence

High on FUT-A and FUT-C (direct code reads); medium on FUT-B intent; low on economics.
