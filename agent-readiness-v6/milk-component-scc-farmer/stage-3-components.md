# Stage 3 — Components

## Stage verdict

Partially functional. Fat/protein are derived from persisted lactation and udder state, Class III-adjusted and applied once at milk settlement; no live caller overrides the component inputs. Runtime price realization remains unprobed (source-verified; runtime not re-probed).

## Scope

Trace fat/protein derivation, Class III bases, component premiums/penalties and grade thresholds into lot value and cash.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Component pricing has no direct tool; it is consumed by `manage_livestock action=collect` and `sell_product product=milk` (both M/A/E). | source-verified |
| Provider schema / fallback / aliases | `sell_product` fallback admits `product`, `qty`/`quantity`, `channel`; price-like keys are filtered by `REJECTED_PRICE_ARG_KEYS`. | source-verified |
| Dispatcher validation | `validateToolArgs`; caller price fields rejected by `sellLivestockProduct` (`PRODUCT_PRICE_ARGS`). | source-verified |
| Handler | `registry-livestock.ts:784-792` computes components at collect; `registry-livestock-sales.ts:686-703` recomputes at sale. | source-verified |
| Engine mutation | `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents` (:450-478), `#milkSettlementMultiplier` (:487-530) using `proteinPriceAdjustmentCentsPerCwt`/`butterfatPriceAdjustmentCentsPerCwt` on `MILK_CLASS_III_BASE_CENTS_PER_CWT`, `#milkGrade` (:305-328), `#milkSettlementValueCents` (:547-555). | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts:1057` derives components nightly for observation; no Night cash posting for components. | source-verified |
| Persisted state / invariants | Lots carry base collect value; component multiplier is recomputed from herd state at sale, not stored on the lot; safe-integer inventory quantities enforced. | source-verified |
| Observation | `get_herd_status.milkFatPct/milkProteinPct`; collect result data includes `fatPct`, `proteinPct`, `componentMultiplier`, `netPriceMultiplier`, `milkGrade`. | source-verified |
| Ledger / NAV / scoring | Collect posts inventory/debt to `livestock_sales` at catalog value; `sellLivestockProduct` books the multiplier-adjusted cash once (`registry-livestock-sales.ts:704-754,817+`). | source-verified |

## Positive path

High-fat/high-protein low-SCC herds derive a net multiplier above 1; collect books a neutral-value lot and sale credits the premium-adjusted cash.

## Negative / guard path

Caller-supplied `priceCents*` is rejected as `INVALID_SALE`; sub-reference components produce a multiplier below 1 without a second grade discount.

## Citations

`src/farmbench/engine/dairy-operations.ts#deriveMilkComponents`, `#milkComponentPricing`, `#milkSettlementMultiplier`, `#milkGrade`, `#milkSettlementValueCents`; `src/farmbench/tools/livestock/registry-livestock.ts:784-808`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:666-754`.

## Stage findings

- No wiring defect confirmed for component derivation/settlement; economics remain runtime-unverified (MC-05).
