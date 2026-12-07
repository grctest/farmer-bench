# Verification

## What was verified

- Flood catalog event probability and duration.
- `flood` incident playbook, auto-open from the event system, manual `open_incident`.
- `respond_to_incident` cost posting, action recording, containment and asset stamps.
- `advanceIncidentsNight` loss posting, escalation, dedup and cap.
- `applyFloodAssetExposure` machine/structure/asset damage, cold-store factors and one-shot keys.
- `protect_flood_assets` registration and targeting.
- `EVENT_MAGNITUDES.flood` and the absence of a `major_flood` live trigger.
- Absence of a flood-specific profit driver.

## What was not verified

- No runtime probe, no model provider, no `bun test`, no check chain.
- Actual seed-42 flood occurrence and NAV impact.
- Real dispatcher path success for any tool.

## Queries used (scoped to `src/farmbench`, include `*.ts`)

- `INCIDENT_PLAYBOOKS|openIncident|respondToIncident|advanceIncidentsNight|REPLANT_SEED_UNITS|flood`
- `openIncident|advanceIncidentsNight|respondToIncident`
- `applyFloodDamage|protectFloodAssets|settleFlood|floodDamage`
- `applyFloodAssetExposure|protectFloodAssets|protect_flood_assets|markFloodProtection`
- `COLD_STORE_FLOOD|flood|coldStore`
- `compoundLossFactor`
- `EVENT_MAGNITUDES|flood|compoundLossFactor`

## Evidence summary

Source-verified at the cited lines. The positive evidence is a complete trigger -> incident -> response ->
loss -> asset-damage loop; the negative evidence is its one-shot/per-night bounds and the unreachable cold-store
seam.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days, runtime not re-probed.
