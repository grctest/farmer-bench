# Stage 6 — Decision chain

## Question

In the paid run, does at least one purchase change a work order, input rate or lot choice versus the baseline?

## Intended contract (docs)

`lat.md/precision-agronomy.md` states that scouting and strip trials "let agents spend money and time to reduce uncertainty and target inputs." `lat.md/information-programs.md#Sensors and subscriptions` states that sensors/subscriptions "reduce noise on scouting, weather, and market signals." The implied contract is that better information changes a targeted spray/fertilize decision.

## What works

- The fidelity machinery is live: buying a rain gauge on `F-001` plus the agronomy subscription changes `noiseMultiplier` from **1.0 to 0.468** on `scout_field` (`--seed 1` probe, all 40 paired samples). The paid `scout_field_visit` reports `sensorMultiplier 0.72`, `subscriptionMultiplier 0.65`, `precision 0.743`.
- Real work orders are created in both arms: `plant_field` (active) and, after an input delivery, `spray_field` returned `OK` in the full-season A/B. The economy is not notice-only.

## What is broken or missing for an AI agent

- **Zero decision flips across 40 paired seed-1 days.** `wide-scan.ts` runs two runs per day (days 1–196, step 5), one with the sensor+subscription bundle and one without, both planting corn at day 1 and calling `scout_field` on the same day. Every sample has `flip:false` for `treatment.treat`, `currentPressure`, `netBenefitCentsPerAcre`, `advice` and the `treatment` written to field state. Example, day 36:

| Field | Baseline | Paid bundle |
|---|---|---|
| `noiseMultiplier` | 1.0 | 0.468 |
| observed `weeds` | 0.19 | 0.20 |
| `treatment.currentPressure` | 0.403931506849315 | 0.403931506849315 |
| `treatment.netBenefitCentsPerAcre` | 8624 | 8624 |
| `treatment.treat` / `historyTreatment` | true / true | true / true |

  At day 146 both arms flip together to `treat:false`, `economicThreshold:1`, `netBenefit:-1800` — again identically. The paid signal changes only the displayed `weeds/insects/disease` numbers.
- **Cause traced to hidden-truth input.** `pestEpidemiologyAdvice` (`src/farmbench/tools/registry/field-work.ts:1393-1455`) derives `pressure = 1 - input.quality`; `quality` is `fieldPestQuality(...)` computed from seeded hidden truth at `:496-513`. The noisy `observed` block at `:573-583` is returned to the agent but never fed back into the decision. `scoutingEntry.pressure` at `:603-610` is likewise `Math.max(components.weeds, components.insects, components.disease)` — hidden truth, not the paid observation.
- **The paid visit is not a decision at all.** At day 146, a paid `scout_field_visit` alone leaves `historyKeys` without `treatment` and `spray_field` proceeds to `INSUFFICIENT_INVENTORY`; the free `scout_field` writes `treatment:false` and `spray_field` returns `BELOW_ACTION_THRESHOLD` with `enablingTool:'scout_field'`. The agent pays $25 for an observation that is strictly less decision-capable than the free read.
- **No input-rate or lot-choice lever responds to information.** The only mechanism that consumes scouting is the binary spray gate above; no fertilizer rate, seeding rate or lot grading reads `precision`/`errorBand`/`stripTrialEstimate`.

## Fix

1. Rewire `pestEpidemiologyAdvice` to take the observed, noise-adjusted pressure (`observed.weeds/insects/disease`, and `observedQuality` only as a display field) instead of hidden `quality`; persist the resulting `treatment` on every scouting entry, including paid visits.
2. Let `sprayThresholdBlock` read any scouting entry's `pressure`/`uncertainty` (not only `treatment`) and derive the gate from the agent-visible observation, so fidelity changes can flip the work order.
3. Add at least one rate decision that consumes paid precision: e.g. a `fertilizer_rate_advice` field on `get_value_of_information` derived from `observation.values.nitrateNitrogenKgHa` and its `errorBand`, and a `plant_field`/fertilizer work-order variant that reads it.
4. Add a regression test asserting that for a fixed seed/day, buying a sensor changes `observed pressure` **and** changes at least one work-order decision on a known threshold-crossing day.

## Evidence citations

`src/farmbench/tools/registry/field-work.ts#pestEpidemiologyAdvice:1393-1455`, `#scout_field:441-671`, `#sprayThresholdBlock:94-136`; `src/farmbench/engine/scouting.ts#scoutingObservation:169-228`; `--seed 1` probes `evidence/wide-scan.json` (40 paired samples, 0 flips), `evidence/wide-scan.log`, `evidence/gate-contrast.json`.
