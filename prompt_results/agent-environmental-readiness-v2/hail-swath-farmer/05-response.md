# 05 — Response

Stage 5: can the agent scout, replant, or file insurance on the damaged fields, with severity driving the decision?

## Available response tools (source-verified)

| Action | Tool | Hail-relevant behaviour |
|---|---|---|
| Read damage | `get_field_status` (`observability.ts:745`), `get_observation` fields, `get_replant_advice` (`observability.ts:2931`) | `hailDamagePct`, `hailDamageBand`, `hailReplantRecommended` |
| Alert | `observe-alerts.ts:1589` | `crop:hail:<field>` at `>= 0.2` damage; enablingTool `get_field_microclimate` |
| Scout | `scout_field` (`field-work.ts:708`) | pest pressure only — does not read hail |
| Replant | `plant_field` (`registry-work-order-planting.ts:876`) | `replant:true` allowed only when stand is `failed` |
| Terminate | `terminate_crop` (`registry-work-orders.ts#terminationAllowedForStand`) | only `failed` stage or a cover crop |
| Insurance | `report_crop_loss` (`insurance.ts:555`), `claim_prevented_planting` (`insurance.ts`) | hail is in `PREVENTED_PLANTING_EVENT_IDS` and force majeure |
| Exposure control | `set_field_microclimate` (`quotes.ts:1042`) | free `locationM` / `hailRiskMultiplier` edit |
| Arm a storm | `arm_disaster_campaign {eventId:'hail'}` (`events.ts` tool 5.07) | works, shows `watch`/`warning` via `get_events` |

## What works (runtime-probed)

- **Public arming (H-01 resolved).** `arm_disaster_campaign {eventId:'hail', startDay:3}`
  returned `OK`, `get_events` showed `stage: 'watch'` and then `'onset'`, and
  `get_observation.alerts` carried the hail event (`runtime-probed` P2).
- **Damage alert (H-04 resolved).** `observe-alerts.ts:1589` emits
  `crop:hail:<field>` when `hailDamagePct >= 0.2`, with `enablingTool:
  'get_field_microclimate'`. Source-verified; fires once a stand is hit.
- `get_replant_advice` surfaces `hailReplantRecommended` when
  `deathCause === 'hail'` or `hailDamagePct >= 0.35`.
- Consolidated storm-armed events also open a hail incident
  (`events.ts` incident mapping around 1108), giving a `respond_to_incident`
  path.

## What is broken or missing

1. **A hail-damaged but surviving stand cannot be cleared for replant (F-06).**
   `terminationAllowedForStand` (`registry-work-orders.ts:232`) returns true only
   for `stage === 'failed'` or a cover crop. A grain_fill stand with
   `hailDamagePct 29%` (or even ≥35% and `hailReplantRecommended` true) still
   cannot be terminated, so the prompt's "replant damaged fields" response is
   unavailable unless the stand actually died. (source-verified)
2. **`scout_field` has no hail branch.** It reads pest pressure only
   (`field-work.ts:708`); scouting a hail-hit field returns no hail signal. The
   agent must know to call `get_field_status` / `get_replant_advice` instead.
3. **The hail alert's enablingTool is a dead end (F-07).** The alert message says
   "check get_field_microclimate exposure", but that tool (`observability.ts:2531`)
   publishes only the static profile and local weather (no wind direction, no
   swath, no current `hailDamagePct`). An agent following the hint learns nothing
   new.
4. **Insurance does not read severity (F).** `report_crop_loss` validates the
   policy, timeliness, documents and `lossDay`; it does not consume
   `hailDamagePct`, so the claim is not tied to the per-field severity the prompt
   expects to drive the decision. `claim_prevented_planting` needs an active
   eligible event but also does not read the damage.
5. **Exposure can be gamed for free (F-05).** `set_field_microclimate` lets the
   agent move a field within ±5,000 m and set `hailRiskMultiplier` 0..3 without a
   ledger charge, so "focus scouting and replant effort" can be replaced by
   repositioning the field out of the band.
6. **No in-season replant cost quote from the hail path.** `replantEconomics`
   exists in the planting handler, but the hail branch offers no "should I
   replant after hail" tool; `get_replant_advice` reports `hailReplantRecommended`
   without the yield/cost math the prompt expects.

## Score for the stage

**Partial.** The agent can discover the damage, read a hail-specific replant
flag, arm/see the storm, and file a crop loss claim; it cannot clear a surviving
hail-damaged stand, the scouting tool ignores hail, and the alert hint is useless.

## Fixes

- Allow `terminate_crop` / `plant_field replant` when `hailDamagePct` exceeds a
  threshold (mirror `hailReplantRecommended`). (F-06)
- Add a hail section to `scout_field`'s output or point the alert at `get_field_status`.
- Change the hail alert's `enablingTool` to `get_field_status` (or add swath data
  to `get_field_microclimate`). (F-07)
- Have `report_crop_loss` record the per-field `hailDamagePct` and use it in the
  claim; or add a hail-specific loss report.
- Tighten `set_field_microclimate` (F-05).
