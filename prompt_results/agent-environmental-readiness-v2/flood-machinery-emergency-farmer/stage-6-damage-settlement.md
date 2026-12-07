# Stage 6 — Damage settlement

Flood damage must reach equipment and cold stores and show in NAV.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Caller | Night, active flood AND open flood incident | `src/farmbench/engine/events.ts:1197-1218` |
| Damage helper | `applyFloodAssetExposure` | `src/farmbench/engine/infrastructure-assets.ts:1641-1836` |
| Max damage | 15% condition (+ up to 10% runoff) | `:124-128,1652-1663` |
| Machines | Condition/resale loss, `lastFloodDamageEventId` | `:1665-1697`
| Structures | Condition loss, `cause: 'flood'` | `:1698-1755`
| Cold store damage | 0.5x exposure factor | `:1713-1721`
| Cold store protection | Still damaged by 0.5 of exposure | `:1722-1745`
| One-shot | Returns if `lastFloodDamageEventId === eventId` | `:1680-1682,1726-1728,1772-1774`
| Protection consumed | Cleared in the same night | `:1666-1679,1699-1712,1758-1771`
| Notice | `FLOOD_ASSET_DAMAGE` | `:1814-1831`
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** damage is observed through condition and alerts; mitigation via `protect_flood_assets`.
- **Registration/availability:** events system always present (`createStandardSystems`).
- **Handler:** maps every machine/structure/asset.
- **Engine mutation:** condition, resale, storm damage, flood stamps.
- **Scheduler/Night caller:** `events.ts:1197-1218`.
- **Persisted state/invariants:** condition clamped at 0.
- **Observation/alert:** `FLOOD_ASSET_DAMAGE` -> `protect_flood_assets`.
- **Ledger/NAV:** resale and structure value fall, reducing NAV; no direct cash post.
- **Source symbol file:line:** `src/farmbench/engine/infrastructure-assets.ts:1641-1836`.
- **Evidence class:** source-verified.

## Verdict

**Partially functional.** Damage is real and settled into NAV, but each asset is charged at most once per flood event, protection lasts one night, and cold-store damage is only reachable if a power-outage action previously flagged a structure (F1/F2/F5).
