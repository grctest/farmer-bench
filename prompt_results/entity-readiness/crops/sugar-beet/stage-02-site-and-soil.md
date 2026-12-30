# Stage 02 — Site and soil: best and worst ground

**Verdict: Functional (source-side)** — every ground quality that matters to sugar beet is persisted, read and priced.

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Soil class multiplier, pH quality, trafficability gate, compaction, stone load/ceilings, rotation interval and plow obligation are all published by field status and the crop guide | `engine/soil-grading.ts#soilClassYieldMultiplier`, `#STONE_CEILING_BY_CROP`, `engine/soil.ts#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason` | source-verified |
| Reachable | Plant booking checks trafficability (`FIELD_NOT_TRAFFICABLE`), soil temperature, stone load and rotation; a completed till clears `plowRequiredNext` before planting is allowed | `tools/registry-work-order-planting.ts:393,1526`, `engine/crop-operations.ts:2047-2060` | source-verified |
| Executed | Soil class multiplier (catalog realism grading table) seeds the stand `yieldPotentialPerAcre`; `phQualityFactor` folds into `dailyQualityProduct`; compaction/stone/depth/lime fold into `harvestQualityOverlay` grading factor | `engine/crop-completion.ts:835`, `engine/agronomy.ts:2052`, `engine/crop-quality.ts#soilGradingQualityFactor` | source-verified |
| Effective | `stoneQualityFactor` / `stoneBruiseDockagePct` with root 1.5× sensitivity is applied at harvest → stone dock on quantity and value; `stoneCeilingByCrop('sugar_beet') = 0` raises a skip-the-stone-pick alert | `engine/soil-grading.ts#stoneQualityFactor`, `engine/crop-completion-harvest.ts:995-1000`, `engine/observe-alerts.ts:1826-1850` | source-verified |
| Effective | `ROTATION_INTERVAL_YEARS.sugar_beet = 3`; `rotationPathogenPressure` (host-group aware) and `refinedRotationQualityFactor` (0.96 root repeat, consecutive-crop penalty, clamp 0.72–1.05) multiply the stand's daily quality; planting emits a `rotation_interval_short` warning | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:1778`, `#rotationPathogenPressure:1820`, `#refinedRotationQualityFactor:680`, `tools/registry-work-order-planting.ts:374-392` | source-verified |
| Effective | Post-sugar-beet `plowRequiredNext` is set at harvest (`crop-completion-harvest.ts:538`), blocks next-season planting with `PLOW_REQUIRED`, and also gives a 0.85 yield penalty to legacy direct-engine callers; `PLOW_OBLIGATION_HISTORY_MARKERS.sugar_beet = 'sugar_beet_plow_due'` carries it across the year boundary via `plowObligationResumeDecision` | `engine/field-history.ts:823-870`, `engine/scheduler/carry-over.ts:90,721`, `engine/crop-completion.ts:1022` | source-verified |
| Observable | `get_field_status` publishes `soilClass`, `soilClassMultiplier`, `ph`, `compactionProjection`, `stoneLoad`, `stoneBruiseRiskPct`, `stoneCeiling`, `trafficability` reason, `plowRequiredAlert` (enabling `start_work_order` till) and rotation state | `engine/observe-views.ts:5231-5360`, `tools/registry/observability.ts:631,901,1208` | source-verified |
| Effective | Worst-ground signals: compaction (`compactionYieldFactor`), shallow rooting depth, stale lime (3% penalty via `limeStalenessYieldFactor`), waterlogged/poor-drainage WFPS feed the quality channels and `field.trafficable` gate | `engine/soil-grading.ts#soilGradingQualityFactor`, `#limeStalenessYieldFactor`, `engine/soil.ts#isTrafficable` | source-verified |

## Trace notes

- "Enforced" rotation interval is priced, not a hard block: `rotationViolated` yields a warning and the quality factor, and planting is still allowed. This is the documented "free will priced" design; it is not a loop break.
- Stone sensitivity (`STONE_SENSITIVE_CROPS` includes `sugar_beet`) is live both pre-commit (alert + ceiling 0) and at settlement (quantity/value dock).
- Stone load does not *raise tare* in `sugarBeetQuality`; it is priced through `stoneQualityFactor` (dockage) and `lifterBreakage` only via the fallback path. This is a minor modelling simplification, not a blocker.

## Relevant findings

- None material for this stage beyond the global findings.
