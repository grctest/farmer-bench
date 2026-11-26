# Stage 8 — Products and quality grading

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_product`, `send_to_processing`, `process_livestock`, `manage_livestock action:sell` all registered and provider-visible. |
| Reachable | PASS | Herd-gated / livestock-domain gated; inventory lots required for `sell_product`. |
| Executed | PASS | Lots minted, gate checked, ledger posted. |
| Effective | **FAIL** | Grade hardcoded `A`; no weight/EPD/condition grading for calf or cull cow; catalogue price flat per head. |
| Observable / recoverable | PASS | Sale-gate codes, delivery-rejection reasons, `UNKNOWN_PRODUCT`, `INSUFFICIENT_INVENTORY`. |
| Settled / durable | PASS | Cash/receivables and inventory credits post once; `headAlreadyRemoved` prevents double head write-down. |
| Repeatable / economical | UNVERIFIED | No probe; economic differentiation between grades does not exist. |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `sell_product` args `product`, `quantity|qty`, `channel`, `schedulePickup`, `pickupDay`, `head|headCount` — `tools/registry/markets.ts:539-569`, `tools/livestock/registry-livestock-sales.ts:258-296`; `send_to_processing` args `species`, `headCount`, `pickupDay` — `markets.ts:929-975`; `process_livestock` args `herdId`, `headCount`, `product`, scope ids — `tools/registry/animal-care.ts:775-829`. Caller price keys rejected via `PRODUCT_PRICE_ARGS` — `registry-livestock-sales.ts:156-166,283-295`. |
| Registration / availability | `sell_product`/`send_to_processing` in `LIVESTOCK_ONLY_TOOLS` — `tools/registry.ts:485-516`; `process_livestock` `available: livestock.length>0`, `prerequisite:'livestock'` — `animal-care.ts:779-780`. |
| Dispatch | `invokeTool` — `runner/dispatcher.ts:798`; `validateToolArgs` — `runner/tool-validation.ts:39`. |
| Handler | `sellLivestockProduct` — `registry-livestock-sales.ts:258-1041`; `process_livestock` inline invoke — `animal-care.ts:783-944`; `sellLivestock` (live head) — `registry-livestock.ts:1434-1701`; `send_to_processing` — `markets.ts:936-1140`. |
| Engine mutation | `process_livestock` mints inventory lot with `quantity`, `unit`, `valueCents`, **`grade:'A'`** — `animal-care.ts:919-929`; `removeHead` + transfer movement `:888-896`; ledger `inventory`/`livestock` `:898-914`. `sellLivestockProduct` degrades lots `:819-839`, removes head only when a lot is `headAlreadyRemoved`-free `:848-910`. |
| Scheduler / Night caller | `send_to_processing` books a `scheduled` pickup item; Night `createLivestockSystem.run` applies `processorPickupOutcome` on due day — `engine/livestock.ts:597-656`, discounting amount and rescheduling; reputation adjusted `:672-679`. |
| Persisted state + invariants | `state.inventory` lots with `grade`, `sourceHerdId`, `headAlreadyRemoved`; sale gate output `weanedHead`, `navCents` — `livestock-sale-gate.ts:145-170`; invariants — `state/invariants.ts:89`, `state/invariants-livestock.ts:264-278`. |
| Observation / alert | `weightClassAdvice`, `cashBidCents` — `engine/market-rhythm.ts` (`lat.md/events-markets.md:40`); `gradeMultiplier` — `engine/market-sale-paths.ts`; `PROCESSOR_PICKUP_MISSED` notice — `livestock.ts:638-648`. |
| Ledger / NAV | `sellLivestockProduct` posts `cash|receivables` debit, `inventory` credit, `livestock_sales` balancing — `registry-livestock-sales.ts:911-943`; `weanedPremiumCents` from `herd.weanedHead` `:804-817`; `navCents` from `weanedHerdNavCents` `:976-980`. |

## Product truth (catalog, `source-verified`)

| Product | ID | Price | Source |
|---|---|---|---|
| Beef calf | `beef-calf` | 150000¢/head | `catalog/data/products/livestock.json:115-129` |
| Cull cow | `cull-cow` | 140000¢/head | `catalog/data/products/livestock.json:147-160` |
| Manure | `manure` | via `apply_manure`, no per-kg sale price in scope | `animals.json:47` |
| Weaned calf alias | `weaned_calf` | **no catalog product row** | `speciesForLivestockProduct` maps it regardless — `registry-livestock-sales.ts:103-105,142-146` |

## Assessment of the prompt's specific questions

- **Weaned calf reaches a grade from persisted weight, EPD frame and health via `processorDeliveryAcceptance`?** **No.** `processorDeliveryAcceptance` (`engine/livestock-processing.ts:623-665`) returns `accepted` and `priceMultiplier` only — no grade. `process_livestock` hardcodes `grade:'A'` (`animal-care.ts:927`). EPDs never reach weight (`livestock-cohorts.ts:1151`, `:594-613`). `source-verified`.
- **Cull cow grade reflects condition?** No — same hardcoded `A`; condition instead affects `defaultCullPriceCentsPerHead` in the **live-head** `sellLivestock` path only (`registry-livestock.ts:1457-1465`, `livestock-breeding.ts#cullValueCents:82-102`). `source-verified`.
- **No caller can override weight/grade/price?** Price keys are rejected (`registry-livestock-sales.ts:283-295`); `send_to_processing` reports caller weight keys as ignored (`markets.ts:1096-1108`); `process_livestock` ignores caller price. But caller-supplied `daysSinceBirth`/`weightKg` in the **wean** action are trusted (BC-02). `source-verified`.
- **`livestockSaleGate` gates shipment and withdrawn/diseased cannot ship as premium?** Yes — unified gate at `registry-livestock-sales.ts:213-255`, `markets.ts:991-1023`, `animal-care.ts:840-869`; residue test can reject/fine (`:453-529`). `source-verified`.

## Findings

- **BC-03 (High)** — no condition/weight/EPD-derived grade; grade `A` is unconditional. Fix: derive grade in `tools/registry/animal-care.ts#process_livestock invoke` from `herd.avgWeightKg`/`conditionScore`/`herdWelfare` via a new engine helper, and call `processorDeliveryAcceptance` there.
- **BC-11 (Medium)** — `weaned_calf` alias advertised but not a catalog product → `sell_product product:'weaned_calf'` returns `UNKNOWN_ID` (`registry-livestock-sales.ts:296-301`). Fix: either add the product to `catalog/data/products/livestock.json` or remove the alias from `speciesForLivestockProduct`/`WEANED_LIVESTOCK_PRODUCTS`.

## Regression scenarios

- Positive: after fix, a thin (BCS 2) beef cow processed as `cull-cow` should mint a lower grade and lower `productQualityMultiplier` than a BCS-4 cow; today both are `A`/1.0. (Proposed.)
- Negative: caller passes `priceCents:999999` to `sell_product` → `INVALID_SALE` with `field` named; `weaned_calf` → `UNKNOWN_ID` (BC-11 negative case). (Proposed.)
