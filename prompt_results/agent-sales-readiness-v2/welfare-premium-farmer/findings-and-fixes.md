# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Low) — Thresholds are not printed beside the welfare band

- **Where:** `src/farmbench/engine/observe-views.ts#herdDetailView` (carries `welfare.band`) and `src/farmbench/engine/livestock-welfare.ts#welfareBand`.
- **Observed:** the agent sees band words (`good`, `acceptable`, `poor`) but not the numeric 65 premium floor or 50 minimum standard, so it must infer the cut points from `lat.md` or the source.
- **Fix:** add `premiumFloor: WELFARE_PREMIUM_FLOOR` and `minimumStandard: WELFARE_MINIMUM_STANDARD` to the herd welfare detail.

## F2 (Low) — Below-minimum penalty still lets a live/cull sale settle

- **Where:** `welfarePremiumMultiplier` (down to 0.9 below 50) versus `processorDeliveryAcceptance` (hard reject below 50).
- **Observed:** a herd at welfare 10 is refused at the processor but can still be sold through a non-processor live/cull outlet at a 10% discount. That is the documented policy (only the processor has a universal floor), but the 10% penalty is small relative to a `cruel` band.
- **Fix:** none required; consider widening the below-floor penalty or publishing the discount explicitly in the sale result. Do not change silently (hashes).

## F3 (Low) — No committed welfare-band probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the multipliers and acceptance gate are source-verified but unrecorded.
- **Fix:** add a deterministic fixture with two herds at scores ~40 and ~80, asserting product-sale cents and processor acceptance.

## Non-findings (checked, no defect)

- `welfarePremiumMultiplier` has live callers in the product sale and processor path; 65 pays up to 8%.
- Below 50 the multiplier is a real cash penalty.
- `WELFARE_MINIMUM_STANDARD` is enforced on processor delivery and flagged on sale.
- Care actions move the component scores.
- `sell_product` uses state-derived welfare and rejects caller prices.
