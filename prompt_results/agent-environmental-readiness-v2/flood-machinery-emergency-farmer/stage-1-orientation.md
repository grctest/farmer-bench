# Stage 1 — Orientation (flood-emergency farmer)

Verdict: **Works with a dead seam** (`F-02`).

## What works

- **[S]** Incident status, `floodSafe`/`floodProtected` counts and structure cause/damage are published in observation; `emergency-response.ts#INCIDENT_PLAYBOOKS:29+` defines response actions and enabling tools.
- **[S]** `lat.md/weather.md#Climate regimes` documents calibrated flood extremes; `lat.md/environmental-systems.md` documents at-risk environmental assets.

## What is broken / missing for an AI agent

- **[S]** `F-02`: `coldStore` (`emergency-response.ts:23,196-205`) is stamped but never read or published, so an agent cannot identify or protect a cold store specifically.
- **[S]** No `remainingProtectionNights` readout, so the one-night nature of flood protection (`F-04`) is invisible.

## Fix

Publish `coldStore` and `floodProtectedThroughDay` in the infrastructure/incident views.

## Evidence

[S] `src/farmbench/engine/emergency-response.ts:23,29+,196-205`, `src/farmbench/engine/infrastructure-assets.ts:64-68`, `lat.md/environmental-systems.md`.
