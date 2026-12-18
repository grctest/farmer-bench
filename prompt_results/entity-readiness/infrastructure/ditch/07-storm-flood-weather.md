# Stage 7: Storm, flood and weather damage

**Stage verdict: Fully functional (source-verified).** No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Damage events: `STRUCTURE_DAMAGE_EVENT_IDS` for storms; an active flood with an open flood incident for flood exposure.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | Storm/flood damage helpers are live; `protect_flood_assets` tool is registered. |
| Reachable | PASS | Non-zero seeded event severity; flood requires active flood + open incident. |
| Executed | PASS | `events.ts` calls `applyStructureWeatherDamage` with `assetIds` and `applyFloodAssetExposure`. |
| Effective | PASS | Asset `conditionPct` and `stormDamagePct` fall; failure can be stamped; service derate refreshed. |
| Observable and recoverable | PASS | `STRUCTURE_STORM_DAMAGE` / flood notices name ids and repair tool; protection path is priced. |
| Settled and durable | PASS | Damage stamps make events once-per-event; NAV falls via condition; repair restores. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** `protect_flood_assets` / `action: 'protect_flood_assets'`, phase `M/A/E`, at `tools/registry/infrastructure.ts:845`; accepts comma-separated `assetId` including infrastructure asset ids, optional `payForSandbags`, closed schema; echoes `protectedInfrastructureAssetIds` (945).
- **Registration / availability predicate.** Registered once; validation rejects unknown ids, requires flood window or paid sandbagging (`NO_FLOOD` with enabling args).
- **Handler / engine mutation.** `engine/infrastructure-assets.ts#applyStructureWeatherDamage` (1307): clamps severity to [0,1], `damagePct = min(MAX_STORM_STRUCTURE_DAMAGE_PCT=40, severity*40)` (1329–1334); for each exposed asset id (1366–1379) not already stamped for the event (1380), applies hail swath intensity when relevant (1381–1391), lowers `conditionPct` by `assetDamagePct`, accumulates `stormDamagePct`, stamps `lastStormDamageEventId`, and applies `failedAssetStamp` if condition ≤ 20 (1392–1411); calls `applyInfrastructureServiceDerates` (1417). Flood: `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (126), `COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5` (131), flood exposure lowers asset condition and calls `applyInfrastructureServiceDerates` (e.g. 1755/1821/1913).
- **Scheduler / Night caller.** `engine/events.ts:1177–1195` builds `exposedInfrastructureAssetIds` from all assets and passes them into `applyStructureWeatherDamage` for `STORM_DAMAGE_EVENT_IDS` ∪ `STRUCTURE_DAMAGE_EVENT_IDS` events; `:1217` calls `applyFloodAssetExposure` on a Night tick with an active flood and open incident. `events` is a tick system (`tick.ts:29`).
- **Persisted state and invariants.** `lastStormDamageEventId`/`stormDamagePct`, `lastFloodDamageEventId`/`floodProtected` stamps; `assertInfrastructureState` validates asset bounds.
- **Observation / alert.** `STRUCTURE_STORM_DAMAGE` notice (1438) names damaged asset count, write-down and both repair tools; `protect_flood_assets` reveals protection result.
- **Ledger / NAV settlement.** Damage reduces NAV through condition in `infrastructureAssetNavValueCents`; protection posts 25,000c sandbagging only when no flood window (910–928).
- **Evidence class.** source-verified.

## Entity-specific checks (ditch)

- Storm damage capped at `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`; flood exposure at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`; both are published constants, not caller values.
- A damaged ditch feeds the **same** `conditionPct`/`failed` seam and `applyInfrastructureServiceDerates` as inspection/failure — no parallel damage book for drainage.
- A failed/low-condition ditch then flows into field blocking (Stage 4), service derate (Stage 6) and NAV write-down (Stage 9).
- `events.ts` passes `assetIds` to storm damage (remediation item) — confirmed present. `STRUCTURE_DAMAGE_EVENT_IDS` is wired into the event filter (1183).

## Resolved since prior audit

- Confirmed current: `events.ts` passes `assetIds` into storm damage and wires `STRUCTURE_DAMAGE_EVENT_IDS` (events.ts:1182–1195); `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds` (registry/infrastructure.ts:877–946). New current authority `COLD_STORE_FLOOD_DAMAGE_FACTOR` (infrastructure-assets.ts:131) verified.

## Findings

- No stage-specific finding. Event triggering and severity for seed `ditch-audit-1` were not re-probed.

Back to the [pack index](README.md).
