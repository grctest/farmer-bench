# Stage 5: Sale gates — food-safety-traceability-farmer

## Stage verdict

Partially functional (outlets registered; ordering and caller-price gates mixed — source-verified)

## Scope

Compare `manage_livestock action=sell`, `sell_product`, `send_to_processing`, processor queues, direct/finished-good sales and grain inspection; withdrawal, quarantine, standstill, movement-certificate, traceability and failed-test parity in order and settlement.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `sellLivestock`, `sellLivestockProduct`, `send_to_processing`, `sell_spot`/`sellFinishedGoodLot`, logistics sale tools — single registered entries | source-verified |
| Provider schema / fallback / aliases | Handlers read product/qty/price; caller price is rejected or ignored on grade-based paths; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/external-labor/prerequisite gating; typed rejection codes for every blocked sale | source-verified |
| Handler | `livestockSaleGate` is the authoritative live gate for standstill/quarantine/withdrawal/certificate across outlets | source-verified |
| Engine mutation | Gate returns a specific code and may post an evasion fine; residue test currently runs before the gate in `sellLivestockProduct` | source-verified |
| Scheduler / Night caller | Delivery-window misses and processor queues settle in `market-system.ts` Night passes | source-verified |
| Persisted state / invariants | Sale receipts, lot removal and movement certificates are bounded and unique under invariants | source-verified |
| Observation / alert | `buildObservation` exposes sale-block reasons and enabling tools; `get_market_standing` shows buyer standing | source-verified |
| Ledger / NAV / scoring | Cash/receivables post once per sale; `computeNav` consumes graded lot value and `bankruptcyReason` gates terminal calls | source-verified |

## Positive path

A clean, traced animal sells through `sell_product` at the engine quote, the lot is removed once, cash posts once and reputation rises.

## Negative / guard path

A standstill-blocked sale returns `STANDSTILL_BLOCK` with no inventory change; a caller-supplied price is ignored; a failed residue test currently still posts a fine before the gate (M-37-2).

## Exact source citations

- src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock
- src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct
- src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate
- src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot
- src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-37-2 (Medium)** — Residue fine posts before structural sale gates.
