# Stage 6 — Sale and processing

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

Compare `manage_livestock sell/auction`, `send_to_processing`, `manage_livestock collect product=pork unit=kg`, `sell_product product=pork`; authoritative sale gate, movement certificates, standstill/quarantine/withdrawal parity, integer quantities, processor capacity, receivables; curing via `process_livestock` → `build_processing_line` → `process_value_added_batch` → `sell_product`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | All sale outlets and processing tools registered once; no shadow registration. | source-verified |
| Reachable | Livestock/processing domains and inventory/certificate prerequisites. | source-verified |
| Executed | `invokeTool` routes to real sale/processing handlers. | source-verified |
| Effective | Single `livestockSaleGate` enforces standstill/quarantine/withdrawal/certificate across live, auction, product and carcass outlets; caller price/weight rejected. | source-verified |
| Observable/recoverable | Gate blockers surface specific codes with enabling tools. | source-verified |
| Settled/durable | Cash/receivable, inventory and NAV post once; processor capacity bounded. | source-verified |
| Repeatable/economical | `processValueAddedBatch`/`advanceProcessingNight` consume raw kg and settle finished goods once; shelf life enforced. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_livestock sell/auction`, `send_to_processing`, `collect product=pork`, `sell_product product=pork`, `process_livestock`, `build_processing_line`, `process_value_added_batch`.
- **Registration and availability predicate:** `markets.ts#marketsToolEntries`, `registry-livestock-depth.ts#manageLivestockDepth`, processing registry groups.
- **Handler:** `sellLivestockProduct`, `speciesForLivestockProduct`, `processValueAddedBatch` route sales and curing.
- **Engine mutation:** `livestockSaleGate` + `checkLivestockSaleAllowed` + `issueMovementCertificate` gate each outlet; `consumeInventoryQuantity` consumes lots.
- **Scheduler / Night caller:** `advanceProcessingNight` settles finished-good shelf life and receivables; `settledLotPriceCents` state-derived.
- **Persisted state and invariants:** Integer head/lot quantities; duplicate ids rejected; `assertLivestock` holds.
- **Observation / alert:** Movement-certificate, withdrawal and hold blockers with enabling tools.
- **Ledger / NAV / settlement:** Cash/receivable, inventory and NAV post once; no caller-forged price/weight/quantity.

Exact source symbols: src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed; src/farmbench/engine/livestock-movements.ts#issueMovementCertificate; src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct / #speciesForLivestockProduct; src/farmbench/engine/value-added-processing.ts#processValueAddedBatch / #advanceProcessingNight; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents.

## Positive path

Reach processor weight, deliver a certified lot, collect the receivable and cure a raw lot into a graded finished good sold via `sell_product`.

## Negative / guard path

Sell under standstill, withdrawal or without a certificate; assert a single-gate rejection with unchanged cash and intact inventory.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
