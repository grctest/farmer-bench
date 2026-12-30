# Stage 7 — Harvest and sale

Question: do eggs and birds leave the farm through a single gated, once-only,
unit-correct settlement path at every outlet?

## Stage verdict

**Fully functional (source-verified)** — all five outlets pass the same gate,
the egg/dozen conversion is intact, and each posts once to inventory / cash /
receivables / NAV. The one pre-sale hurdle is the movement certificate (F-06).

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `manage_livestock collect`, `process_livestock`, `send_to_processing`, `manage_livestock sell`, `cull_livestock`, `sell_product` | registry entries (one each) |
| Reachable | yes — `sell_product` / `send_to_processing` are `LIVESTOCK_ONLY_TOOLS` gated on `hasDomain(state,'livestock')` (true once a herd exists); `process_livestock`/`cull_livestock` need a herd | `registry.ts:1087-1120`, `active-domains.ts` |
| Executed | yes — handlers validate lots, quantity, and convert units before pricing | `sellLivestockProduct` (`registry-livestock-sales.ts:481`) |
| Effective | yes — the shared `livestockSaleGate` gates every outlet; grading is state-derived | `livestock-sale-gate.ts` |
| Observable & recoverable | yes — refusals return specific codes with `enablingTool` | `livestockSaleEnablingTool` |
| Settled & durable | yes — one ledger posting per sale; inventory lot consumed exactly once; NAV revalues | `postLedgerEntry`, `scoring.ts` |
| Repeatable & economical | yes — outlet is repeatable; broiler margin negative (F-03) | stage 8 |

## Trace — `collect` (eggs → inventory)

| Field | Value |
|---|---|
| Handler | `collectLivestock` (`registry-livestock.ts:1200`) |
| Inputs | `{herdId, product:'eggs', unit?, inventoryLotId?}` |
| Unit handling | persisted per-head output is `productUnits` in **eggs**; `unitsPerPriceUnit = 12` for the catalog whose base price is per dozen; `valueCents = round(320 × eggs / 12)` |
| Lot | `LIV-<herd>-<year>-<day>-<phase>-<postings+1>`, `unit:'egg'`, `grade` from `eggLotGrade` (shell < 80 ⇒ `B`; range ⇒ `free-range A`; `contaminated` + `quarantined` if floor contamination) |
| Ledger / NAV | `inventory` debit / `livestock_sales` credit; inventory lot enters NAV at book value; the herd `valueCents` is unaffected by collection |
| Invariants | `assertPoultryState`; lot cleared from `productUnits` at collection |
| Observation | `poultryNextActions` names `collect` and then `sell` |
| Evidence | source-verified |

## Trace — `sell_product` (eggs / spent-hens / meat-chicken)

| Field | Value |
|---|---|
| Tool / action | `sell_product` (markets tool, `M/A/E`; one entry) |
| Handler | `sellLivestockProduct` (`registry-livestock-sales.ts:481`) |
| Validation | `PRODUCT_PRICE_ARGS` (price, priceCents, unit price, per head/kg …) refused with `INVALID_SALE` — caller economics never enter; quantity integer `≤ available`, lots filtered by `unit` |
| Gate | `livestockProductGateBlock` loops every lineage herd (via `lot.origin.herdId`) through `livestockSaleGate` (withdrawal, quarantine, standstill, certificate, broiler maturity, clinical sick) plus `lotFoodSafetyBlock` (`LOT_QUARANTINED`, `FEED_SAFETY_HOLD`) and `lotSettlementGuard` |
| Pricing | `quotedBase = catalog base` (eggs 320 c/dozen, spent-hens 150 c/head, meat-chicken 130 c/lb); `settledUnitCents` from `settledLotPriceCents` on the lot's settled grade; stage multiplier `(1+cert%) × welfare × honey × (eggs ? shellQualityMultiplier × eggHousingPremium : 1)`; web `((settledUnitCents × qty) / unitsPerPriceUnit) × multiplier` |
| Egg-specific | `shellQualityMultiplier` = min(flock avg shell/100, lot grade B 0.6 / C 0.5, else 1) with a contamination floor; `eggHousingPremium` 1.12 for free-range; `eggSourceHerd` from the lot origin |
| Settlement | cash credited (receivables only where the outlet route says so) via `postLedgerEntry`; the lot quantity decremented on the same write, so a repeat call cannot double-sell |
| NAV | inventory lot reduced by exact quantity × book value; cash increase reconciles NAV |
| Source symbols | `sellLivestockProduct`, `speciesForLivestockProduct`, `livestockSaleGate`, `eggShellQualityMultiplier`, `eggHousingPremiumMultiplier`, `settledLotPriceCents` |
| Evidence class | source-verified |

## Trace — `process_livestock` (mint `spent-hens` / `meat-chicken` lots)

| Field | Value |
|---|---|
| Tool / action | `process_livestock` (`animal-care.ts:1173`, `M/A/E`) |
| Handler | `process_livestock` branch at `animal-care.ts:1250+` |
| Gate | `livestockSaleGate` (broiler maturity `IMMATURE_BATCH` until age ≥ 49 and weight ≥ 90% × 3.5 kg; quarantine/withdrawal/certificate/clinical sick) |
| Mutation | head removed from the herd; lot minted at settled carcass basis: `meat-chicken` unit lb = `avgWeightKg × dressingShareFor('broiler') 0.72 × 2.20462`, `spent-hens` unit head; grade from `meatChickenGrade` (health, welfare ≥ 50, weight ≥ 90% target, FCR) or the generic cull ladder; value = catalog base × grade multiplier × amounts |
| Ledger / NAV | inventory debit (lot at book value) / `livestock` credit (herd `valueCents` written down); one posting |
| Retains cycle | the herd row is kept with head 0 when `poultryCycle` exists, so a new hatch/placement can repeat (BR-18 fix) |
| Source symbol | `process_livestock`, `meatChickenGrade`, `dressingShareFor`, `MEAT_DRESSING_SHARE` |
| Evidence class | source-verified |

## Trace — `send_to_processing` (receivable)

| Field | Value |
|---|---|
| Tool / action | `send_to_processing` (`markets.ts:1883`) |
| Handler | delivery to the processor; capacity = `0.6 × largest herd` capped 500 head/day (`DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`); processor acceptance `welfare ≥ 50`; `PROCESSOR_CAPACITY_OVERFLOW` when over |
| Pricing | cash on delivery for `spent-hens` (150 c/head) or broilers at `meat-chicken` base 130 c/lb × head × avgWeightKg × 0.72 dressing, grade A/B/C; late-sale discount beyond 14 days (77 days for broilers) |
| Settlement | receivable posted where the route is not cash (`receivables` ledger); state keeps a zero-head herd row with `poultryCycle` so the flock can be repopulated |
| Source symbol | `marketsToolEntries` `send_to_processing` branch; `livestockProcessingLotAmounts` |
| Evidence class | source-verified |

## Trace — live sale (`manage_livestock sell`) / `cull_livestock`

| Field | Value |
|---|---|
| Handler | `sellLivestock` (`registry-livestock.ts:2770`) |
| Gate | `livestockSaleGate` (via `cullQuoteForHerd` / gate path) |
| Pricing | state-derived `cullQuoteForHerd`: `spent_hen` class floor = `catalogSpentHenPriceCents` (150 c/head); caller-supplied class/monthsLate can only be *more* discounted (caller discounts rejected as not honoured); `procedureAdjustedSaleCents` × welfare multiplier; auction commission 200 bps + 150 c/head yardage (trusted/good seller gets the discount) |
| Settlement | cash credited net of commission; herd `valueCents` written down for the heads sold, head decremented |
| `cull_livestock` | alternative cull path (`animal-care.ts:1000+`), same gate |
| Source symbol | `sellLivestock`, `cullQuoteForHerd`, `auctionFeeSchedule`, `procedureAdjustedSaleCents` |
| Evidence class | source-verified |

## Parity and one-time-posting checks

- Every outlet calls the same `livestockSaleGate` and the same `procedureAdjustedSaleCents`
  for procedure-adjusted pricing (the unified seam introduced in this remediation).
- `sellLivestock` rejects caller price/class premium and calendar manipulation.
- `sellLivestockProduct` rejects all `PRODUCT_PRICE_ARGS`.
- `process_livestock` mints a lot at the persisted grade; the sale outlet
  re-derives the meat grade from persisted `processingQuality` (worst-of).
- Double settlement is prevented by quantity draw-down on the same write.
- Broiler `IMMATURE_BATCH` gate is shared by `sell_product`, `process_livestock`
  and `send_to_processing`, so a farmer cannot offload an under-weight broiler
  through another outlet.
- **Outstanding friction:** the movement certificate requirement (F-06) applies
  at all outlets because the purchase movement has no certificate; the refusal
  names the enabling tool.
