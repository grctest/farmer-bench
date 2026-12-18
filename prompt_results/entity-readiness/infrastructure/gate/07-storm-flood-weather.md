# Stage 7: Storm, flood and weather damage

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | damage helpers exported; storm/flood tools registered |
| Reachable | PASS | `events` system triggers damage on wired event ids; `protect_flood_assets` admits asset ids |
| Executed | PASS | `events.ts` passes `assetIds` (all infrastructure assets, gate included) and wires `STRUCTURE_DAMAGE_EVENT_IDS` |
| Effective | PASS | caps applied to the same condition/failure state the service gates read |
| Observable and recoverable | PASS | `get_structure_status`, `get_infrastructure_status`, `protect_flood_assets` echoes, damage notices |
| Settled and durable | PASS | per-event stamps prevent double damage; NAV prices condition once |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Storm caller.** `src/farmbench/engine/events.ts` lines 1177–1195 builds `exposedInfrastructureAssetIds = assets.map(a => a.id)` and calls `applyStructureWeatherDamage(base, { eventId, severity: eventSeverityMagnitude(event), assetIds: exposedInfrastructureAssetIds, clock, seed })` for each triggered event whose id is in `STORM_DAMAGE_EVENT_IDS` or `STRUCTURE_DAMAGE_EVENT_IDS`. This is the resolved "events.ts passes assetIds and wires STRUCTURE_DAMAGE_EVENT_IDS" item from the prior audit.
- **Storm helper.** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (1307–1447): `severity = clamp(input.severity, 0, 1)`; `damagePct = round(min(MAX_STORM_STRUCTURE_DAMAGE_PCT = 40, severity × 40))`; each targeted asset's `conditionPct = max(0, existing − damagePct)`; `lastStormDamageEventId` prevents a second charge in the same event; `failedAssetStamp` promotes an asset to `failed` once condition ≤ `STRUCTURE_FAILED_CONDITION_PCT` (20); `INFRASTRUCTURE_CONSTRUCTED`-style notice `STRUCTURE_STORM_DAMAGE` names `repair_structure or repair_infrastructure_asset`. Damaged assets feed the same condition and service gates (no parallel book).
- **Event ids.** `STRUCTURE_DAMAGE_EVENT_IDS = ['fire','hail','derecho','blizzard','winter_storm']` (line 114); `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (123).
- **Flood caller.** `src/farmbench/engine/events.ts` lines 1203–1222 calls `applyFloodAssetExposure` on an active, overdue flood at Night. `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` (1742) caps unprotected exposure at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`, adds at most `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10` for persisted drainage runoff (`floodRunoffExposureBonusPct`), stamps `lastFloodDamageEventId` and promotes failure via `failedAssetStamp`, emitting `FLOOD_ASSET_DAMAGE`.
- **Protection.** `src/farmbench/tools/registry/infrastructure.ts#protect_flood_assets` (order 60) accepts comma-separated machine/structure/**infrastructure asset** ids, prices sandbagging at `SANDBAGGING_COST_CENTS = 25_000` when no flood window is active, and echoes `protectedInfrastructureAssetIds` (resolved prior item). `protectAssetsFromFlood` stamps `floodProtected`/`floodProtectedThroughDay`; exposure consumes the stamp after one night.
- **Cold-store factor.** `COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5` and `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5` apply only to cold stores, not gate — scope guardrail respected.
- **Invariants / NAV.** Damage writes persisted condition and `stormDamagePct`; `assertInfrastructureState` checks failure dates; `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` prices the lower condition, so the write-down reaches NAV once (stage 9).

## Entity-specific checks

- A damaged gate feeds the same `failed`/condition state that blocks pasture and raises theft exposure — source-verified.
- A gate damaged to ≤20 condition is promoted to `failed` by `failedAssetStamp` — source-verified.
- No runtime probe: the event draw and damage magnitude on seed `gate-audit-140` were not re-rolled.

## Findings

- No stage-specific finding. Back to the [pack index](README.md).
