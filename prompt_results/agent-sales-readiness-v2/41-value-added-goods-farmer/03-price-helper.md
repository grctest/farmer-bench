# Price helper

## Scope

Does `finishedGoodPriceCentsPerKg` have live callers, and does it set the price the finished-good sale settles from?

## What works

`finishedGoodPriceCentsPerKg` (`src/farmbench/engine/value-added-processing.ts:211-220`) is the engine-owned register price. It returns `PROCESSING_LINES[kind].salePriceCentsPerKg` only for `processed_<kind>` ids and `undefined` otherwise. It is **not** dead code: every finished-good read and settlement path calls it.

| Live caller | Use |
|---|---|
| `src/farmbench/tools/registry/markets.ts:185` (`sellFinishedGoodLot`) | `registerPriceCentsPerKg = finishedGoodPriceCentsPerKg(product)`; passed to `sellSpotLot` as the settlement price and reference |
| `src/farmbench/tools/registry/markets.ts:1387` (`sell_product`) | Detects a finished-good product and routes to `sellFinishedGoodLot` |
| `src/farmbench/tools/registry/market-channels.ts:548` (`sell_direct`) | Resolves `finishedPrice` and uses it as `basePrice` at `:1253`; channel premium is applied on top |
| `src/farmbench/tools/registry/value-added-processing.ts:259` (`get_value_added_status`) | `salePriceCentsPerKg` and `expectedRevenueCents` for every finished lot |
| `src/farmbench/engine/observe-alerts.ts:2737` (`valueAddedObservation`) | `registerPriceCentsPerKg` and `estimatedRevenueCents` in `observation.valueAdded.finishedLots` |
| `src/farmbench/engine/observe-views.ts:1633` (`buildSalesObservationSlices`) | Quotes a finished-good lot at the register price instead of the grain market price |

Probe-verified values (`PROBE line-economics`): cheese 8,500; butter 9,500; canning 1,200; freezing 1,500; curing 3,000; bouquet 4,200; wreath 3,600; dried_flowers 5,800 c/kg. The probe confirmed the sale actually settles at this number: `sell_product` on the 11 kg cheese lot reported `priceCentsPerKg: 8500` and `revenueCents: 93500` (probe `PROBE sell-product-in-date`), exactly `11 × 8500`.

The direct-channel path also uses the register as `basePrice` and then applies the channel's standing-scaled premium: on `direct_csa` (22% headline, standing 50 → 11%) the probe paid `priceCentsPerUnit: 9435` for cheese (`PROBE sell-direct-in-date`). That is a documented channel premium, not a caller price.

Caller-supplied price marks are not part of the helper input; the helper only takes the product id.

## What is broken or missing

- **The helper is not a public tool symbol.** `sellFinishedGoodLot` is module-private (`markets.ts:170`); the public sale surface is `sell_product` (and the parallel `sell_direct` branch). The prompt's named symbol is reachable via a live caller chain, not as a standalone tool.
- **Price is grade-blind for non-flower finished goods.** `sellFinishedGoodLot` uses the flat register price for every non-flower finished lot, even when the batch's `sourceGrade`/`grade` is downgraded. A `sample` milk lot processed into cheese sold at the full 8,500 c/kg register in the probe ([probes-current/probe-grade.seed1.out](probes-current/probe-grade.seed1.out)); `sell_product` and `sell_direct` both paid the register. This is currently documented as intentional in a code comment ("Other finished goods stay grade-blind", `markets.ts:216-220`), but it means a grade-discounted raw input carries no sale-price penalty after processing.
- **No published receiver for an unknown `processed_*` kind.** `finishedGoodPriceCentsPerKg('processed_dragon')` returns `undefined`; `sell_product` then falls through to the crop/livestock redirect paths rather than returning a clear `UNKNOWN_PRODUCT`. This is a logging/ergonomics gap for typos, not a cash risk.

## Evidence

- Source: `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` (line 211), `#PROCESSING_LINES` (line 61); callers listed above with line numbers.
- Probe (`--seed 1`): `PROBE line-economics`, `PROBE process-batch`, `PROBE sell-product-in-date`, `PROBE sell-direct-in-date` in [probes-current/probe-value-added.seed1.out](probes-current/probe-value-added.seed1.out).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **works** — the helper has live callers and is the actual settlement price source. Grade-blindness and the private wrapper are noted as non-blocking design gaps.

