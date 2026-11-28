# Stage 07 — Storm, flood and weather damage (fence)

**Intent.** A storm or flood damages the fence through the same condition/service gates, capped and idempotent, not a parallel book.

## End-to-end trace

| Gate | Current source (source-verified) | Result |
|---|---|---|
| Public tool | `protect_flood_assets` (`tools/registry/infrastructure.ts`, order 60) accepts a comma-separated `assetId` list; no tool applies storm damage directly (event-driven) | Pass with F-05 |
| Storm authority | `engine/infrastructure-assets.ts#applyStructureWeatherDamage` lines 751-866: `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (line 101); per-event `lastStormDamageEventId` idempotency; accepts `assetIds`/`fieldId` | Pass in isolation |
| Storm caller gap | `engine/events.ts` lines 621-635 passes only `{eventId, severity, clock, seed}` for `STORM_DAMAGE_EVENT_IDS`; with no asset ids or field id the asset loop returns every asset untouched (lines 811-817). `STRUCTURE_DAMAGE_EVENT_IDS` has no caller | F-02 |
| Flood caller | `events.ts` line 650 calls `applyFloodAssetExposure` (lines 1142-1290), capped at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (line 104) and per-event idempotent — flood DOES reach the fence | Pass |
| Protection tool gap | `protect_flood_assets` builds `knownIds` from structures/machines only and rejects fence ids with `UNKNOWN_ASSET`; result omits `protectedInfrastructureAssetIds` | F-05 |
| Persisted state / invariants | Damage writes `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`/`lastFloodDamageEventId`, then `applyInfrastructureServiceDerates` | Pass for flood |
| Observation | `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` notices published with enabling tools (`repair_structure`/`protect_flood_assets`) | Pass |
| Ledger / NAV | Damaged condition feeds the single NAV bucket; no second pricing path | Pass |

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| 40% storm cap | `applyStructureWeatherDamage` line 101, 773-778 | source-verified | Pass |
| 15% flood cap | `applyFloodAssetExposure` line 104, 1148-1153 | source-verified | Pass |
| Live storm caller omits asset ids | `events.ts` lines 623-628 | source-verified | F-02 |
| Flood reaches assets | `events.ts` line 650 | source-verified | Pass |
| Protection id rejection | `infrastructure.ts` lines 745-756 | source-verified | F-05 |

**Findings:** F-02 (High), F-05 (Medium). **Regression:** positive — a seeded storm on the fence's field reduces condition by <= 40 and the theft gate reads it; sandbagging during a flood window protects the fence. Negative — replayed event id or protected asset produces no second damage; unknown protection id -> `UNKNOWN_ASSET`.
