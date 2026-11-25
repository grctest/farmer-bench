# Stage 5 — Culling

## Stage verdict

Partially functional. Culling and processing sales enforce standstill, quarantine, withdrawal and movement-certificate gates across outlets, with state-derived value and genetics-adjusted depth quotes; no runtime replay of a cull sale was executed (source-verified; runtime not re-probed).

## Scope

Verify `manage_livestock action=sell|auction`, `send_to_processing` and processor queues: state-derived cull class/value, genetics premium/discount, standstill, quarantine, withdrawal, movement certificate, welfare, fees and all-outlet gate parity.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock` (`livestock.ts`), `sell_product` (`registry-livestock-sales.ts`), `send_to_processing` (`markets.ts`), market tools. | source-verified |
| Provider schema / fallback / aliases | `herdId`, `priceCents` keys; caller price rejected by engine. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `sellLivestock`, `sellLivestockProduct`, processing invoke. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`; `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` (:136); `src/farmbench/engine/livestock-genetics.ts#geneticsBookValueAdjustment` (:525, live consumers in `registry-livestock-depth.ts:136,281`). | source-verified |
| Scheduler / Night caller | Processor queues settle on Night passes. | source-verified |
| Persisted state / invariants | Herd head counts, receivables, genetics records; `assertStateInvariants`. | source-verified |
| Observation | `get_genetics`, `get_herd_status`. | source-verified |
| Ledger / NAV / scoring | Sale cash via `postLedgerEntry`; `scoreFarmRun` has no genetics bucket. | source-verified |

## Positive path

The agent culls a healthy, non-liened animal; gates pass, a state-derived value with genetics premium posts cash and head count drops.

## Negative / guard path

A quarantined or within-withdrawal animal is refused at every outlet; caller price is ignored. No new defect confirmed.

## Citations

`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` (:136); `src/farmbench/engine/livestock-genetics.ts#geneticsBookValueAdjustment` (:525); `src/farmbench/tools/livestock/registry-livestock-depth.ts:136,281`.

## Stage findings

Earlier full sale-gate chain (BG-08) is closed in current source (source-verified).
