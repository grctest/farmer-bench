# 62.3 Controls (discovery)
| tool/schema | registration | handler | mutation | Night caller | state | observation | ledger/NAV | file:symbol | evidence | gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_observation` catalogue, `get_wildlife_status` recommendations, install result catalogue | observe + wildlife entries | `wildlifeControlCatalogue()` | none | n/a | `WILDLIFE_CONTROLS` | id/targets/cost/efficacy/persistence/habituation + enablingTool | cost/acre published | `wildlife.ts#WILDLIFE_CONTROLS:96`, `#wildlifeControlCatalogue:173`, `observe.ts:591` | source-verified | Pass |

Profiles: deer_fence→deer 5200c .78 365d hab0; bird_netting→crow,goose 3400 .70 120d .0005/d; repellent→deer,rabbit,goose 900 .38 30d .009/d; rodent_control→vole 1400 .62 60d .002/d. Species profiles (crops, peak/spread, vulnerable window, damage/day) in WILDLIFE_PROFILES:34-85 — published in code; observation catalogue publishes controls, status recommendations price each control. (Species windows themselves are only in code/catalogue prose, not a tool field — agent must infer seasonality from recommendations/status; Low friction, noted in findings.)
Decision maths defect (see 05): `wildlifeTreatmentDecision:340` preventableLoss uses maxLossPct=min over targets of damage×maxExposureDays, capped 1 — for every control this saturates to 1.0, so published net-benefit figures are inflated vs settled damage cap 0.18/day-factor.
Verdict: **Pass** for pre-spend discovery; economics figures misleading (N62-4).
