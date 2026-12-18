# Stage 7 — Storm, flood and weather damage

**Stage verdict: Fully functional**

**Entity:** one `fence`. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` / 365 days. All rows **source-verified**; damage caps are **committed-artifact** constants.

## Complete trace

| Item | Record |
|---|---|
| Public tool / action | `protect_flood_assets` (`operations`, order 60) admits infrastructure asset ids (including a fence) and echoes `protectedInfrastructureAssetIds` (`infrastructure.ts:867–950`). Damage itself is event/Night-driven, not a direct tool call. |
| Registration / availability predicate | `protect_flood_assets` requires a live/forecast flood or `payForSandbags: true`; validates ids against structures, machines and infrastructure assets (`:877–891`). |
| Handler | `events.ts:1177–1202` collects all infrastructure asset ids as `exposedInfrastructureAssetIds` and calls `applyStructureWeatherDamage` for every triggered event whose id is in `STORM_DAMAGE_EVENT_IDS` or `STRUCTURE_DAMAGE_EVENT_IDS`; `events.ts:1203–1223` calls `applyFloodAssetExposure` on a flood night with an open flood incident. |
| Engine mutation | `applyStructureWeatherDamage` (`infrastructure-assets.ts:1307–1447`): severity clamped to `[0,1]`; `damagePct = round(min(MAX_STORM_STRUCTURE_DAMAGE_PCT = 40, severity×40))`; lowers each targeted asset's `conditionPct`, accumulates `stormDamagePct`, stamps `lastStormDamageEventId`, and calls `failedAssetStamp` when condition ≤20. `applyFloodAssetExposure` (`:1742–1950`): `damagePct = round(min(MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15, severity×15))`, plus up to `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10` from persisted drainage runoff, one charge per event id, and `failedAssetStamp` on crossing the threshold. |
| Scheduler / Night caller | `events` system (slot 3 of `CANONICAL_SYSTEM_ORDER`), with the Night-only flood branch in the `events` wrapper (`events.ts#run`, `:1230–1249`). |
| Persisted state / invariants | `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `floodProtected*`; bounded by `assertInfrastructureState`. |
| Observation / alert | `STRUCTURE_STORM_DAMAGE` notice (`:1428–1441`) names structure and asset counts, write-down and enabling tools `repair_structure`/`repair_infrastructure_asset`; `FLOOD_ASSET_DAMAGE` notice (`:1931–1945`). `get_structure_status`/`get_infrastructure_status` expose condition and damage. |
| Ledger / NAV settlement | Condition loss flows once into `scoring.ts#infrastructureAssetNavValueCents`; flood protection sandbagging posts 25,000c once via `SANDBAGGING_COST_CENTS`. |
| Exact source symbols | `STRUCTURE_DAMAGE_EVENT_IDS` (`:114`), `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`:123`), `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (`:126`), `applyStructureWeatherDamage` (`:1307`), `applyFloodAssetExposure` (`:1742`), `failedAssetStamp` (`:1286`), `events.ts:1189/1217`. |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — protection tool admits fence ids; damage notices registered | source-verified | `infrastructure.ts:845`, `observe-alerts.ts` code map |
| Reachable | PASS — event ids wired into the `events` system and flood branch | source-verified | `events.ts:1182–1222` |
| Executed | PASS — severity→damage arithmetic and per-event idempotency | source-verified | `infrastructure-assets.ts:1325–1412`, `:1753–1901` |
| Effective | PASS — a damaged fence feeds the same `failed`/condition gates as an inspection failure; no parallel book | source-verified | `failedAssetStamp` (`:1286`), `applyInfrastructureServiceDerates` |
| Observable / recoverable | PASS — notice names ids/write-down and enabling tool; repair restores condition | source-verified | `infrastructure-assets.ts:1438` |
| Settled / durable | PASS — one write-down via condition, event stamps survive ticks | source-verified | `scoring.ts:788` |
| Repeatable / economical | PASS technically — one charge per event id; no double post | source-verified | `lastStormDamageEventId`/`lastFloodDamageEventId` guards |

**Finding links:** none.
