# Stage 5 - Response

Evidence: **source-verified** from current `src/`. No runtime probe was run.

## What works (source-verified)

- **Scouting:** `scout_field` (`field-work.ts` ~699) is a paid, phase-free read
  that publishes pest pressure, economic threshold and resistance advice. The
  field read publishes `hailDamagePct` (`observability.ts` ~706) and
  `get_replant_advice` (`observability.ts` ~2731-2813) publishes
  `hailReplantRecommended`.
- **Replant:** `plant_field` accepts a replant of a failed stand; a hail-killed
  stand is identifiable by `deathCause: 'hail'` (`phenology.ts` ~230,
  `crop-kill-gates.ts` ~31), and zone stands remain replantable.
- **Insurance:** `enroll_insurance`, `report_crop_loss`,
  `claim_prevented_planting` and `appeal_insurance_denial` are registered
  (`insurance.ts` ~177, 415, 689, 944). Hail is an eligible force-majeure /
  prevented-planting event id (`insurance-engine.ts` ~96-105), and a loss
  report requires documents, a 72-hour notice and an adjuster hold
  (`insurance.ts` ~419-682, `cropClaimReadiness`). Note the indemnity itself is
  APH x coverage against harvested bushels, not a per-peril hail payout - hail
  loss is settled as a harvest shortfall.
- **Incident response:** a hail event auto-opens an incident whose playbook
  offers `scout_stand`, `file_claim` and `prepare_replant` at a price
  (`emergency-response.ts` ~105-122), with a 1-day deadline and
  `lossPerDayCents` 16,000.

## Gaps for an agent

- **The triage signals are broken or ambiguous** (H2, H3, H4): the hail alert
  and `hailReplantRecommended` fire for essentially every field after any hail
  (unit mismatch), the background floor gives every field damage, and zone
  stands never show partial damage. "Which fields do I scout or replant first"
  is not answerable from severity.
- **No swath geometry or expected remaining loss is published** (M3), so the
  agent cannot rank fields by expected loss before scouting.
- **The hail incident actions are not tied to the swath**: they are priced
  generic mitigations (`scout_stand`, `file_claim`, `prepare_replant`), and the
  incident opens for the event regardless of which fields were hit.
- **The replant advice seam is dead** (L3): `CropWeatherStress.hailReplantRecommended`
  is never fed or read (`crop-zones.ts` ~1899-1902, `agronomy.ts` ~1603-1618).
- **The 72-hour notice is a deadline on the run horizon** (historical, still
  true): a hail event late in the year can push the notice past year end, and
  nothing warns the agent (Low, carried from the previous report).

## Verdict

**Exposed and reachable**: scouting, replant, insurance and incident response
are all real actions with real costs. The severity signal that should drive
them is not reliable yet.
