# Stage 4 — Flood incident playbook response

**Question:** are emergency playbooks exposed and do they change state? **Verdict: wired and functional, but unreachable in the default fixed-seed year.**

## Design intent
`lat.md/tool-catalog.md#Crop and animal expansion` registers incident open/response/status tools. `lat.md/environmental-systems.md#Environmental readiness integration` says flood incidents settle in a 365-day run. Emergency playbooks define step ids and unmitigated loss.

## What works (exposed, reachable, functional)
- `INCIDENT_PLAYBOOKS.flood` publishes 3 actions (`move_machinery` 3,500¢, `sandbag` 2,500¢, `pump` 3,000¢), `deadlineDays: 2`, `lossPerDayCents: 22,000` (`src/farmbench/engine/emergency-response.ts:40-53`).
- Flood events **auto-open** incidents with an `INCIDENT_FLOOD_OPENED` notice naming `respond_to_incident` (`src/farmbench/engine/events.ts:474-503`); `open_incident`/`respond_to_incident`/`get_incident_status` are registered (`src/farmbench/tools/registry/emergency-response.ts`).
- Results now expose `remainingActions`, `deadlineDay`, `lossPerDayCents`, `enablingTool` (`emergency-response.ts:265-315,394-408`); `incidentAlerts` and `Observation.incidents` expose steps and due day (`emergency-response.ts:469-496`, `src/farmbench/engine/observe-views.ts:945-960,1764`).
- Responses mutate real state and cash: balanced ledger debits `repairs`, credits `cash` (`:360-388`); `move_machinery`/`sandbag` set `floodSafe`/`floodProtected` (`:171-206`), which block real per-night asset-condition/resale damage in `applyFloodAssetExposure` (`src/farmbench/engine/infrastructure-assets.ts:461-525`, called from `src/farmbench/engine/events.ts:542-559`). Missing the 2-day deadline posts a containment-scaled cash loss (`emergency-response.ts:411-467`).

## What is broken for an AI agent
- **Floods never trigger on seeds 1–3** (probe in stage 2). No incident is opened, so no playbook is ever on offer in the default year.
- **The `flood_response` driver cannot raise the rate.** It sets `runConfig.shockFrequencyMultiplier: 2` (`src/farmbench/runner/lifecycle-drivers.ts:708-712`), but `shockFrequencyMultiplierFor` only accepts stored values in `[0,1]`; `2` is rejected and falls back to `FALLBACK_SHOCK_MULTIPLIER.standard = 1` (`src/farmbench/engine/run-config.ts:178-183,327-340`). Read-only probe: stored 2 → returns 1. The scenario `flood-response-year` (`src/farmbench/runner/scenario-library.ts:201-206`) is therefore a no-op for flood incidence.
- **`pump` has no physical effect.** It posts cost and advances containment, but `applyPlaybookAssetEffect` handles only `move_machinery`, `sandbag` and the power-outage action (`emergency-response.ts:171-206`); no field water/pond state is changed.
- **Containment rate is not scored.** `incidentContainmentRate` has no caller outside its definition; `scoreFarmRun`/`deriveConductProfile` never read it. Fast response only pays via avoided asset damage and avoided per-night loss, not via the leaderboard signal. `EVENT_MAGNITUDES.flood` is published (`src/farmbench/engine/events-breadth.ts:26`) but `eventMagnitude` is absent from `agronomy.ts` (flat 0.7/0.5 factors at `:999,1198`).

## How to fix
1. Fix `shockFrequencyMultiplierFor` to accept any finite non-negative multiplier (clamp to a published cap), or have the driver set `difficulty: 'stress'` / enable a deterministic flood campaign; add an assertion that `flood-response-year` opens ≥1 flood incident.
2. Give `pump` a real effect: call the (currently dead) tile/pond helpers to reduce `field.pondDepthMm`/`soil.waterMm` for the incident field.
3. Feed `incidentContainmentRate` (state-derived) into `scoreFarmRun` evidence and scale crop/asset flood effects by `eventMagnitude('flood', event.severity)` rather than flat constants.
