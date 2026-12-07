# Stage 06 - Planting calendar: right, too early, too late

**Stage question:** Does `corn_early` price its own Apr 10-May 25 window / Apr 15-May 5 optimum, stake the day-155 final-planting deadline, and turn a cold or late planting into crusting/replant cost and a voided coverage penalty?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `get_crop_guide` publishes planting/optimal windows and `finalPlantingDay`; `get_replant_advice` and planting results expose deadlines and warnings. |
| Reachable | PASS | source-verified | Planting is a phase-`*` tool with a field and stand prerequisites; late planting is allowed by free will. |
| Executed | PASS | source-verified | `calibratedPlantingYieldFactor` and `finalPlantingCoverage` run inside planting completion; the soil-temp gate runs on the zoned path and germination is priced on both. |
| Effective | PARTIAL | source-verified | Late planting is priced (0.5%/day from May 6, 1.5%/day after May 20) and post-deadline voids coverage; but the day-155 deadline comes from an RMA profile, not a non-RMA table, and there is no `corn_early` replant trigger. |
| Observable & recoverable | PASS | source-verified | `past_final_planting` warning, `cold_seedbed` warning, `REPLANT_REQUIRED` with economics; the agent can plant late deliberately. |
| Settled & durable | PASS | source-verified | The planting fitness product persists on the stand; the void factor applies once at completion. |
| Repeatable & economical | NOT PROBED | - | No season run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| Catalog window Apr 10-May 25, optimum Apr 15-May 5 | `catalog/data/crops/corn_early.json:13-29` | source-verified | confirmed |
| Legacy slopes: optimum DOY 115, 0.4%/day early, 1.2%/day late, 10 C gate | `engine/timing-curves.ts:38-50` | source-verified | confirmed |
| Calibrated window: DOY 105-125, 10 C gate, late tiers 0.5%/day from 126 and 1.5%/day from 141 | `engine/timing-curves.ts:334-359` | source-verified | confirmed |
| Calibrated crop mapping includes `corn_early` | `engine/timing-curves.ts:418-430` | source-verified | confirmed |
| Planting fitness uses the calibrated factor for `corn_early` | `engine/crop-completion.ts:817-833` | source-verified | confirmed |
| Final planting day is 155 | `engine/calibrated-finance.ts:148-160`; merged into `FINAL_PLANTING_DAYS` (`timing-curves.ts:981-990`), read by `finalPlantingDayForCrop` (`:993-995`) | source-verified | confirmed numerically |
| Day 155 is **non-RMA** | Prompt section 3 stage 6 and section "Current implementation notes" (CE-03 open) | historical | **contradicted by source**: `corn_early` is inside `RMA_CROP_PROFILES` with RMA prices, APH 187.2, premiums and prevented-planting factor 0.55 (`calibrated-finance.ts:148-160`) |
| Post-deadline planting voids coverage with a 0.7 fitness penalty | `engine/timing-curves.ts:1019-1032`; `engine/crop-completion.ts:834-844` | source-verified | confirmed |
| Planting tool warns past final date | `tools/registry-work-order-planting.ts:342-350` | source-verified | confirmed |
| Cold seedbed is warned on the whole-field path | `tools/registry-work-order-planting.ts:1333-1355`; `:1793-1801` | source-verified | confirmed |
| Zoned planting uses the calibrated soil-temp gate | `engine/crop-zones.ts:356-363` | source-verified | confirmed |
| Replant economics exists and is returned for a failed stand | `engine/timing-curves.ts:887-947`; `tools/registry-work-order-planting.ts:771-795` | source-verified | confirmed |
| A `corn_early` stand can receive a replant recommendation | `REPLANT_TRIGGERS` has no `corn_early` key (`timing-curves.ts:522-580`); `crop-zones.ts:1603-1612`; `observability.ts:2696-2750` | source-verified | gap (F-02) |
| Insurance for `corn_early` exists through the RMA profile | `tools/registry/insurance.ts:230-245`, `:608-615`; `engine/insurance-engine.ts:203`, `:283` | source-verified | confirmed |

## End-to-end trace

1. **Public tool.** `plant_field` (order 11); `get_crop_guide` (7.5); `get_replant_advice` (1.95); insurance tools in `tools/registry/insurance.ts`.
2. **Schema / availability.** All are phase-appropriate and provider-visible; planting requires a field and no occupied stand (or a failed/replant stand).
3. **Handler.** `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts`) computes the calibrated/legacy timing factor, the final-planting warning, the seedbed and cold warnings, and the replant economics when a failed stand is present.
4. **Engine mutation.** `applyPlantCompletion` (`engine/crop-completion.ts:760`) computes `plantingFitness` from the calibrated curve, `lateInsuranceFactor` from `finalPlantingCoverage`, and stores the product on the stand. `createCropStand` stamps the 1,250 GDD target.
5. **Scheduler / Night.** `runScheduler` completes the plant order; the agronomy tick advances the stand.
6. **Observation.** `get_crop_guide` publishes the window and final day; planting results carry warnings; `get_replant_advice` publishes crust loss, target and feasibility.
7. **Ledger / NAV.** Seed expense posts; no direct cash for a late-planting penalty (it is a yield/fitness haircut).
8. **Invariants.** The stand's planting fitness and sensitivities are bounded by the invariant hub.

## Source-verified specifics

- The calibrated `corn_early` curve is genuinely its own: optimum DOY 105-125 with late tiers starting May 6, versus full-season corn's DOY 110-125 with tiers starting May 11. This is the prompt's "steeper late penalty" claim, and it is real (`timing-curves.ts:351-359` vs `:337-345`).
- The 155 deadline is real and drives `finalPlantingCoverage` and `FINAL_PLANTING_VOID_FACTOR = 0.7`. It is also an RMA deadline: `corn_early` has a complete provisional RMA profile with `finalPlantingDay: 155`, prevented-planting factor 0.55 and APH 187.2 (`195 x 0.96`). There is therefore **no prevented-planting/insurance gap** - the opposite of the prompt's "explicitly non-RMA" premise.
- Replanting itself is reachable: a failed stand with `replant: true` proceeds, and without the flag the tool returns `REPLANT_REQUIRED` with `replantEconomics`. What is missing is the population/crusting trigger that would mark a thin (not failed) `corn_early` stand as `replantRecommended`.

## Gaps

- **F-03 (Medium, prior CE-03).** Prompt says non-RMA; source ships a provisional RMA profile for `corn_early`. Either the prompt or the profile must be corrected. The current source behaviour is coherent (coverage exists), so the misleading artifact is the prompt.
- **F-02 (Medium).** No `corn_early` replant trigger; crusting cannot flag a thin stand.
- The whole-field soil-temperature gate is advisory (germination haircut), while the zoned path can refuse at zero predicted seed quality; the two paths disclose the same data but gate differently.
