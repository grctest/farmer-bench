# Findings and fixes — weed-program farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| WF-01 | High | FIXED (residual) | Per-mode resistance settles; gate count-based. |
| WF-02 | High | still-open | Seedbank saturation. |
| WF-03 | High | PARTIAL | 2/3 profitable; flags verified bidirectionally; seed 1 unprofitable, no weed band. |
| WF-04 | Medium | FIXED (partial) | Weed state visible in field status. |
| WF-06 | Medium | FIXED | Standard label blocking. |
| WF-05/07/08/09 | Medium | still-open | Economics, dead helpers, timing, bufferM. |
| WF-10 | Low | still-open | Caller-only budget. |
| WF-11/12/13/14 | Info | FIXED | Prior fixes intact. |

---

## WF-01 (High) — FIXED (residual): rotation changes settlement

`fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:215-241`) now derives each completed spray's mode via `productMode`, accumulates per-mode streaks through `resistanceFactorAfterSpray`, and returns the peak resistance, passed to `fieldPestQuality` at `:872` (`Math.min(0.5, ...)`). Treadmill chemistry now degrades settled quality. Residual: `sprayThresholdBlock` still tests raw `sprayApplications * 0.05 >= 0.9` (`src/farmbench/tools/registry/field-work.ts:82,141-142`) and `resistancePenaltyPct`/`scoutingVisibleResistance`/`projectResistanceTrajectory` remain caller-free. **Fix (residual):** feed per-mode resistance into the gate and wire the projection/visibility helpers.

## WF-04 (Medium) — FIXED (partial): weed state visible

`src/farmbench/tools/registry/observability.ts:228-230` now exposes `weedSeedbank`, `herbicideCarryover` and `sprayApplications` on `get_field_status`. Residual: resistance is still absent from that view, and free `scout_field` still ignores `focus` (only the paid visit returns a noisy seedbank). **Fix (residual):** add a resistance field, honour `focus`, and emit a seedbank alert.

## WF-06 (Medium) — FIXED: standard label violations block

`checkStandardSprayBlocks` (`src/farmbench/tools/work-order-label-checks.ts:382`) is called at `src/farmbench/tools/registry-work-orders.ts:1100-1121`, returning `LABEL_VIOLATION` on blocking legal-mirror cuts. FIXED.

## WF-03 (High) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json:14-44` records seed 1 −478,835¢ (`profitable:false`) and seeds 2–3 +945,707/+1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold and fails closed when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` records the same split with bidirectional checks. **Caveat:** seed 1 remains unprofitable, no rotation-specific band exists, and the three-way comparison is not re-probed. **Fix:** add a documented weed-stewardship signal to scoring and (with external calibration) a weed-program band.

## WF-02 (High) — still-open: seedbank saturation

`advanceWeedSeedbank` still runs per phase at `+0.06` when a crop grows without control (`src/farmbench/engine/soil.ts#advanceWeedSeedbank:1054`, called from `agronomy.ts:674-691`), collapsing the weeder's small-weed window within days. **Fix:** run growth Night-only or scale to `+0.015`/phase; widen the controllable band; add a seed-1 regression.

## WF-05 (Medium) — still-open: weed economics uncharged

`WEED_TOOL_ECONOMICS`/`weedToolEconomics` (`src/farmbench/engine/application-constraints.ts:1216-1238`) still have no settlement caller; weeding pays only ordinary fuel/wear. **Fix:** charge `weedToolEconomics(tool)` at completion and publish the ladder in `get_profit_levers`.

## WF-07 (Medium) — still-open: dead rotation helpers

`rotationDiversityIndex`, `legumeNCreditForCrop`, `projectWeedSeedbank`, `projectResistanceTrajectory`, `scoutingVisibleResistance` remain caller-free; only the 0.04-weighted `rotationWeedPressure` reaches settlement. **Fix:** wire them at rollover/settlement or scope the `lat.md` claims to advisory helper.

## WF-08 (Medium) — still-open (partial): no time window

`weededRecently` (`src/farmbench/engine/agronomy.ts:195-208`) still has no age check; a ticks-aware `sprayedRecently` exists in `src/farmbench/engine/crop-zones.ts:1365` (partial). **Fix:** apply a 21-day year-aware check in the settlement path.

## WF-09 (Medium) — still-open: `bufferM` rejected

The `spray_field` description still advertises `bufferM`, but the accepted key remains `distanceToSensitiveM`/`distance_to_sensitive_m` (`src/farmbench/tools/registry-work-orders.ts:870-881`). **Fix:** add `bufferM` to the generated keys or correct the description; require an explicit REI override acknowledgement.

## WF-10 (Low) — still-open: caller-only budget

`record_crop_plan`/`get_field_budget` still record caller-supplied costs without published weed-tool/tillage economics. **Fix:** populate the budget from `WEED_TOOL_ECONOMICS` and tillage multipliers.

## WF-11/12/13/14 (Info) — FIXED

Seedbank/carryover settlement (`agronomy.ts:680-709`, `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`), tillage policy/no-till refusal (`src/farmbench/engine/tillage-policy.ts`, `src/farmbench/engine/crop-operations.ts:991-1055`), the threshold gate (`field-work.ts:82,101-133`) and schema exposure remain verified by symbol presence; not re-probed.

## v3 findings closed by applied fixes

WF-01 (resistance to settlement), WF-04 (field-status weed state), WF-06 (standard label blocking) and the already-FIXED WF-11/12/13/14. Partial: WF-03 (published flags verified bidirectionally, not universal profitability). Retained still-open/PARTIAL: WF-02, WF-05, WF-07, WF-08 (partial), WF-09, WF-10, WF-03 (seed 1 unprofitable, no weed band) and the WF-01/WF-04 residuals.
