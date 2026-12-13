# Stage 8 - Profit

Question: can a 305-day lactation with dry-off, a calf-to-finish cycle or a replacement path pay back inside 365 days after feed, vet, manure, processing and financing, with cash/receivables/herd/NAV reconciled and a second cycle holding invariants?

## Evidence matrix

| Item | Basis | Source | Evidence |
| --- | --- | --- | --- |
| Dairy purchase | 200,000c/head | catalog animals dairy row | source-verified (catalog) |
| Peak yield | 85-100 lb/day | `CALIBRATED_DAIRY.peakYieldLbPerDay` | `calibrated-livestock.ts:210-216` |
| Lactation | 305 d, 60 d dry | `CALIBRATED_DAIRY` | `calibrated-livestock.ts:210-216` |
| Milk sale | 42c/lb catalog | products livestock milk | source-verified (catalog) |
| Class III calibration | 1,750-1,950c/cwt | `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` | `calibrated-livestock.ts:216` |
| Dairy feed | 22 kg/head/day | catalog dairy row | source-verified (catalog) |
| Feed value | 30c/kg nominal | `NOMINAL_FEED_VALUE_CENTS_PER_KG` | `livestock-reserves.ts:64` |
| Manure handling | 1c/head/Night | `MANURE_HANDLING_CENTS_PER_HEAD_DAY` | `livestock-constants.ts` |
| Cull value | weight x price x condition | `cullValueCents` | `livestock-breeding.ts:90-110` |
| Replacement premium | 60 days milk capitalised | `DAIRY_REPLACEMENT_PAYBACK_DAYS` | `dairy-operations.ts:347-430` |
| Fixed-seed margin | none | no probe | not verified |

## Source-derived arithmetic (not a run)

Dairy cow at the calibrated peak midpoint (92.5 lb/day) at the catalog 42c/lb:
`92.5 x 42 = 3,885c/day` at peak; averaged over a 305-day Wood lactation (shape integral
well below 1) the figure is lower, but still large against `feed 22 kg x 30c = 660c/day`
and `manure 1c`. At the calibrated Class III level (18.5c/lb) the same peak would be
`1,711c/day`, 2.27x lower. Either way the single-cow margin is positive before financing
and labor; the purchase price (200,000c) pays back in roughly two to four months of
lactation at the catalog price.

Beef: purchase 6-40 head; feedlot buys at 380 kg and finishes to a 650 kg market weight
over 180 days, so a feeder-to-finish cycle exceeds a single 365-day window only if bought
late; cow-calf gestation is 283 days, so a bred cow can calve inside the horizon.

These are catalog/calibration constants, not a fixed-seed run. **No dairy-only or
beef-only margin exists**, so persona profitability is unproven (prior COW-01).

## What works

- Every input needed for a dairy budget is in source: purchase price, peak band, lactation length, dry period, feed need, milk price, manure charge and replacement premium.
- The 305-day lactation plus 60-day dry period fits the horizon, and a bred cow's 283-day gestation can calve within it.
- Cull valuation and replacement valuation are live and state-derived.

## What is broken or missing

- **No fixed-seed 365-day cattle-only margin** (prior COW-01 still open): the mixed reference driver is not profitable on seeds 1-3 per the prompt notes, and no probe was authorized here.
- **The milk price level is 2.27x its own calibration** (stage 5), so any dairy budget built from the catalog price overstates revenue relative to the calibrated economics.
- **Dry-off timing is misreported** (stage 1) and the dry period is auto-applied at day 245, so an agent planning a 305-day lactation from the alert will be 60 days off.
- **Financing, processing and manure costs were not traced into a full budget**, so the arithmetic above is gross.

## Verdict for this stage

Partially functional / economically plausible but unproven: the constants give a strong dairy margin, the price authority is split, and no run establishes persona profitability.

## Fixes

1. Add a fixed-seed dairy-only and beef-only regression that reconciles terminal cash + receivables + herd value + NAV to the opening state.
2. Reconcile the milk price authority (stage 5) before quoting any profitability.
3. Publish an enterprise P&L readout for cattle in `get_profit_levers`.

## Regression scenarios

- Positive: a 365-day dairy run milks, sells, pays feed, and ends with the herd still valued and no invariant failure.
- Negative: a herd left dry or unfed does not show a profit; a second cycle starts from the terminal state without double-counting the herd.
