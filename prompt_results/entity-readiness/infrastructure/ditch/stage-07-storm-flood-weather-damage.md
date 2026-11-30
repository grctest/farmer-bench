# Stage 7 — Storm, flood and weather damage (`ditch`)

Verdict: **Partially functional** (cap/books exist; storm has no live asset caller; flood tool refuses the id). Evidence: **source-verified**.

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Storm cap | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`infrastructure-assets.ts:104`) | Pass (helper) |
| Storm wiring | `events.ts:818-825` omits `assetIds`/`fieldId`; `applyStructureWeatherDamage:1061-1067` skips assets | Fail (DIT-01) |
| Event authority | `STRUCTURE_DAMAGE_EVENT_IDS` (line 95) uncalled; live set `STORM_DAMAGE_EVENT_IDS` in events.ts | Fail |
| Flood exposure | `applyFloodAssetExposure` called from `events.ts:847`; cap 15 (line 107) | Pass |
| Flood protection tool | `knownIds` excludes asset ids (`infrastructure.ts:745-748`) | Fail (DIT-03) |

## Complete trace

- **Public tool/action + schema**: `protect_flood_assets {assetId, payForSandbags?}`; no storm-damage tool (event-driven).
- **Availability predicate**: flood tool requires active/forecast flood or paid sandbagging; currently rejects ditch ids before that check.
- **Handler**: `protectAssetsFromFlood` stamps `floodProtected` on matched assets; tool result omits `protectedInfrastructureAssetIds`.
- **Engine mutation**: storm helper lowers condition and stamps `lastStormDamageEventId` (per-event idempotency at line 1071) — but only when an asset target is supplied. Flood exposure lowers condition by ≤15 and clears protection after one night.
- **Scheduler/Night caller**: `events.ts#createEventSystem` night trigger; flood exposure only at night with an active flood plus an open incident.
- **Persisted state/invariants**: `stormDamagePct`, `lastStormDamageEventId`, `floodProtected*` stamps on the asset; no invariant violation observed.
- **Observation/alert**: `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` notices carry enabling tools in the code map; the asset itself is not damaged by storms.
- **Ledger/NAV**: storm write-down is condition-driven through `scoring-nav-helpers.ts` once wired; sandbagging posts 25,000c when no flood is active.
- **Exact source symbols**: `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood`, `STRUCTURE_DAMAGE_EVENT_IDS`, `STORM_DAMAGE_EVENT_IDS`.
- **Evidence class**: source-verified; runtime not re-probed.

## Findings

DIT-01 (High), DIT-03 (Medium). Both open, re-derived from current source. No parallel damage book exists — a wired storm would feed the same condition/service gates.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `events.ts#createEventSystem (assetIds)`, `STRUCTURE_DAMAGE_EVENT_IDS`, `applyStructureWeatherDamage`, `protect_flood_assets`. No dispatcher probe, live provider, `bun test` or full suite was run.
