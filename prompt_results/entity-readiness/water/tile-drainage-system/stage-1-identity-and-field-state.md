# Stage 1 — Identity and field state — tile drainage system

**Verdict: Partially functional.** A tile system is genuine per-field `FieldDrainage` state (`field.drainage`), distinct from the water catalog and from the tiling contractor. Defaults and validation are exact; the status read publishes condition and effective coefficient but not the installed design grid. Evidence class: **source-verified** (no runtime probe).

## Complete trace

- **Public tool/action + exact schema:** `get_drainage_status` — `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, order 60.01, domain `operations`, action `get_drainage_status`, phase `'*'`. Optional `fieldId`; result rows carry `fieldId`, `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `infrastructureServiceFactor`, `outletControl`, `outletBlocked`, `outletSetDay`, `retentionPct`, `waterwayConditionPct`, `blowoutProbability`, `enablingTool`.
- **Registration & availability predicate:** exactly one entry; no `available`/`prerequisite` gate; not a placeholder/alias shadow. `TOOL_BY_NAME` throws on duplicate names at construction (`registry.ts#TOOL_BY_NAME`); `providerVisibleTools()` admits all non-placeholder, agent-safe entries.
- **Handler:** `infrastructure.ts:962-1038` reads `state.fields[].drainage`; resolves rain/wind through `weatherForRunDay` inside `try/catch` (weather failure degrades to 0, no crash).
- **Engine mutation:** none — read-only projection.
- **Scheduler/Night caller:** n/a (phase `'*'`).
- **Persisted state & invariants:** `field.drainage: FieldDrainage` (`tile-drainage.ts#FieldDrainage`) holds `tile: TileSystem`, `tileCondition`, `tileBlowout`, `outletBlocked`, `outletControl`, `assetServiceFactor`, `waterwayCondition`, `pondDepthMm`, `trafficabilityGain`, `lastTileInspectionDay/Year`. `invariants-extra.ts:2262-2300` calls `#validateTileSystem` and bounds condition/factor fields.
- **Observation/alert:** storm blowout odds per field; `enablingTool` is `install_tile` / `repair_tile` / `manage_water` (the last is wrong — see TD-06).
- **Ledger/NAV settlement:** none at this stage.
- **Exact source symbols:** `tile-drainage.ts#DEFAULT_TILE_SYSTEM` (spacingM 15, depthM 1.1, drainageCoefficientMmPerDay 12, installCostCentsPerAcre 95000), `#validateTileSystem`, `#TILE_DESIGN_BOUNDS`, `infrastructure.ts#get_drainage_status`, `registry.ts#TOOL_BY_NAME#providerVisibleTools`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | Single entry `infrastructure.ts#get_drainage_status`; duplicate-name guard in `registry.ts#TOOL_BY_NAME` | source-verified |
| Reachable | Pass | Phase `'*'`, no domain/cash/cert gate; provider-visible | source-verified |
| Executed | Pass | Handler projects persisted `field.drainage` directly | source-verified |
| Effective | **Partial** | Condition and `effectiveDrainageMmPerDay` are live (`effectiveDrainageCoefficientMmPerDay`); design grid (spacing/depth/design coefficient) is not published by the status row, only echoed by `install_tile` result data (TD-05) | source-verified |
| Observable and recoverable | **Partial** | Blowout/condition/odds disclosed, but `enablingTool: 'manage_water'` resolves to the livestock water tool, not `manage_water_ops` (TD-06) | source-verified |
| Settled and durable | Pass (n/a) | Read-only; no posting | source-verified |
| Repeatable and economical | Pass | Deterministic projection over persisted state | source-verified |

## Findings at this stage

- TD-05 (Low) — installed design grid not exposed on `get_drainage_status`; design arguments inert at install.
- TD-06 (Medium) — wrong enabling-tool hint on the drainage status row.

## Resolved since prior audit

- None specific to identity; the three resolved items are indexed in `README.md`.
