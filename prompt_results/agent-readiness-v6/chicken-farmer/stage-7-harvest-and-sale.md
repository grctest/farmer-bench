# Stage 7 — Harvest and sale

**Question:** Do egg collection preserve the egg/dozen conversion, `process_livestock` mint `spent-hens`/`meat-chicken` lots, and all outlets enforce the same sale gates with one-time cash/receivable/NAV posting?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Egg/dozen conversion is engine-owned | `src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 485–487 (`unitsPerPriceUnit = 12` when catalog unit is `dozen`, lot unit becomes `egg`) | source-verified | Pass |
| Egg price uses persisted shell/housing quality, not caller labels | `registry-livestock-sales.ts#eggShellQualityMultiplier` line 213, `#eggHousingPremiumMultiplier` line 240; caller `eggPremium` keys ignored (lines 377–378) | source-verified | Pass |
| `process_livestock` mints saleable finished-good lots | `src/farmbench/tools/registry/animal-care.ts` description line 1020; product mapping `layer → spent-hens`, `broiler → meat-chicken` (`registry-livestock.ts:315–316`, `animal-enterprises.ts:130–131`) | source-verified | Pass |
| `send_to_processing` uses receivables, distinct from minted lot sale | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue`; engine gate at `livestock-sale-gate.ts:274` | source-verified | Pass |
| Live cull/auction and processor delivery share the gate | `lat.md/v6-remediation.md` states `removeHeadAndValue` (`engine/livestock-value.ts:129`) is the single write-down used by all outlets | source-verified | Pass |
| All honey/poultry lot holds are checked at sale | `apiarySaleBlocked` for honey; `lotFoodSafetyBlock` (`livestock-sale-gate.ts:111`) for other lots | source-verified | Pass |
| Caller prices are ignored at product sale | `PRODUCT_PRICE_ARGS` documented in `lat.md/tool-plumbing.md` and echoed as `ignoredArgs` in `sellLivestockProduct` | source-verified | Pass |

## Trace

- **Tools:** `manage_livestock action:collect` (eggs into inventory), `process_livestock` (mint lots), `sell_product`, `send_to_processing`, `manage_livestock action:sell|auction|processor_queue`.
- **Handler:** `registry-livestock-sales.ts#sellLivestockProduct` line 356 resolves species via `speciesForLivestockProduct` (line 104), applies quality multipliers, calls the shared gate, posts cash/receivable once.
- **Engine mutation:** inventory quantity decrement, cash or receivable posting, head write-down via `removeHeadAndValue`.
- **Observation:** sale result includes `ignoredArgs`; lot provenance from `processedLotProvenance` (`livestock-value.ts:204`).
- **Ledger/NAV:** one posting; scored through `engine/scoring.ts#scoreFarmRun` line 968.

## What works

The dozen→egg conversion is preserved in the sale path, so an advertised `eggs` lot denominated in dozens by the catalog is settled per egg without a unit mismatch. Finished-good lots are minted with catalog-derived prices and consumed exactly once; the shared livestock sale gate prevents a withdrawal- or standstill-blocked bird from being sold through a different outlet.

## What is broken or missing

`send_to_processing` produces a receivable (settled later) while `process_livestock` produces an immediately saleable lot; both are advertised under livestock sales and an agent can confuse them. The egg/dozen conversion is correct in `sellLivestockProduct` but the collect action's inventory unit is set by the herd's product registration, so an agent that buys a non-standard egg SKU can create a lot whose unit the sale path does not recognize. No runtime probe verified one-time posting for a layer season.

## Fix

Add a `settlementKind` field to both `process_livestock` and `send_to_processing` success payloads (`lot` vs `receivable`) with the due day for receivables, and validate egg lot units against the catalog dozen conversion at `collect` time with a specific `UNIT_MISMATCH` code.

## Regression scenarios

- **Positive:** collect 24 eggs → sell `eggs` → exactly two dozen-priced units of cash, one inventory decrement, no head write-down.
- **Negative:** sell spent hens inside a withdrawal window → gate refusal at every outlet, inventory and cash unchanged.
