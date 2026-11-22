# Stage 5 — Response

Can the agent scout, replant, or file insurance on the damaged fields, with severity driving the decision? **The actions are mechanically reachable, but no severity signal reaches the agent, so none of them can be driven by swath position.**

## What works

- Scouting is exposed through two registered tools: `scout_field` (`src/farmbench/tools/registry/field-work.ts:441`, action `scout`) and `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:522`, action `scout_visit`) with a `focus` argument (pest/weed/nutrient/moisture/stand). Both charge cash/owner hours and append bounded per-field history; sensors/subscriptions reduce noise. [[lat.md/precision-agronomy#Scouting]]
- Replant of a hail-killed stand is reachable. The kill sets `stage:'failed', deathCause:'hail'` (`agronomy.ts:1064-1071,1109-1123`), and `applyCropWorkOrderCompletion` permits replacement when `effectData.replant === true && field.cropStand?.stage === 'failed'` (`src/farmbench/engine/crop-completion.ts:447-451`); the planting work-order gate refuses a non-failed occupied field on the same basis (`registry-work-order-planting.ts:129-137`, per [[lat.md/crops#Planting timing and weather losses]]). `plant_field` fallback schema exposes the `replant` argument (`src/farmbench/tools/input-schema-fallbacks.json`).
- Crop insurance can be filed: `report_crop_loss` (`src/farmbench/tools/registry/insurance.ts:149-243`) is registered in M/A/E, records a 72-hour notice + 7-day adjuster hold, and returns `ready`/`readiness` from `cropClaimReadiness`. Hail is a recognised covered/eligible event id in `PREVENTED_PLANTING_EVENT_IDS` (`src/farmbench/engine/insurance-engine.ts:28-36`) and the engine-level `hail` cause vocabulary (`insurance-engine.ts:32`). [[lat.md/information-programs#Information, programs, and insurance]]
- Year-end indemnity is **state-derived**, not caller-trusted: `indemnityCents(actualYield, ...)` (`insurance-engine.ts:163-170`) pays `guaranteedYield - actualYield`, and settlement computes `actualBuPerAcre` from harvested entries (`insurance-night.ts:85-180`). So a hail-reduced yield can genuinely pay a claim.

## What is broken or missing for an AI agent

- **F-06 — scouting cannot reveal hail damage.** `scoutingTruth` (`src/farmbench/engine/scouting.ts:52-123`) reports pest, weed, nutrient, moisture, `cumulativeQuality` and `standFraction` noise, but there is no hail/storm-damage focus or finding. The `focus` enum on `scout_field_visit` has no "storm damage" option, and the fallback schema has no hail-specific keys. A scout after a swath cannot tell the agent "this field was hailed harder than that one" beyond a generic quality number that is also driven by water/nitrogen.
- **F-01/F-06 — replant severity is unavailable and blanket.** Because every emergence/vegetative stand dies on any hail day (F-01), there is no "harder-hit field needs replant, lightly-hit field survives" decision. The agent can only replant all failed stands; exposure adds no information.
- **F-07 — the claim is not field-, cause-, or severity-driven.** `report_crop_loss` takes `policyId`, `lossDay`, `reportedDay`, `documentsComplete` (`insurance.ts:155-187`) — no `fieldId`, no `cause: 'hail'`, no measured severity. The policy covers a set of fields (`InsurancePolicy.fields`, `insurance-engine.ts:43`), and the payout is a whole-policy yield shortfall, not a per-field hail loss. The agent cannot file "the swath destroyed field B" as a distinct, evidence-backed action; severity does not enter the claim at all.
- **F-09 — the strategy may never trigger.** With annual probability 0.08 and unconfirmed seed-1 firing (EIO-blocked runtime), there may be no replant/claim decision in the reference year at all.
- **Dead-end for lightly damaged mature stands.** Mature stands take the quality haircut but never reach `failed` (the kill gate excludes `mature`, `agronomy.ts:1064-1068`), so there is no replant or insurance response path for them — which is agronomically reasonable, but means the persona's response loop only exists for the blanket-killed young stands.

## How to fix

1. Add a `storm`/`hail` scouting focus to `scout_field_visit` (`info-economy.ts:522`) and a hail finding to `scoutingTruth` (`scouting.ts:52-123`) derived from the persisted per-field `hailDamagePct` (F-04), with bounded noise so hidden swath truth is not published free.
2. Gate replant on the swath-severity threshold from F-01 so only genuinely damaged fields reach `stage:'failed'`; keep `replant:true` as explicit agent intent and publish a `replantRecommended` advisory through `buildObservation` with `enablingTool:'plant_field'`.
3. Extend `report_crop_loss` (`insurance.ts:149-243`) with optional `fieldId`, `cause:'hail'`, and state-derived severity, and carry them on the policy claim record (`InsurancePolicy`, `insurance-engine.ts:38-76`) so the 72-hour notice is attributable to the swath event. Keep indemnity state-derived.
4. Add a seeded scenario where one field is in-band and one out-of-band, assert the agent can scout both, replant only the killed one, and file a hail-attributed claim whose payout differs from an uninsured control.

## Evidence

Source-verified caller traces; `field-work.ts:441`; `info-economy.ts:522`; `scouting.ts:52-123`; `crop-completion.ts:447-451`; `registry-work-order-planting.ts:129-137`; `insurance.ts:149-243`; `insurance-engine.ts:28-76,163-170`; `insurance-night.ts:85-180`; `input-schema-fallbacks.json`; [[lat.md/precision-agronomy#Scouting]], [[lat.md/information-programs#Information, programs, and insurance]], [[lat.md/crops#Planting timing and weather losses]]. Runtime seeded response probe unavailable (environment EIO), see folder README.
