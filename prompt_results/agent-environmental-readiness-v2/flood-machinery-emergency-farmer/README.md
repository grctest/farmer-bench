# Flood-machinery emergency farmer — agentic readiness audit (v2)

## Verdict

**Incident loop is live; cold-store protection is a dead seam and the profit lens is a proxy.** Flood events auto-open `flood` incidents, playbook responses post real costs and set protection flags, overdue incidents post 22,000c/day losses, and active floods damage unprotected assets with canonical condition/resale writes. Two gaps: `coldStore` is written but never read by any damage/scoring path, and the committed profit lens is a 1-day machine-condition proxy.

Method: docs first (root `README.md`, non-test `lat.md/`), then direct source reads. No runtime probe was run for this lens; all claims are **source-verified**. No live provider was invoked; nothing outside this folder was modified.

## Lens

Floodwater threatening equipment and cold stores only: do incidents open, mitigation mutate state, and nightly damage reach NAV, or is it notice-only? Out of scope: crop yields, herd health, marketing.

## Key design docs

- `lat.md/weather.md#Climate regimes` / `#Events` — extremes, flood probability.
- `lat.md/environmental-systems.md` — environmental assets at risk.
- `lat.md/compliance-trade.md` — incident/reporting consequences.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — emergency/incident groups and fallback schemas.

## Key source symbols (verified present)

- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` (`major_flood`, `:296-304`), `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` (`flood: 0.65–1.25`, `:26`).
- `src/farmbench/engine/events.ts#createEventSystem` (`:290`; auto-open `:552-581`; flood asset exposure `:624-645`).
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` (`:29`; `flood` `:40-53`, 22,000c/day, 2-day deadline), `#openIncident` (`:265`), `#respondToIncident` (`:318`), `#applyPlaybookAssetEffect` (`:170-205`), `#advanceIncidentsNight` (`:412`).
- `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` (`:1142-1234`), `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (`:104`, 15).
- `src/farmbench/tools/registry/emergency-response.ts` — `open_incident` (`:22`), `respond_to_incident` (`:46`), `get_incident_status` (`:84`); `src/farmbench/tools/registry/infrastructure.ts#protect_flood_assets` (`:729`).
- `src/farmbench/engine/observe.ts#buildObservation` publishes `incidents`, `floodProtected`, `structures[].floodProtected` (`:2032-2044`).
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#machineLens` (`:457`), lens entry (`:954-960`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Flood trigger](stage-2-flood-trigger.md)
3. [Incident open](stage-3-incident-open.md)
4. [Mitigation](stage-4-mitigation.md)
5. [Nightly progression](stage-5-nightly-progression.md)
6. [Damage settlement](stage-6-damage-settlement.md)
7. [Profit](stage-7-profit.md)

## What works

- `flood` catalog probability 0.08, calibrated `major_flood` band and `EVENT_MAGNITUDES.flood` bound the trigger.
- Triggered floods auto-open incidents with notices and an `respond_to_incident` enabling tool.
- Response actions charge real costs and set `floodSafe`/`floodProtected`; unmitigated incidents post nightly losses; active floods damage unprotected assets through canonical condition/resale writes; observation exposes incidents and protection counts.

## What is broken / missing

- **Medium:** `coldStore` is a declared/stamped seam (`emergency-response.ts:23,196-205`) but is never read by `applyFloodAssetExposure`, scoring or any observation block — cold stores get no special damage or protection behavior.
- **Medium:** playbook `move_machinery`/`sandbag` protect **all** machines/structures (`emergency-response.ts:176-194`), ignoring the targeted `protect_flood_assets` tool; a cheap blanket mitigation may dominate the intended triage decision.
- **High:** profit lens is a 1-day machine-condition proxy (`lifecycle-drivers-environmental.ts:954-960`).

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).
