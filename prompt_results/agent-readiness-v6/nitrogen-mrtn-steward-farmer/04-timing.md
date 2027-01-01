# 4. Timing

## Scope

Trace fall-anhydrous soil-temperature blocks, wet-spring retention, nitrate-credit decay, split-N efficacy, incorporation, and top-dress cutoffs from public arguments into persisted application records and completion. Verify rejected orders do not mutate soil or inventory and queued orders revalidate timing when activated.

Evidence class: **source-verified** (current tree, 2026-12-29). Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year` (two-field corn/soybean, 365 days / 1,460 ticks). See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | fall-N gate on `fertilise_field` | `fallNitrogenOrderCheck` runs on `fertilizer-n` when `form`/`inhibitorUsed`/`springPrecipMm` supplied; defaults form to `urea` | returns `FALL_N_GATED` before any order is created | — | none on refusal | `warnings: ['fall_n_gated:anhydrous_needs_sub_10C_soil_on_or_after_day_274']` | none on refusal | `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck` (line 398); `registry-work-orders.ts` line 1841 | source-verified |
| Effective | fall-anhydrous temperature gate | `fallAnhydrousAllowed`: anhydrous requires `applicationDay >= 274` and `soilTempC < 10`; other forms always allowed | `fallNitrogenAssessment` | — | — | gap message in assessment | — | `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed` (line 19) | source-verified |
| Effective | wet-spring retention | `wetSpringRetention`: fall-applied loses 25% vs 8%, scaled by precip/300, +0.1 with inhibitor, clamped [0,1]; `retentionFactor` written to `WorkOrderEffectData.nitrogenRetentionFactor` | `fallNitrogenAssessment`; `createFertilizerWorkOrder` | read at completion via `nitrogenRetentionForApplication` | `effectData.nitrogenRetentionFactor` | `retentionFactor` in tool result | affects nutrient applied at completion | `nutrient-timing.ts#wetSpringRetention` (line 36); `fertilizer.ts#nitrogenRetentionForApplication` (line 31) | source-verified |
| Effective | top-dress cutoff | `isTopDressPastCutoff` blocks flowering/grain_fill/mature for corn/soybean/wheat/barley/potato at field and per-zone level | `createFertilizerWorkOrder` | — | none on rejection | `TOP_DRESS_CUTOFF` | none | `src/farmbench/engine/nutrient-timing.ts#isTopDressPastCutoff`; `registry-work-orders.ts` lines ~1550–1595, 1785–1815 | source-verified |
| Effective | split-N efficacy | `splitNitrogenEfficacy` 0.67 single pass, 0.75 two same-stage, 1.0 two distinct stages; untagged = pre-plant; only complete same-year N orders count | `splitNStagingNotes` advisory + completion settlement | completion recomputes from completed orders | completed `fertilize_soil` effects | `same_stage_split` / `genuine_split` / `single_pass_upfront` warnings | affects nutrient applied | `nutrient-timing.ts#splitNitrogenEfficacy` (line ~176); `work-order-planning.ts#splitNStagingNotes` | source-verified |
| Effective | urea incorporation | `ureaIncorporationEfficacy` drops unincorporated urea to 0.55 once 15 mm rain has fallen; `incorporationPlanned` persisted on effect | `fallNitrogenOrderCheck`/completion | completion | `effectData.incorporationPlanned` | `incorporationPlanned` echoed | affects applied N | `nutrient-timing.ts#ureaIncorporationEfficacy`; `registry-work-orders.ts` lines 1628–1631 | source-verified |
| Effective | nitrate-credit decay | `nitrateCreditDecay(initialLb, days, halfLife)` 30-day half-life from test record (default 60 in signature); builder always decays, readout only when a stand exists | `createFertilizerWorkOrder`; readout | — | — | `nitrateCredit` / credits block | reduces credited rate | `nutrient-timing.ts#nitrateCreditDecay` (line 129); `registry-work-orders.ts` lines ~1675–1690 | source-verified |
| Defect | fall-adjusted rate | `cornNitrogenRecommendation` accepts `fallPlan` and computes `fallAdjustedLbNPerAcre = recommended / retention`; no caller passes `fallPlan` | `fallNitrogenAssessmentFromState` has no caller | — | `fallAdjustedLbNPerAcre` always null via tools | never surfaced | — | `nutrient-recommendations.ts` lines 395, 666–677 | source-verified |
| Recoverable | queued order timing | queued proposals re-enter activation through `maybeActivateCropWorkOrder`; rejected calls return before `createOperationWorkOrder` so no order/inventory/soil mutation occurs | `createFertilizerWorkOrder` | activation does not re-run day/temp gate (timing is stamped at booking) | — | queue view with `enablingTool` | none on rejection | `registry-work-orders.ts` lines 1858–1882 | source-verified |

## Trace

- **Both gates at order time.** `createFertilizerWorkOrder` runs `fallNitrogenOrderCheck` before `createOperationWorkOrder`. A failing fall anhydrous order returns `FALL_N_GATED`; a past-cutoff top-dress returns `TOP_DRESS_CUTOFF`. Every rejection returns the original `state` reference, so neither inventory nor soil is mutated.
- **Persisted timing.** When allowed, the tool stamps `nitrogenForm` and `nitrogenRetentionFactor` into the work-order effect; completion recomputes `nitrogenRetentionForApplication(persistedRetention, splitEfficacy, ureaIncorporation)` and multiplies it into `fertilizerNutrientApplication`. A rejected or unbooked order no longer affects any downstream path.
- **Split-N staging.** `splitNStagingNotes` is advisory and reads only `complete` same-field orders. Settlement computes the real factor from completed `fertilize_soil` effects, so a caller cannot annotate extra value.
- **Decay.** The builder's `nitrateCreditDecay` call uses the 30-day `halfLifeDays` carried on the `soilTestNitrateCredit` result, applied even with no crop stand, which is the V29-04 divergence from the readout.
- **Unreachable fall plan.** `fallNitrogenAssessmentFromState` is exported but has no caller; no tool schema accepts a fall plan (`get_corn_mrtn_n_rate_band` admits only previous crop/field), and the fertilizer builder never passes `fallPlan`. The readout therefore never publishes a fall-adjusted rate (N29-R1).

## Stage verdict

**Partially functional** (source-verified).

- Exposed / Reachable / Executed: fall-anhydrous gate, wet-spring retention, top-dress cutoff, split-N efficacy, urea incorporation and nitrate decay all have live order-time or completion-time callers.
- Effective: the fall-adjusted rate path is dead; nitrate decay differs between the readout and the builder.


## Remediation note (2026-12-31)

The defects recorded above are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md) (Implementation status) and [verification.md](verification.md) (Remediation verification). Current-state verdict: fully functional.
