# Stage 7 - Profit

## Assessment

- Hail is economically real: stand quality loss, possible kill of a young stand,
  a replant decision, and insurance recovery. Per-field swath placement means
  location really changes the bottom line within one event
  (source-verified stages 2-6).
- The edge is decision-quality: focus scouting/replant/claims on the fields
  inside the swath. The 0.3 background floor and free microclimate repositioning
  both weaken that edge, and the hidden geometry prevents the agent from
  identifying swath fields from the forecast wind.
- No fixed-seed 365-day run was executed. The prompt's note calls the published
  lens a generic soil proxy; the reference seeds are unprofitable
  (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

Swath placement is consequential, but only partially legible to the agent. The
cheapest improvements are publishing swath geometry and field distance in the
hail-day readout and closing the free `locationM` override.
