# Stage 4 - Timing (fall, wet spring, nitrate decay, split N, incorporation, cut-offs)

**Evidence basis:** rulesetId `realism_v1`; opening scenario `standard` (opening seed `''`); horizon 365 days / 1,460 ticks; run seed not fixed (source-only audit, no dispatcher probe).

**Verdict:** Partially functional.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | Timing is carried by existing entries rather than a tool of its own: `fertilise_field` provider schema declares `nitrogenForm`, `inhibitorUsed`, `springPrecipMm`, `applicationDay`, `soilTempC`, `fallPlan`, `growthStageAtApplication` and `incorporationPlanned` through `src/farmbench/tools/input-schema-fallbacks.ts` (common keys). | source-verified |
| Reachable | Fall window day >= 274 is inside the 365-day horizon; soil temperature is persisted on `field.soil.temperatureC`. | source-verified |
| Executed | Booking: `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck` -> `fallNitrogenAssessment` -> `fallAnhydrousAllowed` + `wetSpringRetention`. Completion: `src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder` -> `splitNitrogenEfficacy` + `ureaIncorporationEfficacy` + `nitrogenRetentionForApplication`. `isTopDressPastCutoff` runs at booking only. | source-verified |
| Effective | `nitrogenRetentionFactor` is persisted in `WorkOrderEffectData` and multiplied into the applied nutrient kg/ha at completion; split efficacy 0.67 (one pass), 0.75 (same stage), 1.0 (distinct stages); wet-spring retention 0.75-0.975 by precipitation/inhibitor. | source-verified |
| Observable | Warnings `fall_n_gated:*`, `wet_spring_loss:*`, `single_pass_upfront:*`, `same_stage_split:*`, `urea_unincorporated_before_rain:*`; refusal `FALL_N_GATED`. | source-verified |
| Settled | Retention changes the nutrient kg/ha written to `field.soil`, hence uptake, yield quality and NAV; no separate ledger entry. | source-verified |
| Recoverable | Refusals return the original state (no mutation). Queued orders are **not** revalidated for nutrient timing at activation (`src/farmbench/engine/scheduler/work-orders.ts#activateWorkOrder` has no timing hook; `fallNitrogenOrderCheck` has one caller, the booking path). | source-verified |

## Trace

- `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed` - only gates `form === 'anhydrous'`; day >= 274 and soil < 10 C.
- `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention` - fallApplied is `applicationDay >= 274`; base loss 0.25 fall / 0.08 otherwise; wetness `min(1, precip/300)`; +0.1 inhibitor.
- `src/farmbench/engine/nutrient-timing.ts#nitrateCreditDecay` - 60-day default half-life.
- `src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy`.
- `src/farmbench/engine/nutrient-timing.ts#ureaIncorporationEfficacy`; caller `#nitrogenRetentionEfficacyForOrder` passes `rainMmBeforeIncorporation: 0`.
- `src/farmbench/engine/nutrient-timing.ts#isTopDressPastCutoff`.
- `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck` (single booking-time caller at `src/farmbench/tools/registry-work-orders.ts:1792`).
- Persisted: `WorkOrderEffectData.nitrogenRetentionFactor`, `nitrogenForm`, `growthStageAtApplication`, `incorporationPlanned`.

## Findings

- **N29-M9 (Medium):** the anhydrous temperature gate is bypassable by omitting `form` (defaults to urea); the form is a caller label with no product/state authority.
- **N29-M5 (Medium):** fall-N and top-dress timing are checked only when the order is booked; a queued order can activate and complete after the window closes or the crop passes the cut-off.
- **N29-M3 (Medium):** urea rain penalty hardcoded to 0 mm.
- **N29-M2 (Medium):** split-stage tags are caller-supplied.
- **N29-M10 (Medium):** wet-spring retention and inhibitor credit are driven by caller `springPrecipMm`/`inhibitorUsed`; `wetSpringRetentionFromHistory` exists but has no production caller, so observed rain history is not used.
- **N29-R1 (High):** `fallPlan` is declared and accepted on `fertilise_field` but no caller reads it; the fall-adjusted rate is unreachable.
