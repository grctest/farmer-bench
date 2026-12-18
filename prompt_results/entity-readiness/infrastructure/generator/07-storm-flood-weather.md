# Stage 7: Storm, flood and weather damage

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | damage applied by the events system; notices and status tools expose the result |
| Reachable | PASS | `events.ts` calls weather damage for every triggered damage event |
| Executed | PASS | `applyStructureWeatherDamage` / `applyFloodAssetExposure` mutate generator condition |
| Effective | PASS | same condition/failed gates drive power and NAV; no parallel book |
| Observable and recoverable | PASS | `STRUCTURE_STORM_DAMAGE` / flood notices name the repair tool |
| Settled and durable | PASS | condition/resale stamps persisted, once-per-event idempotency |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace (source-verified)

- **Public tool / action.** No direct tool applies weather damage; `get_infrastructure_status` and `get_power_status` disclose post-event state; `protect_flood_assets` (infrastructure.ts order 60, `M/A/E`) is the priced pre-flood protection tool.
- **Registration / availability predicate.** Engine event system; no tool predicate.
- **Handler / engine mutation.** `src/farmbench/engine/events.ts:1177–1202` collects `exposedInfrastructureAssetIds` from **all** infrastructure assets (including the generator) and calls `applyStructureWeatherDamage(base, {eventId, severity, assetIds: exposedInfrastructureAssetIds, clock, seed})` for events in `STRUCTURE_DAMAGE_EVENT_IDS` (`fire`, `hail`, `derecho`, `blizzard`, `winter_storm`). `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (1307–1447) caps storm damage at `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (123), lowers asset `conditionPct`, accumulates `stormDamagePct`, stamps `lastStormDamageEventId` (once per event), promotes `failed` via `#failedAssetStamp` at ≤20, and emits `STRUCTURE_STORM_DAMAGE` with `repair_structure`/`repair_infrastructure_asset`.
- **Flood path.** `events.ts:1203–1221` calls `#applyFloodAssetExposure` for an active flood with an open incident. `infrastructure-assets.ts#applyFloodAssetExposure` (1742–...) caps base exposure at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (126) plus up to `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10` (129) for fields with persisted drainage runoff; one charge per event id; assets use the same `conditionPct`/`failedAssetStamp` gates. `protect_flood_assets` sets `floodProtected` stamps consumed by this path.
- **Scheduler/Night caller.** Events run inside `tick.ts#CANONICAL_SYSTEM_ORDER` as the `events` slot, before scheduler/finance; damage therefore reaches the same Night power and NAV reads.
- **Persisted state and invariants.** `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `floodProtected*` on the asset; `#assertInfrastructureState` bounds these and the invariants reject unknown dates.
- **Observation/alert.** `STRUCTURE_STORM_DAMAGE` notice with ids and repair tool; `observation.infrastructure.assets` shows `floodProtected` (observe-views.ts:2843–2856); asset-watch row turns `blocked` at low condition.
- **Ledger/NAV settlement.** No direct cash post from damage; condition loss reduces `infrastructureAssetNavValueCents` (stage 9) and can disable power (stage 6). Repair restores both.

## Entity-specific checks

- A damaged generator feeds the **same** condition/failed book as inspection and Night failure; no separate "storm-damaged generator" state exists. Source-verified.
- `STRUCTURE_DAMAGE_EVENT_IDS` does not include `flood`; flood is handled by `#applyFloodAssetExposure` (a separate helper with the same condition/failed gates), not by `applyStructureWeatherDamage`. The prompt's phrasing that `applyStructureWeatherDamage` caps flood exposure is therefore imprecise but the capability is live.
- Flood exposure can reach 25% (15 + 10 runoff bonus) on a field with persistently failed drainage; the published `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` is the *base* cap, with the extra budget explicitly published as `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`. Recorded as an informational nuance, not a defect.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
