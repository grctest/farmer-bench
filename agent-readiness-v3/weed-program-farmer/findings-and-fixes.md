# Findings and fixes — weed-program farmer (v3)

Severity-ranked re-analysis of the weed-program loop. Every status was re-derived from **current** source and fresh fixed-seed (`1`) dispatcher probes this session; no v1/v2 line numbers were trusted (none exist for this scenario). Probes: `/tmp/opencode/probe-weed-discover.ts`, `probe-weed-info.ts`, `probe-weed-stages1.ts`–`stages4.ts`, `probe-weed-profit.ts`, run with `/workspace/.tools/bun` from `/workspace/farmer-bench`. Fix locations use current symbols/lines.

## Severity summary and status

| ID | Severity | Status | Finding |
|---|---|---|---|
| WF-01 | High | NEW | Same-mode rotation cosmetic in `standard`; resistance helpers dead and gate unreachable |
| WF-02 | High | NEW | Seedbank saturates in ~3–4 crop-days, collapsing the mechanical-control window |
| WF-03 | High | STILL OPEN | Rotation beats treadmill ~388k¢ but every seed-1 season is deeply unprofitable |
| WF-04 | Medium | NEW | Seedbank/carryover/resistance absent from field status and observation; free scout ignores `focus` |
| WF-05 | Medium | NEW | Mechanical weed `WEED_TOOL_ECONOMICS` never charged |
| WF-06 | Medium | NEW | `standard` label violations recorded, never blocking |
| WF-07 | Medium | NEW | Multi-season and rotation-diversity weed helpers have no production callers |
| WF-08 | Medium | NEW | `sprayedRecently`/`weededRecently` have no time window |
| WF-09 | Medium | NEW | Documented `bufferM` spray-ticket arg rejected by closed schema |
| WF-10 | Low | NEW | Crop plan / field budget priced only from caller assumptions |
| WF-11 | High | FIXED | Seedbank and carryover advance nightly and settle real crop-quality debits |
| WF-12 | High | FIXED | Tillage policy changes residue/erosion and no-till refuses a till pass |
| WF-13 | Medium | FIXED | Economic-threshold spray gate is live and agent-actionable |
| WF-14 | Low | FIXED | Fallback schemas expose real weed/tillage/scout arguments (401 tools) |

---

## High

### WF-01 — Same-mode rotation is cosmetic in `standard` (NEW)

**Evidence:** `fieldPestQuality` receives `Math.min(0.5, (field.sprayApplications ?? 0) * 0.05)` — a raw pass count, no product/mode (`src/farmbench/engine/agronomy.ts:817`, `#fieldPestQuality:247` at `:284-287`). `sprayThresholdBlock` tests `resistance = min(1, sprayApplications*0.05) >= SPRAY_RESISTANCE_GATE (0.9)` (`src/farmbench/tools/registry/field-work.ts:90,121-132`), needing **18** pass-credits. `resistanceFactorAfterSpray`/`RESISTANCE_SAME_MODE_TRIP` (`src/farmbench/engine/application-constraints.ts:1296,1307`) run only in the realism zone path, and there `sameModeStreak: (zone.sprayApplications ?? 0) >= 2 ? 2 : 0` is a total-count proxy, not mode identity (`src/farmbench/engine/spatial-nutrients-spray-health.ts:725-749`). `resistancePenaltyPct`/`RESISTANCE_ROTATION_USES` (`application-constraints.ts:20,319`), `scoutingVisibleResistance` (`:1331`) and `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:552`) have no production callers (grep across `src/`). Probe: 6 same-mode sprays → `sprayApplications 12` (resistance 0.60), 2 rotated sprays → 4 (0.20); no mode distinction; treadmill yield 922 bu > no-spray 891 bu.

**Fix:** add `resistanceByMoa?: Record<string, number>` to `FieldState` (`src/farmbench/engine/state/field-state.ts:59-75`); update it at spray completion in `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts:600-712`) using `productMode(productId)` and `resistanceFactorAfterSpray` with a real per-mode streak; feed the current mode factor into `fieldPestQuality` (`agronomy.ts:817`) and `sprayThresholdBlock` (`field-work.ts:121`), and rebase the gate to a 2–3-use streak. Correct the realism proxy at `spatial-nutrients-spray-health.ts:732`. Wire `projectResistanceTrajectory` at year rollover and `scoutingVisibleResistance` into the paid weed-scouting read.

### WF-02 — Seedbank saturates in ~3–4 crop-days (NEW)

**Evidence:** `advanceWeedSeedbank` is called in the per-phase field loop with `+0.06` when a crop is growing without control (`src/farmbench/engine/agronomy.ts:690-703`), i.e. ~+0.24/day across four phases. Probe: seedbank 0.000 at planting (day 41) → 0.810 at day 44 → 1.000 at day 58. `weedToolDecision` refuses `large` stage (`src/farmbench/engine/application-constraints.ts#weedToolDecision:714`, `:734-742`), and `activate_work_order` returns `WEED_TOO_LARGE_FOR_MECHANICAL` (`src/farmbench/tools/registry-work-order-activation.ts:505-518`, probe-confirmed). The `small` window lasts ~1 day; a day-41 weeder attempt returned `OPERATOR_BUSY` because the plant order was still active. Sprays at large stage leave escapes (`crop-operations.ts:701-710`), so treadmill ended at seedbank 1.000.

**Fix:** run seedbank growth Night-only or scale to +0.015/phase; stage-gate escapes until emergence; widen the mechanically-controllable band (allow `<=0.5` with reduced efficacy); add a seed-1 regression that a weeder order completes before saturation.

### WF-03 — Absolute profitability remains broken (STILL OPEN)

**Evidence:** seed-1 probe table in `stage-7-profit.md`: no control −6,297,538¢ / 891 bu; rotation+mechanical −6,840,379¢ / 987 bu; treadmill −7,228,580¢ / 922 bu. `rotationVsTreadmill = +388,201¢`, `rotationVsNone = −542,841¢`. `README.md:3-7`, `lat.md/validity-evidence.md#Baselines` and `lat.md/agent-readiness.md#Final remediation pass` attribute this to uncalibrated fixed costs/yields and no profitability floor.

**Fix:** external economics calibration plus a profitability floor; do not invent constants. Re-run the three-way probe after calibration, after WF-01 and WF-05 land.

### WF-11 — Seedbank and carryover are wired and settle (FIXED)

**Evidence:** `managedField` detection and both helper calls are at `src/farmbench/engine/agronomy.ts:457-458,690-709`, results written at `:752-753`; helpers at `src/farmbench/engine/soil.ts#advanceWeedSeedbank:884` and `#decayHerbicideCarryover:953`; yield debits at `src/farmbench/engine/yield.ts#soilMemoryYieldFactor:209` (weed 0.15, carryover 0.10) and planting injury at `src/farmbench/engine/crop-completion.ts:438`. Probe: carryover 0 → 0.191 → 0.022 → 0 across ~40 days. **Residual:** cadence and magnitude are WF-02.

### WF-12 — Tillage policy is wired and no-till blocks till (FIXED)

**Evidence:** `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES:23`, `#tillagePolicyFor:68`, `#tillagePolicySettlement:92`; settlement in `src/farmbench/engine/crop-operations.ts:991-1055`; erosion multiplier at `src/farmbench/engine/agronomy.ts:717-724`. Probe: `set_tillage_system no_till` → `start_work_order till` refused `TILLAGE_SYSTEM_CONFLICT`; reduced + pass moved erosion 792.5 → 511.6 kg/ha.

### WF-13 — Economic-threshold spray gate is live (FIXED)

**Evidence:** `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work.ts:93-133`) enforces a 45-day freshness window and returns `BELOW_ACTION_THRESHOLD` with `enablingTool:'scout_field'`; the sibling v3 IPM audit probe-confirmed the gate at grain_fill. **Residual for this persona:** it is fed by the free scout and uses truth-based pressure, and its resistance branch is the unreachable path in WF-01.

---

## Medium

### WF-04 — Orientation hides the weed state (NEW)

**Evidence:** `get_field_status` row (`src/farmbench/tools/registry/observability.ts:158-192`) and `buildObservation` field view (`src/farmbench/engine/observe.ts:648-682`) omit `weedSeedbank`, `herbicideCarryover`, `sprayApplications`, `rei` and resistance; probe day 1 confirmed. Free `scout_field` (`src/farmbench/tools/registry/field-work.ts:439-500`) ignores `focus` and returns only `weeds/insects/disease` (probe passed `focus:'weed'`, got pest shape). Only paid `scout_field_visit focus:'weed'` returns a noisy seedbank (`src/farmbench/engine/scouting.ts#scoutingTruth:52`, paid probe: 1.056 ± 0.077). No weed alert in `buildObservation`.

**Fix:** add weed fields to the status/observation views (gated on seam presence), honour `focus` in `scout_field`, emit a seedbank/carryover alert naming the enabling tool, and add `check_crop_rotation`.

### WF-05 — Mechanical weed economics advisory-only (NEW)

**Evidence:** `WEED_TOOL_ECONOMICS` (`src/farmbench/engine/application-constraints.ts:1216-1226`), `weedToolEconomics` (`:1229`) and `weedLadderCostOrdering` (`:1234`) have no callers (grep across `src/`). Weeding completion (`src/farmbench/engine/crop-operations.ts:939-977`) charges only ordinary machine fuel/wear; the 800¢/ac weeder, 1,400¢/ac hoe and labour hours never post. The tool is inferred from `configuredAttachmentId` (`:943-947`).

**Fix:** charge `weedToolEconomics(tool)` at completion, carry the tool on `order.effectData`, and publish the ladder in `get_profit_levers`/`get_field_budget`.

### WF-06 — `standard` label violations are recorded, never blocking (NEW)

**Evidence:** `applySprayLabelChecks` genuinely calls `checkApplicationLabel` (`src/farmbench/tools/work-order-label-checks.ts:85,166`), but `src/farmbench/tools/registry-work-orders.ts:1080-1099` records violations and then creates the order. Blocking exists only for `realism_v1` zoned sprays (`checkZoneSprayBlocks`, `:1035-1078`). `BLOCKING_LABEL_REASONS`/`isBlockingLabelReason` exist (`work-order-label-checks.ts:226-231`) but are not applied in the standard create path.

**Fix:** refuse `standard` sprays whose reasons intersect `BLOCKING_LABEL_REASONS`, returning `LABEL_VIOLATION` with the reason and remedy; keep non-blocking reasons warning-only.

### WF-07 — Multi-season and rotation-diversity weed helpers are dead (NEW)

**Evidence:** caller-free across `src/`: `projectWeedSeedbank` (`src/farmbench/engine/soil.ts:902`), `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:552`), `rotationDiversityIndex` (`src/farmbench/engine/field-history.ts:120`), `legumeNCreditForCrop` (`src/farmbench/engine/crop-zones.ts:924`), `scoutingVisibleResistance` (`application-constraints.ts:1331`). The only rotation→weed effect in settlement is `rotationWeedPressure` at weight 0.04 in `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts:275,304-305,533`, fed at `agronomy.ts:1002-1010`). `check_rotation` is grazing-only (`src/farmbench/tools/registry/housing.ts:589-596`).

**Fix:** wire the projections at year rollover, fold `rotationDiversityIndex` into `managementQuality`, call `legumeNCreditForCrop` at rotation settlement, expose a crop-rotation read tool, or correct the `lat.md` claims to "advisory helper".

### WF-08 — "Recently sprayed/weeded" has no time window (NEW)

**Evidence:** `sprayedRecently`/`weededRecently` return true for any completed order of that operation on the field with no age check (`src/farmbench/engine/agronomy.ts:145-176`), despite the "within the last 21 days" comment at `:144`. `fieldPestQuality` then holds the near-1.0 reset branch for the rest of the run (`:277-294`), so retreatment timing is meaningless for a weed program.

**Fix:** add a 21-day year-aware age check over completed work-order dates, matching `driftRecently` (`:178-200`).

### WF-09 — Documented `bufferM` argument is rejected (NEW)

**Evidence:** the `spray_field` description advertises `bufferM (>=0)` and a spray ticket (`src/farmbench/tools/registry/field-work.ts:178`), but `bufferM` is absent from the accepted keys; probe `spray_field {..., bufferM: 50}` → `VALIDATION_ERROR ... must NOT have additional properties`. The accepted key is `distanceToSensitiveM`/`distance_to_sensitive_m` (`registry-work-orders.ts:1043-1065`), which the description does not name. REI itself is a real activation gate (`registry-work-order-activation.ts:373-412`).

**Fix:** add `bufferM` (and other advertised ticket keys) to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts`, or correct the tool description; require an explicit REI-override acknowledgement on auto-activated sprays.

---

## Low

### WF-10 — Crop plan / field budget use caller assumptions only (NEW)

**Evidence:** `record_crop_plan`/`get_field_budget` (`src/farmbench/tools/registry/field-work.ts:1240,1280`) record caller-supplied `seedCostCentsPerAcre`, `chemicalCostCentsPerAcre`, etc. per `lat.md/crops.md#Tillage strategy and field plans`; they do not price `WEED_TOOL_ECONOMICS` or tillage fuel/erosion multipliers, so the weed program cannot budget steel vs chemistry.

**Fix:** populate the budget response with published tool economics and tillage multipliers.

### WF-14 — Fallback schemas expose real arguments (FIXED)

**Evidence:** `listTools()` reports 401 tools; all persona tools dispatched with real arguments in the probes. `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS`/`fallbackArgKeysFor`/`toolArgSchema` at `src/farmbench/tools/input-schema-fallbacks.ts:11,24,148,161`. **Residual:** WF-09's `bufferM` is a documented-but-absent key.

---

## Cross-cutting fixes already landed (verified, not re-litigated)

- Seedbank/carryover per-phase advance and yield/planting settlement (WF-11).
- Tillage policy residue/erosion/compaction and no-till till refusal (WF-12).
- Economic-threshold spray gate and REI activation gate (WF-13, WF-09 residual).
- Mechanical weed gate (`WEED_TOO_LARGE_FOR_MECHANICAL`, `HOE_NON_ROW_CROP`) posts explicit codes.
- Generated argument schemas expose handler keys across 401 tools (WF-14).

## Items requiring external data or a product decision

- Profitability floor and fixed-cost/yield calibration (WF-03).
- Perennial years-to-bearing vs 365-day horizon and fish price/catalog data (out of this persona's scope; noted in `lat.md/agent-readiness.md#Final remediation pass`).

## Validation note

No source, `lat.md/`, or other folder was modified by this audit; all deliverables are confined to `agent-readiness-v3/weed-program-farmer/`. No knowledge-graph content was added or changed, so there is no graph change to validate. All cited line numbers and symbols were verified against current source during this session.
