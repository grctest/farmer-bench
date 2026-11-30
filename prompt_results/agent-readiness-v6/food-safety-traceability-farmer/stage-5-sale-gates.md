# Stage 5 — Sale gates (food-safety farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`manage_livestock action=sell`, `sell_product`, `send_to_processing`, processor queues, direct/finished-good sales, grain inspection: withdrawal, quarantine, standstill, movement-certificate, traceability and failed-test parity.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Sale entries at `registry-livestock.ts:2202`, `registry-livestock-sales.ts:357`, `markets.ts:674,695`. | source-verified |
| Reachable | Gate prerequisites enforced before mutation; enabling tools returned in rejection data. | source-verified |
| Executed | `livestockSaleGate:290`, `lotFoodSafetyBlock:112`, `residueTestAcrossLots:233`, finished-good gates at four outlets. | source-verified |
| Effective | One shared gate prevents caller-forged codes; H-37-1 species-wide withdrawal scalar. | source-verified |
| Observable/recoverable | Structured `LivSaleGateResult` with `enablingTool`; non-destructive rejection. | source-verified |
| Settled/durable | Cash, inventory removal and fine markers post once; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Retry after withdrawal expiry succeeds; guard paths fail safely; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `manage_livestock action=sell`, `sell_product`, `send_to_processing`, `sell_finished_good_lot`, direct and elevator channels.
- **Registration/availability:** sales entries in livestock/markets/market-channels registries; `TOOL_REGISTRY:579`.
- **Handler:** `registry-livestock.ts#sellLivestock:2202`; `registry-livestock-sales.ts#sellLivestockProduct:357`; `registry/markets.ts#sellFinishedGoodLot:116`.
- **Engine mutation:** `livestock-sale-gate.ts#livestockSaleGate:290`, `#lotFoodSafetyBlock:112`, `#livestockResidueTest:133`; traceability block at `registry-livestock-sales.ts:599-611`; finished-good gates `market-system.ts:1185`, `market-channels.ts:638,675`, `markets-specialty.ts:995`, `markets.ts:178`.
- **Scheduler/Night caller:** inspection defect reveal `elevator.ts:743`; delivery/receivable settlement in `market-system.ts`.
- **Persisted state/invariants:** lot removal, cash/receivable posts, fine markers; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702` surfaces holds and next enabling tool; `get_market_prices`/`get_food_safety_status`.
- **Ledger/NAV:** `postLedgerEntry:141`; `scoreFarmRun:968`.
- **Exact symbols:** as listed above; all current at HEAD `b170effb`.

## Positive path
Sell a traceable lot after withdrawal expiry; assert cash posts once and inventory is removed.

## Negative / guard path
Sell during withdrawal or with an untraceable lot; assert a specific block with an enabling tool and no cash/inventory mutation. Known gap: H-37-1 lets a treated same-species herd block a clean lot through the shared scalar.

## Findings raised in this stage
H-37-1 (High, execution order/all-outlet effect). M-37-3 parity is fixed; no other sale-gate defect reproduces.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — H-37-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
