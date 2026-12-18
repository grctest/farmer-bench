# Stage 5 — Compaction pricing

**Stage verdict: Fully functional** with one Low documentation drift finding
(CT-04). `compactionUplift` is a bounded *state increment* from implement weight,
tyre pressure, traffic lane and live WFPS; it is persisted by planting/till
completion and folded into harvest quality by `compactionYieldFactor` through
`soilGradingQualityFactor`. There is no separate "compaction price": cash comes
only from actual operation/fuel/wear settlement. **Evidence class:
source-verified**; runtime not re-probed.

## Public surface, registration, availability

Compaction pricing has **no dedicated tool**. The persona reaches it through
`plant_field`, `start_work_order operation=till`, `configure_machine`
(factory weight/tyre options), and reads it through `get_field_status` /
`get_soil_report` / `get_drainage_risk`. Tool registration and availability are
those of the Stage 2/4 verbs. **Evidence class: source-verified** (no new
registry entries to compare).

## Exact handler/helper chain

| Step | Exact source symbol | Arithmetic / effect |
|---|---|---|
| Uplift | `engine/soil-grading.ts#compactionUplift` L97–123 | `weightKg = clamp(implementWeightKg ?? 0, 0..20_000)`; `pressureKpa = tyrePressureKpa ?? 0`; `wetness = waterFilledPoreSpace ?? saturation`; `wet = wetness > 0.85`; weight term `min(1, weight/6000) × (wet ? 0.12 : 0.04)`; pressure term `clamp((kPa-80)/220,0..1) × (wet ? 0.08 : 0.02)`; wet base `0.02`; traffic lane halves the result; final clamp `0..0.25`. |
| Dynamic WFPS | `engine/soil.ts#waterFilledPoreSpace` L355–368 | `waterMm / (saturation × 1000)`, clamped 0–1; `dynamicWaterFilledPoreSpace` used by `compactionAfterPass`. |
| State increment | `engine/crop-operations.ts#compactionAfterPass` L448–466 | `wetBase = wfps > 0.85 ? compaction + 0.15 : compaction`; `uplift = compactionUplift({physics, saturation, waterFilledPoreSpace: wfps})`. |
| Plant persistence | `engine/crop-completion.ts#applyPlantCompletion` L1183–1225 | Resolves stamped weight → catalog floor → fallback (L1189–1201), computes `compacted = min(1, wetBase + uplift)` and writes `field.compaction`. |
| Till persistence | `engine/crop-operations.ts#applyFieldOperationCompletion` L1833–1956 | `relieved = wetBase × (compactionRetention/depthFactor) × policy.compactionFactor`; `compacted = min(1, relieved + uplift)`; also `deepCompaction`/`rootingDepthCm`. |
| Yield drag | `soil-grading.ts#compactionYieldFactor` L213–218 | `max(0.75, 1 - clamp(compaction,0..1) × 0.6)` — at most 25% loss. |
| Quality fold | `soil-grading.ts#soilGradingQualityFactor` L523–548 | class ceiling × `compactionYieldFactor` × stone × rooting-depth × lime; adds a *second* wet uplift when `compaction > 0 && waterFilledPoreSpace` is supplied (L526–533). |
| Settlement consumer | `engine/crop-completion-harvest.ts#applyHarvestCompletion` L918+ | Calls `soilGradingQualityFactor` with persisted `compaction`, `deepCompaction`, `rootingDepthCm`, `stoneLoad`, `lime` — **no** WFPS/saturation passed, so no second wet uplift at sale. |
| Observation consumer | `engine/observe-views.ts#harvestExplainView` L3175 | Same factor for the bounded `explain` block; advisory, no settlement. |
| NAV consumer | `engine/scoring.ts#environmentalQualityBreakdown` L605–625 | `compaction = 1 - field.compaction × 0.2`; signed `soilQualityCents` at 8,000¢/acre; forced-liquidation haircut `0` (L1073). |
| Deep carryover | `soil-grading.ts#deepCompactionCarryover` L150–207 | 0.9/year on absolute ordinals, clamped [0,1], disclosed via `get_soil_report`. |

## Cost vs state (the prompt's explicit distinction)

- **source-verified**: `compactionUplift` is a bounded **state increment**, not
  a price. The only cash consequences are the plant/till work-order fuel, wear
  and mud/forced multipliers posted by `scheduler/index.ts#runScheduler` and
  `machinery.ts#weatherWearMultiplier`/`#terrainFuelUplift` (Stage 4/2).
- **source-verified**: no caller-supplied weight/pressure/lane value reaches
  settlement unchecked — `machinePhysicsForOrder` (`crop-operations.ts` L384–440)
  prefers effect data, then the fitted implement's `configure`, then the power
  unit's; `applyPlantCompletion` (L1189–1201) prefers state/catalog over caller.
- **source-verified**: `soilGradingQualityFactor` is called at harvest with
  persisted state only (`crop-completion-harvest.ts` L918–944), so a replay
  cannot re-derive a fresh wet uplift at sale.

## Documentation drift (CT-04)

`soil-grading.ts` L125–131 declares `compactionUplift` "advisory and not read by
settlement", but the same helper has live callers in `compactionAfterPass`
(L460), `soilGradingQualityFactor` (L528) and `applyPlantCompletion` via that
helper. The comment is stale; see findings.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (N/A for a pure helper) — reached through field-work verbs and reads | Above |
| Reachable | Pass — stamped implement settings bind through `configure_machine`/work orders | `machinePhysicsForOrder` |
| Executed | Pass — plant/till completions persist compaction | L1202–1225, L1833–1956 |
| Effective | Pass — quality, yield and NAV change with compaction; harvest uses persisted values | `compactionYieldFactor`, `scoring.ts` |
| Observable/recoverable | Pass — `get_soil_report`/field status disclose compaction and enabling tool | `DEEP_COMPACTION_ENABLING_TOOL` L134 |
| Settled/durable | Pass — once-keyed completion; carryover on absolute ordinals | `deepCompactionCarryover` |
| Repeatable/economical | Pass technically; book-only NAV adjustment, no sale outlet (forced haircut 0) | `scoring.ts` L1073 |

## Material claims

- **source-verified**: arithmetic bounds (0.25 uplift cap, 0.75 yield floor,
  0.9 annual deep carry), single-writer persistence, harvest consumption of
  persisted state, no compaction cash mint.
- **not re-probed**: no wet-vs-dry NAV delta was measured at runtime.
- **historical**: prior wet-traffic compaction audit's F6 (doc/call-graph drift)
  was a lead; CT-04 is re-derived from current source.
