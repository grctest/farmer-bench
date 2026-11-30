# Stage 6 — Quality aging (bin-and-silo steward farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`advanceStoredCropQuality`, grain aging, mixing dockage, elevator moisture disposition into settled grade/value; storage-age thresholds, root-weight conversions, one writer per quality path.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Quality/moisture status reads registered. | source-verified |
| Reachable | Requires stored lots with dated history. | source-verified |
| Executed | `advanceStoredCropQuality:1005` ages lots; `grainGradeAfterAging:968` / `settlementGradeAfterStorage:1065` read persisted age. | source-verified |
| Effective | `elevatorMoistureDisposition:362` and dockage reach settled price; `rootQuantityCwt:79` handles root units. | source-verified |
| Observable/recoverable | Status discloses grade/aging and next enabling tool. | source-verified |
| Settled/durable | Grade written on lot once per path; `assertBinEntryState:361`. | source-verified |
| Repeatable/economical | Aging monotonic with storage time; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_storage_status`, `get_market_prices`, elevator/settlement reads.
- **Registration/availability:** observability/market registry; `TOOL_REGISTRY:579`.
- **Handler:** read handlers; Night quality writer.
- **Engine mutation:** `crop-quality.ts#advanceStoredCropQuality:1005`; `markets.ts#grainGradeAfterAging:968`; `elevator.ts#elevatorMoistureDisposition:362`, `#settlementGradeAfterStorage:1065`.
- **Scheduler/Night caller:** Night quality pass advances stored lots.
- **Persisted state/invariants:** lot grade/age/dockage; `assertBinEntryState:361`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** grade affects `market-sale-paths.ts#settledLotPriceCents:205`.
- **Exact symbols:** `src/farmbench/engine/crop-quality.ts:1005`; `src/farmbench/engine/markets.ts:968`; `src/farmbench/engine/elevator.ts:362,1065`; `src/farmbench/engine/market-sale-paths.ts:205`.

## Positive path
Hold a lot past an aging threshold; assert a grade downgrade reaches the settled quote.

## Negative / guard path
Sell before aging; assert full grade. Guard: only one writer updates grade per quality path in current source.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
