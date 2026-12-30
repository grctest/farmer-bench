# 05 — Minimum standard: is `WELFARE_MINIMUM_STANDARD` enforced on delivery?

Stage question: trace `WELFARE_MINIMUM_STANDARD` (50) and check that falling
below it is enforced on delivery, not just displayed.

## Source trace — the constant and every live use

`src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` (line 21)
is re-exported from `src/farmbench/engine/livestock-constants.ts:8` so the engine
and tool layers cannot drift.

| live caller | effect |
|---|---|
| `src/farmbench/engine/livestock-processing.ts:521` `DELIVERY_WELFARE_FLOOR` | base of `processorDeliveryAcceptance` and `processorTransportSettlement` |
| `src/farmbench/engine/livestock-processing.ts:951` `meatChickenGrade` | a broiler batch below 50 grades `processing` (lowest value band) |
| `src/farmbench/engine/livestock-health.ts:442,497,524` (`processorPickupRisk` / `processorPickupOutcome`) | below 50 adds `PICKUP_WELFARE_MISS_PROBABILITY` to a scheduled pickup's miss probability and, on a miss, a `WELFARE_REFUSAL` 15% payment cut |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts:605` (`manage_livestock action=processor_delivery`) | hard `DELIVERY_REJECTED` with `minimumScore: 50` |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts:604` + `src/farmbench/engine/livestock-welfare.ts:283#farmMeetsWelfareStandard` | used by `src/farmbench/engine/certifications.ts:484#certificationPracticeReady` — a farm below standard cannot enrol in the welfare certification |
| `src/farmbench/engine/livestock-welfare.ts:76,212` | the score→multiplier band and the `meetsMinimumStandard` readout |
| `src/farmbench/engine/observe-views.ts:1430` | `welfareCertification.minimumStandard = 50` (display) |

Per `lat.md/livestock-systems.md` ("Processor acceptance requires welfare score
50; non-processor live and cull outlets can settle below that score with a
welfare discount"), the 50 floor is deliberately a **processor-delivery** gate;
the non-processor product/live-head paths apply the score discount instead of a
refusal.

## Runtime evidence (`--seed 1`)

- `PROCESSOR_LOW`: herd at score 43 → `send_to_processing { headCount: 10 }` →
  `DELIVERY_REJECTED`, `reasons: ["welfare below processor floor"]`,
  `welfareScore: 43`; head 1400 → 1400 and cash unchanged (no head or cash
  removed).
- `PROCESSOR_DELIVERY` (the parallel `manage_livestock action=processor_delivery`
  path): score 43 → `DELIVERY_REJECTED`, `reason: "herd below the canonical
  welfare minimum standard"`, `minimumScore: 50`,
  `meetsMinimumStandard: false`, `farmMeetsWelfareStandard: false`.
- `PROCESSOR_HIGH`: score 87 → accepted (`accepted: true`,
  `priceMultiplier: 1.05`).
- `SELL_LOW`: score 43 is accepted by the non-processor product outlet with the
  welfare discount (see [04-penalty-band.md](04-penalty-band.md)) — matching the
  documented design.

## Verdict: pass, with enforcement concentrated at the processor

- `WELFARE_MINIMUM_STANDARD` is enforced on the processor delivery path, in the
  chicken grade, in pickup risk/penalty and in welfare certification readiness.
  It is not display-only.
- Falling below 50 no longer sells to a processor; the herd and cash are
  unchanged on rejection.

## Gaps / fixes

- **Design note: the standard is only a hard gate at the processor.**
  A below-50 herd can still sell eggs/milk/wool and live-head stock at the
  non-processor outlets (only a 0.2–10% discount). This matches the documented
  rule, but for the "under 50 penalizes" lens the penalty is weak and the agent
  can bypass the gate by choosing `sell_product` instead of
  `send_to_processing`. If the business rule is a universal minimum standing,
  enforce `WELFARE_MINIMUM_STANDARD` in `sellLivestockProduct` for
  processor-channel sales only (already done) and publish the discount curve so
  the bypass is explicit. Do not add a hard gate to the spot outlets without
  revisiting `lat.md/livestock-systems.md`, which explicitly allows them.
- **Finding M-2 (medium): the hidden `processor_delivery` action.** The
  `manage_livestock action=processor_delivery` path that checks
  `WELFARE_MINIMUM_STANDARD` (registry-livestock-depth.ts:513-615) is not in
  `MANAGE_LIVESTOCK_ACTIONS` (registry-livestock.ts:3660-3695), not in the tool
  description and not in `lat.md`. The published action is `processor_queue`,
  which is a read-only queue view. `send_to_processing` covers the documented
  outlet, so this is duplicate, undiscoverable code.
  Fix: either add `processor_delivery` to `MANAGE_LIVESTOCK_ACTIONS` and the
  tool description (and `lat.md/livestock-systems.md#Movement, processing, and
  reportables`), or delete the `processor_delivery` branch and keep
  `send_to_processing` as the single processor outlet.
- **Finding M-3 (low): min-standard reachability.** As in
  [04-penalty-band.md](04-penalty-band.md) (M-3), a well-spaced 60-head layer
  flock floors at exactly 50 under total care neglect, so the 50 gate is
  reachable only by overstocking/SCC/procedure history.
