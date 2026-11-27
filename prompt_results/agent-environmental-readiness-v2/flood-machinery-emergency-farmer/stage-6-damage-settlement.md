# Stage 6 — Damage settlement

Question: is flood damage applied to equipment/structures and reflected in NAV?

## Design intent

`lat.md/enterprise-economics.md` prices structures from a stable full-condition basis; `lat.md/environmental-systems.md#Environmental readiness integration` says infrastructure damage settles into NAV.

## What works (source-verified)

- `src/farmbench/engine/events.ts#createEventSystem` calls `applyFloodAssetExposure` at Night only when an active flood coincides with an **open** flood incident (`:624-645`). A contained incident therefore prevents asset damage entirely — mitigation has a real payoff.
- `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` (`:1142-1234`) computes `damagePct = round(min(15, severity*15))` (`MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `:104`), skips assets with `floodSafe`/`floodProtected` and consumes that protection for the night (`:1156-1214`), dedupes by `lastFloodDamageEventId` (`:1171,1201`), recomputes machine resale from the stable basis (`:1176-1183`) and uses `applyStructureConditionWrite` for structures (`:1207`).
- NAV includes condition/resale write-downs via `src/farmbench/engine/scoring.ts#structureWriteDownCents` (`:285-298`) and `environmentalQualityBreakdown` (`:339-347`); `observe.ts` publishes `stormDamagePct`, `cause` and `structureConditionCents` (`:1955-1963,1986-1993`).

## What is broken / missing for an AI agent

- Protection is consumed after one exposure night even when the flood event lasts several days (`applyFloodAssetExposure:1157-1172,1187-1201`); the second night of the same flood damages assets that were sandbagged once, so a player who mitigates on day 1 still loses value on day 2 unless they respond again — but the playbook action is non-repeatable (`respondToIncident:336-338`). There is no way to renew protection with the incident tool; `protect_flood_assets` (`infrastructure.ts:729`) is a separate action whose interaction with incident containment is undocumented.
- Flood damage severity comes from `eventSeverityMagnitude(event)` (`events.ts:89-98,641`), which uses discrete severity 0.4/0.7/1 rather than the calibrated `EVENT_MAGNITUDES.flood` band (0.65–1.25, `events-breadth.ts:26`); the published magnitude helper is not the live damage input.

## How to fix

- Make `floodProtected` last for the flood event id (compare `floodProtectedThroughDay`/`floodProtectedYearIndex`, which are already stamped in the clear path at `:1160-1168`) rather than one night.
- Feed `eventMagnitude(event.eventId, event.severity)` into `applyFloodAssetExposure` and publish applied damage % per asset.
