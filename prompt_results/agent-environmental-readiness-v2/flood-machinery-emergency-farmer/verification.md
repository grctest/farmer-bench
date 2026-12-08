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

## Enhancement pass

Re-derived every material claim against current source; runtime not re-probed.

- Re-verified (source-verified): `applyFloodAssetExposure` (`src/farmbench/engine/infrastructure-assets.ts:1636-1836`), cold-store constants (":130-131"), targeted protection stamping (`:1569-1634`), flood incident playbook and response effects (`src/farmbench/engine/emergency-response.ts:162`, `:250-269`, `:270-278`, `:425-530`, `:557-650`), event-to-incident handoff and Night asset exposure (`src/farmbench/engine/events.ts:1096-1137`, `:1197-1218`), event magnitude band (`src/farmbench/engine/events-breadth.ts:15-52`), extreme metadata (`src/farmbench/engine/calibrated-weather.ts:315-426`), observation fields (`src/farmbench/engine/observe.ts:2265-2273`, `:2342-2354`), and targeted tool pricing (`src/farmbench/tools/registry/infrastructure.ts:786-875`).
- Corrected: F2 - `check_cold_chain` marks every structure as a cold store, and `coldStoreDamagedIds` is never consumed.
- New: N1 - targeted flood protection is free during a flood while the incident sandbag action costs 2,500c.
- Not verified: actual seed-42 flood occurrence and NAV impact, and the net reward of mitigation versus neglect - runtime not re-probed, no committed artifact.
- Queries used: `coldStore` and `coldStoreDamagedIds` (include `*.ts`, path `src/farmbench`); `floodProtectedThroughDay|floodProtectedYearIndex` (same scope); direct reads of the flood, incident, events, observation and infrastructure tool files.
- Evidence-class summary: 8 original findings - 7 confirmed, 1 corrected, 0 invalidated; 1 new; all source-verified. No runtime-probed or committed-artifact claims were added.
