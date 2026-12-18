# Stage 1 — Orientation

**Stage verdict:** Partially functional. Waterlogging, tile condition/blowout, outlets, blowout odds, asset condition and inspection dues are all visible through the public read surface, but the enabling hints on `get_drainage_status` point a no-livestock drainer at the wrong tool, and the pre-install read is empty rather than actionable (TD-07, TD-13).

Seed `1` / standard ruleset / default opening (no drainage seam) / 365-day horizon. **No runtime probe**; every claim below is **source-verified** unless labeled otherwise.

## Public tools and exact contract

| Tool / action | Registration | Availability predicate | Schema source |
| --- | --- | --- | --- |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts#getFieldStatus`, order 1.5, domain `observe`, phase `'*'`, `readOnly` implied by read domain | phase `'*'` via `isToolAvailableInPhase`; no state predicate | generated fallback (`input-schema-fallbacks.ts#fallbackArgKeysFor`) + paging keys; `field_ids`, `fieldId/field_id`, `include_zones`, `cursor`, `limit` |
| `get_drainage_status` | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, order 60.01, domain `operations`, action `get_drainage_status`, phase `'*'` | phase `'*'`; no state predicate | generated fallback; reads `fieldId` via `stringArg` (snake-only alias absent) |
| `manage_water_ops action=status` | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, order 105.1, domain `water`, **action metadata `manage_water`**, phase `M/A/E` | phase M/A/E; no state predicate | hand-written `waterOpsInputSchema` (`schema-extras.ts#schemaWithExtraArgs`), `action`/`verb` enum includes `status`, `outlet`, `block`, `unblock`, `frost`, `trough`, `heater`, `pivot`, `winterise` |
| `get_infrastructure_status` | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, order 59.94, domain `operations`, action `get_infrastructure`, phase `'*'` | phase `'*'`; no state predicate | generated fallback |
| `get_drainage_risk` / `get_erosion_status` | `observability.ts#getDrainageRisk` order 1.91 and `#getErosionStatus` order 1.92, domain `observe`, phase `'*'`, `readOnly: true` | phase `'*'` | generated fallback; `fieldId`/`field_id` |

## Complete trace (each gate)

- **Exposed:** `TOOL_REGISTRY` spreads `observabilityToolEntries` (`registry.ts:136`), `infrastructureToolEntries` (`registry.ts:180`) and `waterOpsToolEntries` (`registry.ts:205`). `TOOL_BY_NAME` construction throws on a duplicate (`tools.md` §Tool registry, **committed-artifact**); no shadow registration found for these names. `providerVisibleTools()` = registry + aliases filtered by `isAgentAdmitted` (`registry.ts:968–970`), and `exportToolSchemas()` uses the same set (`registry.ts:1171–1216`) — **source-verified**.
- **Reachable:** `availableToolsForState` (`registry.ts:1054–1069`) applies phase plus `available`/`prerequisite`/domain gates. None of the five reads has a hidden prerequisite; on the opening farm the reads return empty/neutral rows rather than failing.
- **Executed:** `invokeToolCore` normalizes (`registry-types.ts#normalizeToolArgKeys`, applied at `dispatcher.ts:1361`), then `validateToolArgs` (`dispatcher.ts:1362`), then the handler; all five are read-only, returning `{state, code:'OK', data}` with no mutation — **source-verified**.
- **Effective (what is disclosed):**
  - `get_field_status` publishes `drainage: {...field.drainage}` (`observability.ts:634`), `trafficable`, `soilWaterMm`, `soilTempC`, `waterFilledPoreSpace`, `trafficabilityReason` (`observability.ts:588–590, 637–639`) and the advisory `drainageAssessmentCents` (`observability.ts:620–632`).
  - `get_drainage_status` publishes per-field `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `infrastructureServiceFactor`, `outletControl`, `outletBlocked`, `outletSetDay`, `retentionPct`, `waterwayConditionPct`, `blowoutProbability` (`infrastructure.ts:985–1028`). Blowout odds use `stormTileBlowoutProbability` with `slopePctForField(field)` and regime-aware `weatherForRunDay` (`infrastructure.ts:966–977, 1011–1028`).
  - `manage_water_ops action=status` publishes frost arms/capacity, trough checks, pivots, `outlets[]` (`outletControl`, `setDay`) and `alerts` (`water-operations.ts:358–405`).
  - `get_infrastructure_status` maps every asset with `conditionPct`, `dueDay`, `failed`, `repairCostCents`, `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable`, `enablingTool` (`repair_infrastructure_asset` when failed, `inspect_infrastructure_asset` when overdue) and a `blockingCode`/`failedAssetIds` when `infrastructureFieldGate` blocks the field (`infrastructure.ts:424–462`).
  - `get_drainage_risk` adds WFPS, pond depth, sediment loss, slope, blowout odds and `trafficabilityReason` (`observability.ts:2482–2513`); `get_erosion_status` publishes seasonal erosion and waterway condition (`observability.ts:2542–2559`).
- **Observable and recoverable:** blowout alert is state-derived and re-emitted with `enablingTool: repair_tile` while `tileBlowout` is true (`src/farmbench/engine/observe-alerts.ts:1241–1249`); the drainage-retention readout names `manage_water_ops` (`observe-views.ts#drainageRetentionReadout`, lines 761–775). **Defect TD-07:** `get_drainage_status` instead emits `enablingTool: 'manage_water'` for a healthy tiled field (`infrastructure.ts:1029–1033`), which is the livestock water tool (`tools/livestock/livestock.ts:184–197`, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`) — unavailable and irrelevant to this persona. **Defect TD-13:** the read filters to `field.drainage !== undefined` (`infrastructure.ts:985–987`), so the `install_tile` branch is unreachable on the opening farm and an unknown `fieldId` returns `OK` with `fields: []`.
- **Settled and durable:** all five reads are pure; no ledger/NAV postings. Their data is projected from persisted field/asset state; invariants `assertDrainageState` (`state/invariants-extra.ts:2250–2308`) and `assertInfrastructureState` (`state/invariants.ts:233`) guard the persisted shapes at night close and snapshot reads.
- **Repeatable:** reads are idempotent across rounds (no mutation). No economic claim is made at this stage.

## Evidence matrix

| Gate | Status | Source symbol(s) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `registry.ts#TOOL_REGISTRY/#providerVisibleTools/#exportToolSchemas`, `infrastructure.ts#infrastructureToolEntries`, `water-operations.ts#waterOpsToolEntries`, `observability.ts#getFieldStatus/#getDrainageRisk` | source-verified |
| Reachable | Pass | `registry.ts#availableToolsForState`, `registry-types.ts#isToolAvailableInPhase` | source-verified |
| Executed | Pass | `dispatcher.ts#invokeToolCore:1361–1362`, `tool-validation.ts#validateToolArgs` | source-verified |
| Effective | Partial — TD-07, TD-13 | `infrastructure.ts:985–1033`, `livestock.ts:184–197`, `observability.ts:634/2482–2513` | source-verified |
| Observable/recoverable | Partial — TD-07 | `observe-alerts.ts:1241–1249`, `observe-views.ts#drainageRetentionReadout` | source-verified |
| Settled/durable | Pass | `state/invariants-extra.ts#assertDrainageState`, `state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatable/economical | Pass (read-only) | handler bodies return unchanged `state` | source-verified |

**Runtime behavior not re-probed** (no fixed-seed dispatcher run authorized).
