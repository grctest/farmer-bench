# Stage 7 — Sale and profit

All sale outlets enforce the shared gate on state-derived prices/quantities; a fixed-seed 365-day margin is not verifiable from source alone. Evidence: **source-verified** for gates; economic result **not verifiable**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `sell_product wool|lamb`, `process_livestock`, live sell/auction/processor, `send_to_processing` |
| Reachable | Pass | inventory/lots, standstill/quarantine/withdrawal gates, certifications |
| Executed | Pass | `sellLivestockProduct`, `manageLivestockDepth`, `marketsToolEntries` post one sale |
| Effective | Pass | `livestockSaleGate` is the shared authority; caller price overridden |
| Observable | Pass | gate codes and enabling tools disclosed; receipt ids |
| Settled/durable | Pass | one cash/receivable + inventory + NAV posting per sale |
| Repeatable | Pass | duplicate lot/receipt refused; second cycle works by source |

## Complete trace

- **Public tool / schema:** `sell_product` (wool/lamb), `process_livestock`, `manage_livestock sell/auction/processor_delivery`, `send_to_processing`.
- **Registration / predicate:** `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#speciesForLivestockProduct`, `tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`, `tools/registry/markets.ts#marketsToolEntries`; `availableToolsForState` gates certifications.
- **Handler:** `sell_product` filters `state.inventory` (registry-livestock-sales.ts:489) — F12-03 means `husbandry_task shear` wool is invisible here until collect.
- **Engine mutation:** `engine/livestock-sale-gate.ts#livestockSaleGate` enforces standstill/quarantine/withdrawal/movement-cert parity; `postLedgerEntry` posts cash/receivable once.
- **Scheduler / Night:** `settleReceivablesNight`, lifecycle passes settle receivables.
- **Persisted state / invariants:** inventory, ledger, receivables; `assertLivestock`, `assertStateInvariants`.
- **Observation / alert:** gate codes and enabling tools in sale results.
- **Ledger / NAV:** one settlement; `scoreFarmRun`/`computeNav` include herd value, debt, cash, inventory.
- **Source symbols:** `engine/livestock-sale-gate.ts#livestockSaleGate`; `registry-livestock-sales.ts#sellLivestockProduct:489/#speciesForLivestockProduct`; `engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** source-verified for gates; no runtime-probed profitability claim.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
