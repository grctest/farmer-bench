# Stage 7 — Profit (bin-and-silo steward farmer)

Stage verdict: **Not verifiable** (source-only). Evidence: **source-verified** mechanics; **committed-artifact** baseline.

## Scope
Compare `sell_spot`, `schedule_delivery`/`haul_load`/`settle_elevator` and direct sale paths: shrink, drying credit, grade/mycotoxin/inspection dockage, queue cost, inventory removal, cash and NAV across repeated storage cycles.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `sell_spot`, delivery/haul/settle and direct-channel actions registered. | source-verified |
| Reachable | Graded lots and delivery windows required; caller price rejected. | source-verified |
| Executed | `settledLotPriceCents:205` is the quote/settlement authority at all outlets. | source-verified |
| Effective | Shrink, moisture disposition and inspection dockage reach cash; `inspectionDefectReveal:743`. | source-verified |
| Observable/recoverable | Market/status reads disclose grade, dockage and enabling tools. | source-verified |
| Settled/durable | Inventory removal and cash post once; `assertBinEntryState:361`, `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | **Not established**: no authorized fixed-seed persona run; baseline belongs to scripted driver. | committed-artifact |

## Complete trace
- **Tool/action/schema:** `sell_spot`, `schedule_delivery`, `haul_load`, `settle_elevator`, direct-channel sales.
- **Registration/availability:** `markets.ts`, `logistics.ts`, `market-channels.ts` entries; `TOOL_REGISTRY:579`.
- **Handler:** market/logistics sale handlers.
- **Engine mutation:** inventory removal, cash/receivable posts, dockage/shrink.
- **Scheduler/Night caller:** `market-system.ts#applyDeliveryWindowMisses`, `#settleDueProcessing`.
- **Persisted state/invariants:** `assertBinEntryState:361`, `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; `scoreFarmRun:968`.
- **Exact symbols:** `src/farmbench/engine/market-sale-paths.ts:205`; `src/farmbench/engine/elevator.ts:743`; `src/farmbench/engine/market-system.ts:411`; `src/farmbench/engine/scoring.ts:968`; `docs/reference/scripted-year-baseline.json` (committed-artifact).

## Positive path (proposed, not executed)
Fixed-seed conditioned-storage season: assert lower shrink, better grade and higher NAV than neglect control.

## Negative / guard path (proposed, not executed)
Neglected storage: assert shrink/heating dockage posts once and NAV falls; M-42-3/M-42-4 distort conditioning and mixing.

## Findings raised in this stage
E-42-1 (economic not verifiable). Storage support is source-verified; persona profitability is not claimed.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — E-42-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
