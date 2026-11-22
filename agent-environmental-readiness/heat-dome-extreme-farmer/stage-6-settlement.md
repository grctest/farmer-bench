# Stage 6 — Settlement

Settlement is partly real: per-day heat stress reaches `cumulativeQuality` and then harvested bushels, graded lots, and cash. What does not settle is anything attributable to the *catalogued dome* — no dome loss record, no event-response score, and no crop heat indemnity. The assistance paths that do accept `heat_wave` are feed/grazing and prevented planting, which are outside this crop-focused persona's loss.

## What works

- Heat quality reaches harvest: `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`src/farmbench/engine/crop-completion.ts:786-789`) feeds `harvestedYield` (`:814-818`) and graded inventory lots; sale paths price settled lot value rather than caller input (`market-sale-paths.ts#qualityAdjustedPriceCents`, [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]). A failed heat stand keeps `deathCause:'heat'` on the stand (`agronomy.ts:1109-1122`) for audit and can be replanted through the `failed`-stand gate.
- Disaster aid is wired to real cash: `evaluateDisasterAid` (`disaster-aid.ts:78-175`) checks event linkage, a 30-day notice, documents, and acres, and returns a dated payment due 45 days later; `FORAGE_DISASTER_EVENTS` includes `heat_wave` (`:12-19`). The tool group is registered at `tools/registry/disaster-aid.ts`.
- `claim_prevented_planting` accepts `heat_wave` via `PREVENTED_PLANTING_EVENT_IDS` (`insurance-engine.ts:28-36`, tool check at `tools/registry/insurance.ts:274-280`) with state-derived amounts.
- Scoring is deterministic and dual-basis: `scoreFarmRun` returns holding and forced-liquidation NAV and uses liquidation on bankruptcy (`scoring.ts#scoreFarmRun`, [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]).

## What is broken or missing for an AI agent

- **No dome-specific settlement record.** Nothing persists `domePollinationLossPct`, a hot-day count, or a `heat_dome` event id onto the stand or harvest result. `crop-completion.ts:786-818` has no heat/dome term beyond whatever generic `thermalQuality` already folded in, so an audit cannot separate dome loss from an ordinary warm day.
- **Event-response quality is unscored.** `scoreEventResponse` (`events.ts:393-410`) is an unused export (`scripts/unused-exports-baseline.json:68`); there is no response tool and no `mitigated`/`monitored` state for `heat_wave`/`heat_dome`. [[lat.md/events-markets#Markets and risks#Events]] says events are "scored for response quality," which is not true in the implementation.
- **Heat aid is the wrong loss type.** `DISASTER_AID_KINDS` is `['feed','grazing']` (`disaster-aid.ts:7-9`); a heat-damaged corn stand cannot claim it. `claim_prevented_planting` is for not planting because of an event, not for a heat-blasted flowering crop. No heat-yield indemnity path exists in `insurance-engine.ts#indemnityCents` (`:163`).
- **Magnitude does not reach loss math.** `eventLossCents` is used only for fire (`events.ts:147-170`) and machinery-linked non-crop claims (`non-crop-insurance.ts:475-494`); the `heat_wave` magnitude band (`events-breadth.ts:19`) is therefore reporting-only. [[lat.md/events-markets#Markets and risks#Event magnitude and breadth]] overstates its role.
- **The dome event never exists, so none of the above can be linked to it** (stages 2–3). Heat quality changes are indistinguishable from baseline weather, and the agent cannot demonstrate a dome response to the score.

## How to fix

- Persist `heatDomeLossPct`, `hotDaysAbove35C`, and the triggering `heat_dome` event id on `CropStandState`; echo them in harvest result data and `buildObservation`, and include a `domeLoss` line in `computeDetailedNav` reconciliation so the effect is auditable.
- Wire `scoreEventResponse` into the event system and `scoreFarmRun` through a real response tool (e.g. `respond_to_heat_dome` that books a priced cooling pass with a measurable quality effect); emit an `enablingTool` on the heat alert.
- Add a crop heat indemnity path to `insurance-engine.ts` keyed to a confirmed `heat_dome` event and a measured stand loss, with state-derived loss (no caller amount), and a 72-hour notice analogous to `report_crop_loss`; keep the feed/grazing aid unchanged for forage enterprises.
- Add a seeded counterfactual asserting that harvested bushels, lot value, and terminal NAV are lower in the dome arm and recover after a successful mitigation/replant.

## Evidence

Source-verified: `crop-completion.ts:786-818`; `agronomy.ts:1109-1122`; `disaster-aid.ts:7-9,12-19,78-175`; `tools/registry/disaster-aid.ts`; `insurance-engine.ts:28-36,163`; `tools/registry/insurance.ts:274-280`; `events.ts:393-410`; `scripts/unused-exports-baseline.json:68`; `events-breadth.ts:19,109-121`; `non-crop-insurance.ts:475-494`; `scoring.ts#scoreFarmRun`.
