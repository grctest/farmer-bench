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

---

## Implementation status (2027-01-01)

All three findings are implemented and verified against the current tree. The
audit's numeric thresholds (65 / 8%) are stale relative to the tree at the time
of implementation: the live constants are `WELFARE_PREMIUM_FLOOR = 60`,
`WELFARE_MAX_PREMIUM = 0.12` and `WELFARE_MINIMUM_STANDARD = 50`, with the
below-standard band from `0.85` at 0 to `0.968` at 49 (the 24-welfare-premium
report's fixes). Those tree values were preserved, not reverted.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` (`HerdObservation.welfare` gains `premiumFloor`, `minimumStandard`); `src/farmbench/engine/observe-alerts.ts` (per-herd `welfare` block publishes `premiumFloor: WELFARE_PREMIUM_FLOOR`, `minimumStandard: WELFARE_MINIMUM_STANDARD`); `src/farmbench/tools/registry/foundation.ts#herdStatus` (`get_herd_status` publishes the same two constants) | New test `tests/unit/engine/sales-readiness-v2-welfare-premium-farmer.test.ts` ("F1 the herd welfare detail publishes both numeric thresholds"): `get_observation.herds[0].welfare` and `get_herd_status.herds[0].welfare` carry `premiumFloor 60`, `minimumStandard 50` |
| F2 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` publishes `welfareBand`, `welfareMeetsMinimumStandard` and `welfareDiscountPct` (when multiplier < 1); same fields on the live-head sale (`src/farmbench/tools/livestock/registry-livestock.ts`), auction and `processor_delivery` (`src/farmbench/tools/livestock/registry-livestock-depth.ts`); `src/farmbench/tools/registry/markets.ts` `send_to_processing` publishes `welfareBand` and `welfareMeetsMinimumStandard` | New test ("F3 deterministic two-band welfare fixture"): score 80 sale publishes `welfareBand: "good"`, `welfareMeetsMinimumStandard: true`, no discount; score 40 sale publishes `welfareBand: "poor"`, `welfareMeetsMinimumStandard: false`, `welfareDiscountPct: 5.4`. Dispatcher probe on `manage_livestock action=sell` at score 40 returns `welfareBand: "poor"`, `welfareDiscountPct: 5.4` |
| F3 | Low | Implemented and verified | New regression fixture `tests/unit/engine/sales-readiness-v2-welfare-premium-farmer.test.ts` — seeded opening herd (score 80) vs. a state-patched neglected herd (score 40); same 12-egg `sellLivestockProduct` call; `send_to_processing` acceptance gate | Test asserts high sale `revenueCents 339` (`welfareMultiplier 1.06`) vs low sale `revenueCents 303` (`welfareMultiplier 0.946`); processor accepts the 80 herd (`deliveryAcceptance.accepted true`, `welfareMultiplier 1.06`) and refuses the 40 herd with `DELIVERY_REJECTED` and reason `welfare below processor floor` |

### Additional fix found while verifying F1

- `src/farmbench/engine/observe.ts` referenced `gridLiveChecksum` without
  importing it (removed by concurrent work), so `get_observation` returned
  `HARNESS_ERROR: gridLiveChecksum is not defined`. Restored the import from
  `./spatial/grid-tick.ts`, which unblocked observation of the F1 fields and
  re-green'd the 24-report welfare regression suite (15/15).

### Intentional behaviour changes

- None to pricing. The sale responses gain descriptive welfare fields only;
  the settlement amounts are unchanged.

### Reference/golden artifact note

No golden or reference artifact was regenerated. The response-shape additions
(extra fields on sale and observation payloads) do not change settled values.
