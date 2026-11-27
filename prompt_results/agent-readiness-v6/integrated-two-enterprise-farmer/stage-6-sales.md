# Stage 6 — Sales

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

Settle both outputs through their proper tools (`sell_spot`, `sell_forage`, `sell_product`, or apiary harvest/sale paths) without cross-contaminating lots or bypassing withdrawal, lien, or quality gates.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | each sale tool registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `lotId`, `product`, `quantity`, `quantityKg` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed; caller price keys in rejected set |
| Handler | markets/livestock invokes | engine-derived pricing |
| Engine mutation | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/livestock-sale-gate.ts` | lot consumption and cash posting |
| Scheduler / Night caller | none (synchronous sales) | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | integer quantities, unique ids |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | sale outlets visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | cash once per lot |

## Positive path

Crop/hay lots sell through `sell_spot`/`sell_forage` at catalog prices with quality/RFV adjustment; honey and livestock products sell through species outlets. `sell_product` returns a redirect (`['sell_spot','settle_elevator']`) for crop products rather than minting a livestock sale.

## Negative / guard path

Lien release, withdrawal hold, movement certificate, and quality gates are enforced per outlet; caller-supplied price keys are in `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` and ignored by sale handlers. Missing/depleted lots return `NO_SUCH_LOT`/validation errors.

## Findings

No stage-specific finding.
