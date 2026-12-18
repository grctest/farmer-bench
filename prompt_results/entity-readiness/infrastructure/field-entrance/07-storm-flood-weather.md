# Stage 7: Storm, flood and weather damage

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `protect_flood_assets` (phase M/A/E) and `get_infrastructure_status` expose flood protection and condition; no separate "storm damage" tool is needed (event system is internal). |
| Reachable | PASS | Storm damage runs from `events.ts#...run` on triggered `STRUCTURE_DAMAGE_EVENT_IDS`; flood exposure runs on Night when an active flood overlaps an open flood incident. |
| Executed | PASS | `applyStructureWeatherDamage` lowers condition and resale together for structures and stamps condition/`failed` for infrastructure assets; `applyFloodAssetExposure` does the same with the 15% exposure cap. |
| Effective | PASS | A damaged `field_entrance` feeds the same `conditionPct`/`failed` seam and is re-gated by `applyInfrastructureServiceDerates`, so block/NAV/service reads use it. |
| Observable and recoverable | PASS | `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` notices name repair/protection tools; `protect_flood_assets` echoes protected ids. |
| Settled and durable | PASS | Per-event id stamps prevent double charging; invariants validate stamps and condition. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed. |

## Complete trace

- **Public tool / action / schema.** `protect_flood_assets` (`registry/infrastructure.ts:880-952`) admits infrastructure asset ids, requires an active/forecast flood or a priced `payForSandbags` path (`SANDBAGGING_COST_CENTS = 25_000`), and echoes `protectedInfrastructureAssetIds`. `get_infrastructure_status` exposes condition/`failed`/service.
- **Registration & availability predicate.** Internal event system `events.ts#createEventSystem` (imports at `events.ts:23-26`); runs when an event triggers and severity > 0.
- **Engine mutation.** `applyStructureWeatherDamage` (`infrastructure-assets.ts:1307-1447`): clamps severity to [0,1], `damagePct = round(min(MAX_STORM_STRUCTURE_DAMAGE_PCT=40, severity*40))` (1325-1334); for structures lowers condition and resale via `applyStructureConditionWrite` (1338-1365); for infrastructure assets applies the same capped damage, a `failedAssetStamp` when condition falls to ≤20 and a per-event `lastStormDamageEventId` (1366-1412). `applyFloodAssetExposure` (`:1742-1950`) caps exposure at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (1753-1758) with a persisted runoff bonus capped at `15 + FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT(10)` (1760-1764), applies it to exposed assets (1866-1901) with cold-store protection factor `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5` (1823-1826) and a protection stamp consumed on that Night.
- **Scheduler/Night caller.** `events.ts:1177-1202` computes all infrastructure asset ids, checks each triggered event against `STRUCTURE_DAMAGE_EVENT_IDS` (`:114-120`, `fire,hail,derecho,blizzard,winter_storm`) or `STORM_DAMAGE_EVENT_IDS`, then calls `applyStructureWeatherDamage` with `assetIds` and `applyMachineStormDamage`. Flood exposure at `events.ts:1203-1224` calls `applyFloodAssetExposure` on Night when an active flood overlaps an open flood incident.
- **Persisted state & invariants.** `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `lastFloodDamageYearIndex`, `floodProtected*` on `InfrastructureAssetState`; validated by `assertInfrastructureState` and the once-per-event guards.
- **Observation/alert.** `STRUCTURE_STORM_DAMAGE` notice names `repair_structure`/`repair_infrastructure_asset` (`infrastructure-assets.ts:1428-1441`); `FLOOD_ASSET_DAMAGE` notice names `protect_flood_assets` (`:1931-1945`); `noticeEnablingTool` resolves both (`observe-alerts.ts:4447-4448`).
- **Ledger/NAV settlement.** No cash posts from damage itself; NAV condition write-down is owned by `applyStructureWeatherDamage` and priced once by `computeNav` via `infrastructureAssetNavValueCents` (`scoring.ts:788,795`; `scoring-nav-helpers.ts:27-40`), matching the "single-authority" contract. Repair restores condition/resale through the same basis.
- **Exact source symbols.** `applyStructureWeatherDamage` (`infrastructure-assets.ts:1307`); `applyFloodAssetExposure` (`infrastructure-assets.ts:1742`); `protectAssetsFromFlood` (`infrastructure-assets.ts:1670`); `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:114`); `MAX_STORM_STRUCTURE_DAMAGE_PCT` (`:123`); `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (`:126`); `COLD_STORE_FLOOD_PROTECTION_FACTOR` (`:132`); `events.ts:1182-1224`.

## Entity-specific checks

- `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` applied to `STRUCTURE_DAMAGE_EVENT_IDS` and flood exposure — PASS.
- A damaged `field_entrance` writes the same `conditionPct`/`failed` fields as an inspected or Night-failed one and re-derives service derates — PASS; no parallel damage book.
- Storm event wiring passes `assetIds` for all infrastructure assets (`events.ts:1177-1195`); the per-event stamp prevents the same storm charging an asset twice (`infrastructure-assets.ts:1380`) — PASS.
- `protect_flood_assets` admits infrastructure ids and echoes `protectedInfrastructureAssetIds` — PASS (`registry/infrastructure.ts:938-948`).

## Findings

No stage-specific finding. Open items are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- `events.ts` passes `assetIds` to storm damage and wires `STRUCTURE_DAMAGE_EVENT_IDS` — verified at `events.ts:1182-1195` (source-verified).
- `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds` — verified at `registry/infrastructure.ts:938-948` (source-verified).
- `COLD_STORE_FLOOD_PROTECTION_FACTOR` present at `infrastructure-assets.ts:132` — verified.

Back to the [pack index](README.md).
