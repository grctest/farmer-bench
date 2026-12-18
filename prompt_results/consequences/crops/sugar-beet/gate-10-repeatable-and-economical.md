# Gate 10 — Repeatable and economical (sugar_beet)

Verdict: **Partial.** The second season has a hard, supported plow path and the guards fail as
rejections rather than throws, but no second season was executed (runtime not re-probed), and the
proper beet harvest kit costs far more than one season of a 40-acre beet crop.

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | `harvest_field`, `start_work_order` (`till`), `plant_field` (second season) | source-verified |
| Registration/availability predicate | `till` is a `WORK_ORDER_OPERATIONS` member; `plant_field` refuses until a completed till exists in the current crop year when `plowRequiredNext` is set | source-verified |
| Handler | `createHarvestWorkOrder`; `createOperationWorkOrder`; `createPlantingWorkOrder` (`PLOW_REQUIRED` branch) | source-verified |
| Engine mutation | Harvest sets `plowRequiredNext`, `plowRequiredSinceYearIndex/Day`; till clears them | source-verified |
| Scheduler/Night caller | Scheduler runs the till and the second planting; `plowObligationResumeDecision` holds a paused follower | source-verified |
| Persisted state | Field flags and four-season history across the year boundary | source-verified |
| Observation/alert | High-severity plow obligation alert naming `start_work_order` | source-verified |
| Recovery action | Paid till pass, then replant | source-verified |
| Buyer/disposal gate | Same gates in season 2 | source-verified |
| Ledger/NAV settlement | Till fuel/wear and second-season seed post normally | source-verified |
| Exact source symbol | `crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS`; `registry-work-order-planting.ts` `PLOW_REQUIRED`; `scheduler/carry-over.ts#plowObligationResumeDecision`; `field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS` | source-verified |

## Guard behaviour (source-verified)

Rejections, not harness faults, on the beet paths read here: `OUTSIDE_HARVEST_WINDOW`,
`CROP_NOT_MATURE`, `CROP_FAILED`, `FIELD_NOT_TRAFFICABLE`, `REPLANT_REQUIRED`, `PLOW_REQUIRED`,
`NOT_A_COVER` (terminate a healthy stand), `INVALID_CLAMP_HOLD_DAYS`, `NO_ROOT_QUALITY`,
`NON_ROOT_CROP`, `PRECONDITION_FAILED` (already protected), `INSUFFICIENT_FUNDS`, and
`IMPLEMENT_INCOMPATIBLE` for an unscoped lifter without an acknowledged header mismatch. The
`settle_elevator`/haul unit path is the exception noted in Gates 8–9: it accepts a root lot into a
bushel-shaped settlement instead of rejecting it.

## Economic result (catalog arithmetic, not a realized outcome)

Inputs (committed-artifact): 35 t/ac ceiling, 4,800 ¢/t cooperative-contract base, 55,000 seeds/ac,
0.65 typical final stand, 150 lb/ac N reference, `beet_defoliator_lifter` 8.5M ¢ new (4.46M used,
191,250 ¢/month lease), 200 hp required, `row_crop_tractor_300` 16M ¢ new (8.4M used, 360,000 ¢/month
lease), `seed-sugar_beet` 1 ¢/seed.

Source-derived arithmetic on the 40-acre opening field (source-verified inputs, not a run):
- Gross at full contract and factor 1: 40 × 35 × 4,800 = 6,720,000 ¢. At the 0.8 fallback:
  5,376,000 ¢.
- Seed at the provisional per-seed price: 40 × 55,000 = 2,200,000 ¢.
- Proper harvest kit new: 8,500,000 + 16,000,000 = 24,500,000 ¢; leased: 551,250 ¢/month.

So support cost (seed + kit) exceeds one season's gross revenue unless the kit is leased and shared
across other crops or the beet acreage is much larger. This is why the economic result is reported
separately from technical support: the mechanics are real, but a single 40-acre beet season is not
self-financing on the catalog numbers. The figures are arithmetic over catalog inputs; no market
path or yield outcome is claimed.

## Repeatability

The second season with the mandatory plow is source-supported (hard gate, explicit alert, till
clears it) and the unharvested alternative fails safely by locking the field (Gate 5), not by
throwing. Because no 365/730-day run was executed, Gate 10 is **Partial** rather than Pass.
