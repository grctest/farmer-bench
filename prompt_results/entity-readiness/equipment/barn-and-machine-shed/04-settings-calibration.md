# Stage 4 — Settings and calibration

**Verdict: Partially functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| 40% storm cap enforced in damage math, not caller-supplied | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`, `applyStructureWeatherDamage` (`infrastructure-assets.ts` 123, 1329–1334), `applyMachineStormDamage` (1487–1492) | source-verified | pass |
| 15% flood exposure base enforced | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`, `applyFloodAssetExposure` (126, 1753–1758) | source-verified | pass |
| Caller cannot exceed caps by argument | Event severity comes from `eventSeverityMagnitude(event)` (`events.ts` 1191/1220); damage helpers clamp severity | source-verified | pass |
| Lay-up records which machines are inside the shed | `lay_up_machine` stamps `layUpStructureId` (`machinery-logistics.ts` 1667); Night `applyMachineLayUp` stamps it too (2521) | source-verified | pass |
| Protection changes persisted exposure, not just a notice | `protectAssetsFromFlood` stamps `floodProtected`, `floodProtectedThroughDay`, `floodProtectedYearIndex` (`infrastructure-assets.ts` 1695–1705); exposure pass spares stamped assets (1799–1864) | source-verified | partial → BS-FLOOD-PROTECTION-HORIZON |
| Settings observable | `get_structure_status` and `observation.infrastructure` publish `stormDamagePct`, `floodProtected`, `floodProtectedThroughDay` | source-verified | pass |
| Unconfigured building does not silently earn protected status | Protection only set by `protect_flood_assets`, which requires flood window or priced sandbags | source-verified | pass |
| Protection horizon actually honored | `applyFloodAssetExposure` never reads `floodProtectedThroughDay`/`floodProtectedYearIndex` | source-verified | fail → BS-FLOOD-PROTECTION-HORIZON |

## Complete end-to-end trace

- **Public tool / action and schema.** Calibration is engine-owned: no public tool accepts `stormDamagePct` or a flood-exposure value. The relevant public actions are `protect_flood_assets` (`infrastructure.ts` 880–950), `lay_up_machine` (explicit schema, `machinery-logistics.ts` 1526–1538) and `get_structure_status`.
- **Registration and availability predicate.** Registered via `infrastructureToolEntries` and `machineryToolEntries`; no `available` gate on these entries, so `availableToolsForState` exposes them in `M/A/E`.
- **Handler.** `protect_flood_assets` requires an active/forecast flood or `payForSandbags: true` with `SANDBAGGING_COST_CENTS = 25_000`; it calls `protectAssetsFromFlood(paidState, assetIds)` with the default `throughDay = state.clock.day`. `lay_up_machine` derives `freeSqFt = shed.capacity - occupied*200` and refuses when insufficient.
- **Engine mutation.** Caps are pure arithmetic on engine constants; `accumulatedStormDamagePct` (1266–1277) caps cumulative damage at the current condition loss. Flood damage is `min(15, severity*15)` plus a bounded runoff bonus (10 max) that resolves to 0 for the barn/shed because `structureFieldId` is undefined for those ids.
- **Scheduler / Night caller.** Flood exposure resolves on Night ticks only when a flood event is active and an open flood incident exists (`events.ts` 1203–1223); storm damage runs when `STRUCTURE_DAMAGE_EVENT_IDS` events trigger (1144–1202).
- **Persisted state and invariants.** `floodProtected*` and `stormDamagePct` live on `state.structures` (`storage-logistics.ts` augmentation 53–65); invariants bound condition but do not independently re-derive capped damage from a caller label (no caller can set it).
- **Observation / alert.** `get_structure_status` publishes `floodProtectedThroughDay` and `floodProtectedYearIndex` (`observe-views.ts` 2832–2837); the `NO_FLOOD` rejection names `enablingArgs.payForSandbags`.
- **Ledger / NAV settlement.** Sandbagging (when opted in) posts one 25,000c `repairs`/`cash` entry; lay-up posts 8,500c; damage is a NAV write-down, not cash.
- **Evidence class.** **source-verified**.

## Notes

The 40% cap is a genuine engine ceiling: `severity` is clamped to [0,1] and `damagePct` to 40. The 15% figure is the *base* per-event flood budget for these structures (the +10 runoff bonus only applies to field-named structures). The gap is that the protection stamp's `throughDay` is written but never read by the exposure pass, so a stamped structure stays spared for any future flood until one actually consumes the stamp.
