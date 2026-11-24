# Findings and fixes — IPM threshold-scout farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| IPM-1 | High | FIXED (residual) | Per-mode resistance settles; gate count-based. |
| IPM-2 | High | still-open | Paid scout cannot feed threshold gate. |
| IPM-15 | High | still-open | Seedbank saturation kills mechanical option. |
| IPM-10 | High | PARTIAL | 2/3 profitable; flags verified bidirectionally; seed 1 unprofitable, no restraint band. |
| IPM-6 | Medium | FIXED | Standard label checks block. |
| IPM-12 | Medium | FIXED | Pest-specific beneficial suppression settles. |
| IPM-3/4/5/8/9/11/14 | Medium | still-open | Advice, truth, dead helpers, economics, observation, timing, single-profile. |
| IPM-7/13 | Info | FIXED | Threshold gate and schemas intact. |

---

## IPM-1 (High) — FIXED (residual): rotation now changes settlement

`fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:215-241`) walks completed spray orders, derives each product's mode via `productMode`, accumulates a per-mode streak through `resistanceFactorAfterSpray`, and returns the peak. It is passed as `sprayResistance` into `fieldPestQuality` at `:872` (`Math.min(0.5, ...)`), which reduces the post-spray quality reset (`:380-384`). The v3 "raw spray count only" core finding is fixed. Residual: `sprayThresholdBlock` still tests `Math.min(1, sprayApplications * 0.05) >= SPRAY_RESISTANCE_GATE = 0.9` (`src/farmbench/tools/registry/field-work.ts:82,141-142`) and the advice path still uses the count (`:524`). **Fix (residual):** feed `fieldMoaResistance` into the gate/advice and rebase to a 2–3 streak.

## IPM-6 (Medium) — FIXED: standard label violations block

`checkStandardSprayBlocks` (`src/farmbench/tools/work-order-label-checks.ts:382`) is called from `src/farmbench/tools/registry-work-orders.ts:1100-1121`, which returns `LABEL_VIOLATION` on blocking legal-mirror reasons. Previously only the realism zoned path blocked. FIXED.

## IPM-12 (Medium) — FIXED: beneficial suppression is pest-specific in settlement

`fieldPestSuppression` (`src/farmbench/engine/agronomy.ts:244-256`) iterates `BENEFICIAL_PROFILES[].targetPestIds` and applies `beneficialSuppression(field, pestId, clock)` per pest, taking the strongest factor. It is passed as `beneficialFactor` into `fieldPestQuality` at `:874`. The v3 "guild-blind settlement factor" finding is fixed.

## IPM-10 (High) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json:14-44` records seed 1 −478,835¢ (`profitable:false`) and seeds 2–3 +945,707/+1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold and fails closed when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` records the same split with bidirectional checks. **Caveat:** seed 1 remains unprofitable, no restraint-specific band exists, and the seed-1 three-way comparison is not re-probed. **Fix:** add a documented restraint/stewardship signal to scoring and (with external calibration) a restraint band.

## IPM-2 (High) — still-open: paid scout cannot feed the gate

`scout_field_visit` still writes scouting observations with no `treatment` field (`src/farmbench/tools/registry/info-records.ts#toScoutingObservationState`), while `sprayThresholdBlock` reads `field.scoutingHistory[].treatment` written only by the free `scout_field`. **Fix:** compute `treatment` from the visit's noisy pressure via `pestTreatmentDecision`, or derive the gate decision from `info.scoutingHistory` pressure.

## IPM-15 (High) — still-open: seedbank saturation

`advanceWeedSeedbank` still runs per phase with `+0.06` when a crop grows without control (`src/farmbench/engine/soil.ts#advanceWeedSeedbank:1054`, called from `agronomy.ts:674-691`). The mechanical weeder's small-weed window remains effectively unusable on seed 1. **Fix:** slow escape growth or widen the mechanically-controllable band; add a seed-1 regression that a weeder order completes before saturation.

## IPM-3 (Medium) — still-open: advice contradicts gate

`pestTreatmentDecision` can return `treat:false` at grain_fill while `scout_field` builds positive `advice` from observed quality (`src/farmbench/tools/registry/field-work.ts`). **Fix:** derive `advice` from `treatment.treat` and mirror the gate reason.

## IPM-4 (Medium) — still-open: truth-based decision

`pestEpidemiologyAdvice` sets pressure from engine `quality` while observed pests are noise-shaped; fidelity changes do not alter `treat`. **Fix:** compute from observed quality plus error band, or label the decision a model estimate.

## IPM-5 (Medium) — still-open: rich models caller-free

`pestDegreeDayPressure`, `diseaseInfectionPressure`, `economicThresholdPressure`, `pestLossBand`, `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts`) still have no production callers; advice computes degree days directly. **Fix:** wire them or reclassify them as advisory helpers in `lat.md/precision-agronomy.md`.

## IPM-8 (Medium) — still-open: weed economics advisory-only

`WEED_TOOL_ECONOMICS`/`weedToolEconomics` (`src/farmbench/engine/application-constraints.ts:1216-1238`) still have no settlement caller. **Fix:** charge `weedToolEconomics(tool)` at weeding completion and publish it in `get_profit_levers`.

## IPM-9 (Medium) — still-open: no IPM observation

`buildObservation` still has no IPM alert/opportunity; the slice does not rotate to pest domains. **Fix:** add IPM opportunities with satisfied `requires` and a pre-window alert naming `scout_field`.

## IPM-11 (Medium) — still-open (partial): no time window

Settlement's `weededRecently` (`src/farmbench/engine/agronomy.ts:195-208`) still has no age check, so one early pass holds the reset branch all season. A ticks-aware `sprayedRecently` now exists in `src/farmbench/engine/crop-zones.ts:1365` (partial). **Fix:** add a year-aware 21-day check over completed work orders in the settlement path.

## IPM-14 (Medium) — still-open: single profile per scout

`pestProfileForCrop` still selects one profile by highest proxy pressure, hiding disease/insect guilds. **Fix:** evaluate every crop profile and return a ranked per-kind decision list.

## IPM-7 / IPM-13 (Info) — FIXED

The threshold gate (`BELOW_ACTION_THRESHOLD` + `enablingTool:'scout_field'` at `src/farmbench/tools/registry/field-work.ts:82,101-133`) and fallback schema exposure remain verified by symbol presence; not re-probed.

## v3 findings closed by applied fixes

IPM-1 (resistance to settlement), IPM-6 (standard label blocking), IPM-12 (pest-specific beneficial suppression), plus already-FIXED IPM-7/IPM-13. Partial: IPM-10 (published flags verified bidirectionally, not universal profitability). Retained still-open/PARTIAL: IPM-2, IPM-3, IPM-4, IPM-5, IPM-8, IPM-9, IPM-10 (seed 1 unprofitable, no restraint band), IPM-11 (partial), IPM-14, IPM-15 and the IPM-1 residual.
