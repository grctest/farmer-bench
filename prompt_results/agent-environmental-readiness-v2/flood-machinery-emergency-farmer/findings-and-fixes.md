# Findings and fixes — flood machinery emergency

Verdict **READY-WITH-GAPS**: floods open incidents and really damage assets, but mitigation
is shallow (one-night protection, one-shot exposure) and one paid action is bookkeeping only.

## F1 [High] `move_machinery` protects nothing

- **Where:** `src/farmbench/engine/emergency-response.ts` flood playbook action
  `move_machinery` (cost 3,500c) vs. `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`
  (iterates every machine; only reads `machine.floodSafe`/`lastFloodDamageEventId`).
- **Why:** the agent pays for an action that cannot change the damage outcome; the cold-store
  `sandbag` action is the only one with a state effect.
- **Fix:** stamp machine protection fields on `move_machinery` and honour them in exposure.
- **Evidence:** source-verified.

## F2 [High] One-night flood protection and one-shot exposure

- **Where:** `floodProtectedThroughDay` set by `sandbag`; `lastFloodDamageEventId` guard in
  `applyFloodAssetExposure`; `incidentLossOnceKey` in `advanceIncidentsNight`.
- **Why:** a multi-day flood damages once and charges once; a sandbag lasts one night. The
  prompt's "[High] one-shot incident loss and one-night flood protection" is confirmed.
- **Fix:** key exposure per flood night and keep protection until the incident resolves.
- **Evidence:** source-verified.

## F3 [Medium] Flood trigger is not weather-coherent

- **Where:** `src/farmbench/engine/events.ts#rollEvents` / events catalog flood probability.
- **Why:** flood can fire in a dry spell and fail after heavy rain; the agent cannot plan.
- **Fix:** gate/scale the flood draw by accumulated precipitation and soil saturation.
- **Evidence:** source-verified.

## F4 [Medium] No paired flood-response lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add armed-flood `respond`/`ignore` arms over a multi-night horizon with NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F5 [Low] No exposure card or protection disclosure

- **Where:** observation projection (`src/farmbench/engine/observe-views.ts`).
- **Fix:** project the active flood, open incidents, protected assets and cold stores together.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `createEventSystem` auto-opens a flood incident with a handoff notice.
- **source-verified** `respondToIncident` charges actions once and sandbagging protects cold stores.
- **source-verified** `advanceIncidentsNight` posts a real loss for an overdue incident.
- **source-verified** flood exposure lowers machine/structure condition and resale (NAV).
- **source-verified** `compoundLossFactor` amplifies overlapping hazards.
