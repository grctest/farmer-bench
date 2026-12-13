# Stage 5 - Response

Question: can the agent scout, replant or file insurance on damaged fields, with severity driving the decision?

## Recovery actions that exist

- **Scout:** `scout_field` is a paid, owner-hour action with bounded history (`engine/scouting.ts`); free field walks persist observations. It reports pest/moisture/nutrient findings, not swath geometry.
- **Inspect:** `get_field_status`, `get_fields`, `get_replant_advice` and `get_field_microclimate` are read-only.
- **Replant:** `plant_field` can establish a new stand after the old one failed; the failed stand keeps its history. `get_replant_advice` reports `replantFeasible` from the calendar and the crop's GDD target.
- **Insurance:** `report_crop_loss` files the 72-hour notice for an insured crop; `claim_prevented_planting` is available for hail because `insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS` includes `hail`; `appeal_insurance_denial` is the appeal path.
- **Incident:** a hail event can auto-open a `hail` incident with its playbook (`emergency-response.ts#INCIDENT_PLAYBOOKS.hail`); `respond_to_incident` charges the listed actions and `get_incident_status` reports status.

## Does severity drive the decision?

Only weakly and incorrectly:

- The replant recommendation compares `hailDamagePct >= 0.35` against a 0..100 value, so essentially every hail-damaged field clears the threshold (HS-01). Severity cannot separate a light nick from a destroyed stand.
- The alert message multiplies the percentage again for display (HS-08), so the number an agent reads is 100x the stored value.
- The stand kill gate (`>= 0.6` intensity) is the one severity-driven decision that is dimensionally correct.
- `replantFeasible` is date/GDD driven and does not consider the hail damage amount.
- Zoned stands have no persisted hail damage, so for a zoned field the only signal is a failed stage, not a severity (HS-07).

## Insurance response detail

Hail is accepted as a prevented-planting event and as force majeure, but there is no hail-specific claim path: the generic crop-loss notice and APH settlement apply. A loss notice needs a recorded loss day and documents; the hail event can supply the incident evidence but the tool does not link the event id to the claim automatically.

## Stage verdict

Actions exist (scout, replant, insurance, incident). Severity-driven decision: no, because of the unit bug and missing zone stamp.
