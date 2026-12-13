# Stage 1 - Orientation

Question: does `buildObservation` show welfare score, the 65/50 thresholds and sale terms before marketing?

## Evidence chain

- Herd detail: `src/farmbench/engine/observe.ts#HerdDetailView` includes `welfare.band` (per `lat.md/livestock.md`), and `src/farmbench/engine/observe-alerts.ts:3648-3654` projects `welfare: { score, band, premiumMultiplier, eligible }` from `herdWelfare` and `welfarePremiumMultiplier`.
- Tool readout: `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts:858-900`) returns the whole `WelfareReport` (score, band, meetsMinimumStandard, premiumMultiplier, component scores, issues) per herd or the `farmWelfare` aggregate.
- Thresholds: `WELFARE_PREMIUM_FLOOR = 65` and `WELFARE_MAX_PREMIUM = 0.08` are in `src/farmbench/engine/livestock-welfare.ts:27-30`; `WELFARE_MINIMUM_STANDARD = 50` lives in `src/farmbench/engine/livestock-constants.ts:7` and is re-exported at `livestock-welfare.ts:24` and `livestock-processing.ts:40`.
- Sale terms before marketing: herd detail carries capacity, withdrawal and product units (`HerdObservation`), and the processor path publishes acceptance reasons and price multipliers in its response (`registry-livestock-depth.ts:676-700`).

## What works

The agent can read each herd's welfare score, band, premium multiplier and buyer-standard eligibility before selling, plus the per-component breakdown and issues from `get_welfare_report`.

## What is broken or missing

- **The 65 and 50 thresholds are not published in the observation or the report.** The agent sees `band: 'good'` at 65 and `premiumMultiplier: 1` at 65, and must infer that the premium starts strictly above 65. Nothing states that 50 is the processor floor until a delivery is rejected.
- `premiumMultiplier` is the full curve, but the payout may be further composed with transport, processor standing and late-sale discounts (`registry-livestock-depth.ts:770-800`; `tools/registry/markets.ts:1778-1810`), so the observed multiplier is not the final sale multiplier.

## Agent impact

The agent can plan care but cannot see the exact cliff edges it must clear.

## Fix

Add `premiumFloor: 65`, `minimumStandard: 50` and `maxPremiumPct: 8` to the `get_welfare_report` payload and the herd-detail welfare block, sourced from the constants rather than literals.
