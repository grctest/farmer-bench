# Findings and fixes - 24 welfare premium

Severity is agent-readiness impact. Every finding cites a file/symbol chain; no runtime probe was run in this batch.

## Medium

### M1 - Published 8% premium is unreachable and the 65 boundary pays nothing
- Evidence: component maxima in `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (`livestock-welfare.ts:96-227`) sum to 98 (space 25 + housing 20 + health 20 + bedding 10 + SCC 10 + care 10 + procedure 3), so `welfarePremiumMultiplier` (`:77-93`) peaks at `1 + (33/35)*0.08 = 1.0754`. `welfareBand(65)` is `good` (`:70-71`) while the multiplier at 65 is exactly 1.
- Impact: an agent planning against `WELFARE_MAX_PREMIUM` overestimates by 0.5 points, and a "good" band at 65 earns nothing.
- Fix: normalize the component maxima to 100 (or divide `premiumShare` by the achievable maximum) and start the premium at the same score as the `good` band.

### M2 - Product welfare is priced at sale time, not production time
- Evidence: `src/farmbench/tools/livestock/registry-livestock-sales.ts:1068-1085` derives `welfareScore` from the herds' current `herdWelfare` for milk, eggs and other products; only meat-chicken uses the carried `processingQuality.welfareScore` (`:1056-1064`).
- Impact: an agent can produce under poor welfare, then spend on care just before selling and collect the premium on the whole lot; the reverse also punishes a lot produced under good welfare. The premium is a timing game rather than a production signal.
- Fix: stamp the welfare score on the lot when the product is collected/processed and settle on that stamp for every product, as meat-chicken already does.

### M3 - Below-50 penalty is nearly flat while processors reject
- Evidence: `welfarePremiumMultiplier` returns `0.9 + score/50*0.1` below 50 (`livestock-welfare.ts:79-84`), so score 49 pays 0.998 (0.2% haircut); `processorDeliveryAcceptance` rejects below 50 outright (`livestock-processing.ts:973-975`).
- Impact: the same score is nearly full price at a product outlet and unsellable at a processor. The band boundary is a cliff disguised as a smooth curve.
- Fix: either steepen the sub-floor ramp (documented), or publish the processor floor separately from the product price band so an agent can see both discontinuities.

## Low

### L1 - The 65 and 50 thresholds are not published
- Evidence: `get_welfare_report` returns `score`, `band`, `meetsMinimumStandard`, `premiumMultiplier` (`src/farmbench/tools/registry/animal-care.ts:858-900`) but not the constants (`livestock-welfare.ts:27-30`; `livestock-constants.ts:7`).
- Fix: include `premiumFloor`, `minimumStandard` and `maxPremiumPct` in the report and the herd welfare block (`observe-alerts.ts:3648-3654`).

### L2 - Farm-wide standard is reported, not enforced
- Evidence: `src/farmbench/tools/livestock/registry-livestock-depth.ts:594-596` computes `farmCompliant = farmMeetsWelfareStandard(state)` but the rejection at `:604` tests only the delivered herd's score; the comment says both are gated.
- Fix: enforce it or correct the comment, and surface `belowStandardCount` in observation.

### L3 - Two different multipliers share a welfare label
- Evidence: `src/farmbench/tools/registry/markets.ts:1971-1972` reports `welfareMultiplier: deliveryAcceptance.priceMultiplier` (includes weight penalty) and `publishedWelfareMultiplier: welfarePremiumMultiplier(score)` (pure curve).
- Fix: rename to `welfareWeightAdjustedMultiplier` and `publishedWelfareMultiplier`, and report the actually applied `transportPayoutMultiplier`.

### L4 - No same-named tool for `sellLivestockProduct`
- Evidence: `sellLivestockProduct` (`registry-livestock-sales.ts:477`) is called from `sell_spot` (`markets.ts:1049`) and the direct channel (`market-channels.ts:1018`); no tool is named after it.
- Fix: document the route in the tool description or add an alias action.

### L5 - Care-unreachable components are not disclosed
- Evidence: `herdWelfare` scores space/housing/facilities from structures and defaults (`livestock-welfare.ts:105-141`); care tasks cannot move them.
- Fix: return per-component `maxPoints` and `reachableByCare` so an agent knows what husbandry can fix.

### L6 - No welfare line in reports and no violation on a plain below-floor rejection
- Evidence: the premium is embedded in `settlementStageMultiplier` (`registry-livestock-sales.ts:1236-1241`) and the processor payout (`markets.ts:1798-1805`); a below-floor delivery rejection in `registry-livestock-depth.ts:604-616` returns state unchanged, while a transport violation records one (`livestock-welfare.ts:296-302`).
- Fix: add `welfarePremiumCents` to sale responses and a per-herd yearly accumulator, and record a welfare violation on every below-floor rejection.
