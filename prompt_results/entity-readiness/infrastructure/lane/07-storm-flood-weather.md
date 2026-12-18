# Stage 7: Storm, flood and weather damage

**Stage verdict: Fully functional (source-verified).** Storm and flood damage are wired from live events to the same lane condition/service gates, with published caps and per-event idempotency. No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. A `derecho`/`hail`/`fire` storm and an overdue flood must damage a lane through the same condition field the service gates read — not a parallel book.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood` exported; events system registered. |
| Reachable | PASS | `events.ts` wires `STRUCTURE_DAMAGE_EVENT_IDS` and passes every exposed infrastructure asset id; Night flood exposure calls `applyFloodAssetExposure`. |
| Executed | PASS | Damage writes `asset.conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, flood stamps; `failedAssetStamp` promotes to failed at threshold. |
| Effective | PASS | `applyInfrastructureServiceDerates` recomputes the drainage/general factor from the damaged condition, so gates and NAV consume the persisted truth. |
| Observable and recoverable | PASS | `STRUCTURE_STORM_DAMAGE` and `FLOOD_ASSET_DAMAGE` notices name the repair/protection tool; repair restores condition. |
| Settled and durable | PASS | Per-event stamps make damage idempotent; condition/resale feed NAV once; invariants validate state. |
| Repeatable and economical | Not re-probed | No fixed-seed dispatcher run executed. |

## Complete trace

- **Public tool / action + schema.** `protect_flood_assets` (registry/infrastructure.ts:845–951, phase `M/A/E`, hand-written schema with `assetId` comma list and `payForSandbags`) admits infrastructure asset ids (knownIds at 877–883) and echoes `protectedInfrastructureAssetIds` (945–946). Reads: `get_infrastructure_status`, `get_drainage_status`.
- **Registration / availability predicate.** Event damage is automatic in `events` tick system (no tool); protection is optional and priced (`SANDBAGGING_COST_CENTS = 25_000`, 158) when no flood is active.
- **Handler / engine mutation.** `applyStructureWeatherDamage` (`infrastructure-assets.ts:1307–1447`) clamps severity to [0,1], `damagePct = round(min(MAX_STORM_STRUCTURE_DAMAGE_PCT=40, severity*40))` (1325–1334); for each targeted asset computes `conditionPct = max(0, condition−assetDamagePct)` (1398), accumulates `stormDamagePct` (1404–1408), stamps `lastStormDamageEventId`, and applies `failedAssetStamp` (1410). `applyFloodAssetExposure` (1742–1950) caps at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (1753–1758) plus up to `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10` from persisted runoff (1760–1764), writes condition/stamps (1884–1900) and `failedAssetStamp`. `protectAssetsFromFlood` (1670–1735) stamps `floodProtected` on machines, structures and infrastructure assets.
- **Scheduler / Night caller.** `events.ts:1177–1202` collects **all** infrastructure asset ids into `exposedInfrastructureAssetIds` and calls `applyStructureWeatherDamage` for each triggered event whose id is in `STORM_DAMAGE_EVENT_IDS` or `STRUCTURE_DAMAGE_EVENT_IDS` (`fire`, `hail`, `derecho`, `blizzard`, `winter_storm`, 114–120). Night flood exposure calls `applyFloodAssetExposure` (1216–1222). Events run as the `events` slot in `CANONICAL_SYSTEM_ORDER` (`tick.ts:29`).
- **Persisted state and invariants.** `asset.conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `floodProtected` stamps; invariants keep condition 0..100 and paired stamps.
- **Observation / alert.** `STRUCTURE_STORM_DAMAGE` notice names `repair_structure`/`repair_infrastructure_asset` (1438–1439); `FLOOD_ASSET_DAMAGE` notice names `protect_flood_assets` (1941–1942); status publishes condition and repair tool.
- **Ledger / NAV settlement.** Condition/resale write-down is priced once by `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (27–40); no separate weather cash post for a lane.
- **Exact source symbols.** `STRUCTURE_DAMAGE_EVENT_IDS` (114), `MAX_STORM_STRUCTURE_DAMAGE_PCT` (123), `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (126), `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` (129), `applyStructureWeatherDamage` (1307), `applyFloodAssetExposure` (1742), `protectAssetsFromFlood` (1670), `events.ts` wiring (1177–1222).
- **Evidence class.** source-verified.

## Entity-specific checks

- Storm cap 40% — PASS (123, 1331, 1394). Flood exposure cap 15% (+10 runoff) — PASS (126, 1755, 1762).
- `STRUCTURE_DAMAGE_EVENT_IDS` wired and asset ids passed — PASS (`events.ts:1182–1195`).
- A damaged lane feeds the **same** condition and service gates: `applyInfrastructureServiceDerates` is called at 1417 (storm) and 1913 (flood), and `failedAssetStamp` (1286–1299) promotes a lane at ≤20 condition, so `infrastructureBlocksField` and drainage factor see it — PASS. No parallel damage book for lanes.
- Per-event idempotency: `lastStormDamageEventId` / `lastFloodDamageEventId` prevent a second charge from the same event (1380, 1881) — PASS.
- Protection consumes the stamp after one exposure night (`applyFloodAssetExposure` clears `floodProtected`, 1867–1881) — PASS.

## Resolved since prior audit

- Confirmed current: `events.ts` passes `assetIds` to storm damage and wires `STRUCTURE_DAMAGE_EVENT_IDS` (1177–1195); `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds` (registry/infrastructure.ts:877–883, 945–946).

## Findings

- No stage-specific finding; see the pack-wide findings in `findings-and-fixes.md`.

Back to the [pack index](README.md).
