# Findings and fixes — IPM threshold-scout farmer (v3)

Severity-ranked re-analysis of the threshold-driven pest-control loop. Every status was re-derived from **current** source and fresh fixed-seed (`1`) dispatcher probes this session; no prior IPM audit line numbers were trusted. Probes: `/tmp/opencode/probe-ipm-discover.ts`, `probe-ipm-stages.ts`, `probe-ipm-threshold.ts`, `probe-ipm-gate.ts`, `probe-ipm-weed.ts`, `probe-ipm-profit.ts`, run with `/workspace/.tools/bun` from `/workspace/farmer-bench`. Fix locations use current symbols/lines.

## Severity summary and status

| ID | Severity | Status | Finding |
|---|---|---|---|
| IPM-1 | High | NEW | Mode rotation cosmetic in `standard`; per-mode resistance is realism-only and the `RESISTANCE_LIMIT` gate is unreachable |
| IPM-2 | High | NEW | Paid `scout_field_visit` writes no `treatment`, so it never feeds the threshold gate; the free scout does |
| IPM-15 | High | NEW | Nightly seedbank growth saturates in ~15 days, making the weeder/hoe ladder effectively unusable |
| IPM-7 | High | FIXED | Economic-threshold gate is live, stateful and agent-actionable |
| IPM-10 | High | STILL OPEN | Threshold discipline beats calendar spraying but every seed-1 season is unprofitable |
| IPM-3 | Medium | NEW | `advice` contradicts the gate at grain_fill |
| IPM-4 | Medium | NEW | Threshold decision uses engine truth, not the noisy observation |
| IPM-5 | Medium | NEW | Degree-day/disease/loss-band/trajectory helpers have no production callers |
| IPM-6 | Medium | NEW | `standard` label violations are recorded, never blocking |
| IPM-8 | Medium | NEW | Mechanical weed tool economics are advisory-only |
| IPM-9 | Medium | NEW | No IPM alert or opportunity in `buildObservation`; slice never rotates |
| IPM-11 | Medium | NEW | `sprayedRecently`/`weededRecently` have no time window |
| IPM-12 | Medium | NEW | Guild-blind beneficial factor in settlement; pest-specific helper is response-only |
| IPM-14 | Medium | NEW | Only one pest profile per scout; disease/insect thresholds hidden when weeds dominate |
| IPM-13 | Low | FIXED | Fallback schemas expose IPM arguments; all stage tools exposed |

---

## High

### IPM-1 — Mode rotation is cosmetic under `standard` (NEW)

**Evidence:** `fieldPestQuality` receives `Math.min(0.5, sprayApplications * 0.05)` (`src/farmbench/engine/agronomy.ts:817`, `#fieldPestQuality:284-287`), and `sprayThresholdBlock` tests `Math.min(1, sprayApplications * 0.05) >= SPRAY_RESISTANCE_GATE (0.9)` (`src/farmbench/tools/registry/field-work.ts:90,121-132`) — both raw spray counts, no product/mode. `resistanceFactorAfterSpray`/`RESISTANCE_SAME_MODE_TRIP` (`src/farmbench/engine/application-constraints.ts:1296,1307`) run only in the realism zone path (`src/farmbench/engine/spatial-nutrients-spray-health.ts:730`), and even there `sameModeStreak` is `(zone.sprayApplications ?? 0) >= 2 ? 2 : 0` (`:732`), not mode identity. `projectResistanceTrajectory` is caller-free (grep over `src/`). Probe: 8 calendar sprays → `sprayApplications 16`; 1 threshold spray → 2; no mode distinction in either.

**Fix:** add `resistanceByMoa` to `FieldState`, update it at spray completion using `resistanceFactorAfterSpray` and the product's mode (`src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE`), feed the current mode factor into `fieldPestQuality` and `sprayThresholdBlock`, and rebase `SPRAY_RESISTANCE_GATE` to a 2–3-use per-mode streak. Correct the realism proxy to use `productId` history.

### IPM-2 — Paid scouting does not feed the threshold gate (NEW)

**Evidence:** `scout_field_visit` charges 2,500¢ / 0.75 owner-hours on 40 ac and writes `info.scoutingHistory` plus `field.scoutingHistory` through `toScoutingObservationState`, whose shape is `{id, yearIndex, day, pressure, uncertainty, source}` with no `treatment` (`src/farmbench/tools/registry/info-records.ts#toScoutingObservationState:69-79`, called at `src/farmbench/tools/registry/info-economy.ts:599-614`). `sprayThresholdBlock` reads `field.scoutingHistory[].treatment`, which only the **free** `scout_field` writes (`src/farmbench/tools/registry/field-work.ts:100-119,590-624`). Probe: paid visit → spray `INSUFFICIENT_INVENTORY` (no threshold block); free below-threshold scout → `BELOW_ACTION_THRESHOLD` with `enablingTool:'scout_field'`.

**Fix:** compute `treatment` in `toScoutingObservationState` from the visit's noisy `pressure` using `pestTreatmentDecision` and the field's crop value/stage, or make `sprayThresholdBlock` derive its decision from `info.scoutingHistory` pressure. Expose the gating record's source in `get_scouting_history`.

### IPM-15 — Mechanical-weed ladder effectively unreachable (NEW)

**Evidence:** `advanceWeedSeedbank` adds `+0.06/day` whenever a crop is growing without weed control (`src/farmbench/engine/agronomy.ts:690-703`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank:884-895`). From the opening 0.15 the seedbank reaches `large` (≥0.5, `WEED_STAGE_MEDIUM_MAX`) in ~6 days and 1.0 in ~15. Probe: after planting + 12 days `weedSeedbank = 1`, and `activate_work_order` on a weeder order returned `WEED_TOO_LARGE_FOR_MECHANICAL` (`src/farmbench/tools/registry-work-order-activation.ts:484-515`). The weeder's `small` window (<0.25) lasts about two days.

**Fix:** slow escape growth or stage-gate it until emergence, or widen the mechanically-controllable band (treat ≤0.5 as controllable); add a seed-1 regression that a weeder order completes before saturation.

### IPM-7 — Threshold gate is live (FIXED)

**Evidence:** `spray_field` calls `sprayThresholdBlock` before booking (`src/farmbench/tools/registry/field-work.ts:179-186`); the gate uses a 45-day freshness window (`SPRAY_SCOUT_FRESHNESS_DAYS`, `:87`) and returns `BELOW_ACTION_THRESHOLD`/`RESISTANCE_LIMIT` with `enablingTool` and a reason (`:93-133`). Probe at grain_fill after a below-threshold scout: `BELOW_ACTION_THRESHOLD`, `scoutedDay:149`. This closes the earlier "thresholds are advisory-only" gap for the default ruleset; the sibling `precision-agronomy-farmer` audit still records that gap, but current code and this probe show the gate present. **Residual:** it is fed by the free scout (IPM-2) and uses truth-based decisions (IPM-4).

### IPM-10 — Restraint pays directionally, absolute profit still broken (STILL OPEN)

**Evidence:** seed-1 probe table in `stage-7-profit.md`: no spray −5,450,338¢ / 891 bu; calendar −7,078,845¢ / 915 bu; threshold −5,590,468¢ / 933 bu. `thresholdVsCalendar = +1,488,377¢`. All modes lose millions; `README.md:3-7` and `lat.md/validity-evidence.md#Baselines` attribute this to uncalibrated fixed costs/yields and no profitability floor.

**Fix:** external economics calibration plus a profitability floor; do not invent constants. Re-run the three-way probe after calibration.

---

## Medium

### IPM-3 — Advice contradicts the gate (NEW)

**Evidence:** at grain_fill, `pestTreatmentDecision` returns `economicThreshold:1, treat:false` because `stageSusceptible=false` (`src/farmbench/engine/pests.ts:365,371-383`), while `scout_field` builds `advice` from `expectedLoss >= 15` off observed quality (`src/farmbench/tools/registry/field-work.ts:652-660`). Probe day 149: `treat=false` but `advice='above threshold: spray or mechanical weeding pays'`; a spray then returns `BELOW_ACTION_THRESHOLD`.

**Fix:** derive `advice` from `treatment.treat` and mirror the gate reason; say "crop stage not susceptible — hold" and name `scout_field`.

### IPM-4 — Decision from engine truth, not the noisy read (NEW)

**Evidence:** `pestEpidemiologyAdvice` sets `pressure = 1 - input.quality` where `quality` comes from `fieldPestQuality` (`src/farmbench/tools/registry/field-work.ts:1423`, `:493-504`), while `weeds/insects/disease` are `noiseFor(...)` shaped (`:552-579`). Sensor/subscription fidelity changes only the printed values, never `treat`/`economicThreshold`.

**Fix:** compute from `observedQuality` plus `errorBand`, or label the decision as a model estimate and add a fidelity regression near a threshold.

### IPM-5 — Richer pest models are caller-free (NEW)

**Evidence:** `pestDegreeDayPressure`, `economicThresholdPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory` have no production callers; `diseaseInfectionPressure` only inside `pestDegreeDayPressure` (`src/farmbench/engine/pests.ts:259-587`, grep over `src/`). Scout advice computes degree days/leaf wetness directly via `pestDegreeDaysForDay`/`leafWetnessHours` (`src/farmbench/tools/registry/field-work.ts:1412-1432`).

**Fix:** drive season pressure with `pestDailyGrowth`/`pestDegreeDayPressure`, use `diseaseInfectionPressure` for disease profiles, use `economicThresholdPressure`/`pestLossBand` for the published threshold band, and wire `projectResistanceTrajectory` at year rollover — or correct `lat.md/precision-agronomy.md#Pest pressure` to say these are advisory helpers.

### IPM-6 — Label checks recorded, never blocking in `standard` (NEW)

**Evidence:** `applySprayLabelChecks` genuinely calls `checkApplicationLabel` + `applicationViolationReasons` with state-derived conditions (`src/farmbench/tools/work-order-label-checks.ts:105-167`), but `src/farmbench/tools/registry-work-orders.ts:1080-1100` records violations and then creates the order. Blocking exists only for `realism_v1` zoned sprays (`checkZoneSprayBlocks`, `:1045-1078`).

**Fix:** refuse `standard` sprays on `BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts#isBlockingLabelReason`) or document the BOOK/BLOCK split with an actionable notice naming the remedy.

### IPM-8 — Mechanical weed economics advisory-only (NEW)

**Evidence:** `WEED_TOOL_ECONOMICS`, `weedToolEconomics`, `weedLadderCostOrdering` (`src/farmbench/engine/application-constraints.ts:1216-1240`) have no callers (grep over `src/`). Weeding orders charge only ordinary machine fuel/wear; the 800¢/ac weeder and 1,400¢/ac hoe and labour hours never post to the ledger.

**Fix:** charge `weedToolEconomics(tool)` at weeding completion and expose the ordering in `get_profit_levers`.

### IPM-9 — No IPM opportunity or alert (NEW)

**Evidence:** `buildObservation` opportunity slice (`src/farmbench/engine/observe.ts:1142`) stayed `poultry, crop, livestock_processing, herd` on days 1 and 71 in the probe, including with an active crop and paid pest visit; `visibleProfitOpportunities` has no scouting/spray/beneficial entry and no IPM `enablingTool` alert exists.

**Fix:** add IPM opportunity entries with satisfied `requires`, rotate the slice by active domains, and emit a pre-window pest alert naming `scout_field`.

### IPM-11 — "Recently sprayed" has no time window (NEW)

**Evidence:** `sprayedRecently`/`weededRecently` return true for any completed order of that operation on the field with no age check (`src/farmbench/engine/agronomy.ts:145-176`), despite the "within the last 21 days" comment. `fieldPestQuality` holds the near-1.0 reset branch for the rest of the run (`:277-294`).

**Fix:** add a 21-day year-aware age check over completed work-order completion dates so retreatment timing matters.

### IPM-12 — Beneficial suppression not pest-specific in settlement (NEW)

**Evidence:** `beneficialFieldFactor` picks the strongest active release's efficacy across all releases with no `targetPestIds` filter (`src/farmbench/engine/beneficials.ts#beneficialFieldFactor:131-153`); the pest-aware `beneficialSuppression` (`:156-182`) is used only in the `release_beneficials` response (`src/farmbench/tools/registry/field-work.ts:1225`).

**Fix:** pass the dominant pest id into `fieldPestQuality` and use `beneficialSuppression(field, pestId, clock)` there.

### IPM-14 — Single-profile advice hides other pest guilds (NEW)

**Evidence:** `pestProfileForCrop` selects one profile by highest proxy pressure kind (`src/farmbench/tools/registry/field-work.ts#pestProfileForCrop:1357-1380`). Probe: corn always returned `waterhemp` (weed); `gray_leaf_spot` and `corn_rootworm` were never evaluated, so disease-infection pressure never reached a decision.

**Fix:** evaluate every crop profile and return a ranked per-kind decision list, including disease infection pressure.

---

## Low

### IPM-13 — Fallback schemas expose IPM arguments (FIXED)

**Evidence:** `listTools()` reports 401 tools; `scout_field`, `scout_field_visit`, `spray_field`, `release_beneficials`, `start_work_order`, `order_input`, `get_scouting_history` all dispatch with real arguments (probe). `fallbackArgKeysFor`/`COMMON_TOOL_ARG_KEYS` merge field/focus/product/rate keys into generated schemas (`src/farmbench/tools/input-schema-fallbacks.ts`), and `spray_field` has a hand-written key set including `product_id`, `rate_l_ac`, `tank_mix_ids`, `rei_acknowledged_by`. No discoverability blocker for the persona's tools.

---

## Cross-cutting fixes already landed (verified, not re-litigated)

- Threshold decision is persisted with scouting history and enforced as a real work-order gate (IPM-7).
- Label conditions are derived from state and violations are posted (IPM-6 partial), and realism zoned sprays block.
- Coverage/under-dosing/scouting-recency/drift helpers settle real efficacy changes through `crop-operations.ts`.
- Beneficial releases post cash and suppress modelled damage through `fieldPestQuality`.
- Generated argument schemas expose real handler keys (IPM-13).

## Items requiring external data or a product decision

- Profitability floor and fixed-cost/yield calibration (IPM-10).
- Perennial years-to-bearing vs 365-day horizon and fish price/catalog data (out of this persona's scope; noted in `lat.md/agent-readiness.md#Final remediation pass`).

## Validation note

No source, `lat.md/`, or other folder was modified by this audit; all deliverables are confined to `agent-readiness-v3/ipm-scout-farmer/` (git shows only this folder as newly untracked from this session). No knowledge-graph content was added or changed, so there is no graph change to validate. `lat check` was invoked as a read-only validation and returned a bare "Check failed"; the `lat` CLI is not installed in this workspace, so that result is pre-existing and outside this audit's scope. All cited line numbers and symbols were verified against current source during this session.
