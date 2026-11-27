# Stage 7 — Profit

## Stage verdict

Not verifiable. Cost and quality effects are wired into grade, lot value, sale cash and NAV in current source, but a source-only audit cannot establish persona economics, and no weed-program profitability band exists.

## Scope

Trace chemical, mechanical, tillage, fuel, labour and yield effects into harvest grade, lot value, sale cash and NAV; compare rotated chemistry, mechanical control and a treadmill-chemistry control.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `sell_spot`/`settle_elevator` in `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; logistics tools in `#logisticsToolEntries`. | source-verified |
| Provider schema / fallback / aliases | Sale args/lot ids in fallback keys; caller price rejected by engine. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `sellSpotLot`, elevator settlement handlers. | source-verified |
| Engine mutation | `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`; `#harvestGrade` in `src/farmbench/engine/harvest.ts`. | source-verified |
| Scheduler / Night caller | Harvest and sale completion settle once per lot. | source-verified |
| Persisted state / invariants | Ledger postings, inventory lots, receivables; `assertStateInvariants`. | source-verified |
| Observation | `buildObservation` profitability opportunities. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. | source-verified |

## Positive path

A rotated-chemistry or mechanical-control season lowers seedbank and weed pressure, so `refinedRotationQualityFactor` raises grade, `settledLotPriceCents` values the graded lot, and `sellSpotLot` posts cash once.

## Negative / guard path

A treadmill-chemistry season accrues resistance and under-dose penalties, lowering grade and sale price; caller-supplied prices are rejected. No runtime comparison was executed.

## Evidence labels

Committed artifacts record seed 1 unprofitable and seeds 2–3 profitable with flags verified bidirectionally, but no persona-specific weed band; that is a committed-artifact / historical lead, not current runtime proof.

## Citations

`src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`; `src/farmbench/engine/harvest.ts#harvestGrade`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Stage findings

- **WF-03 — High (design) — not verifiable:** no fixed-seed persona run establishes profitability; source-only audit cannot close this.
