# Findings and fixes — Subsoiler

## SS-01 — Deep relief requires hidden deep-argument names on an ordinary till order (Medium)

- **Location:** `src/farmbench/tools/registry-work-orders.ts:794-860` (deep-arg parsing); `src/farmbench/engine/crop-operations.ts:1795-1838` (deep branch).
- **What the prompt claims:** depth and spacing settings actually relieve deep compaction rather than being a labelled no-op.
- **What source does:** `depthCm`/`passes` create a `till_soil` effect that never touches `deepCompaction`/`rootingDepthCm`; only `deepDepthCm`/`deepDepthMm`/`deepDepthIn`/`shankSpacingCm` (and aliases) create a `deep_till` effect. The `start_work_order` description does not advertise these names.
- **Re-verified:** `registry-work-orders.ts:805-851` (deep args and `kind: 'deep_till'`), `crop-operations.ts:1795-1832` (deep branch) - source-verified, unchanged in substance.
- **Why it matters:** a subsoiler-bound order can look like a deep pass while only doing shallow tillage; the deep benefit is gated on undocumented argument names.
- **Fix:** when the bound implement is a deep-tillage implement (or when `workingDepthCm > 20`), either auto-promote to `deep_till`, or document the deep aliases in the `start_work_order` schema/description and return them in an `enablingTool` hint.
- **Positive regression:** a subsoiler till with `deepDepthCm: 45, shankSpacingCm: 30` lowers `deepCompaction` and raises `rootingDepthCm`.
- **Negative regression:** a shallow `depthCm: 12` pass leaves deep state unchanged (current behaviour, correctly labelled).

## SS-02 — No subsoiler-specific calibration seam (Low)

- **Location:** `src/farmbench/engine/calibration.ts:47-52`.
- **Claims:** a depth or tyre calibration consequence relevant to this implement.
- **Source:** only the shared `cultivator_depth` and `tyres` kinds exist; there is no shank-depth/spacing calibration.
- **Re-verified:** `CALIBRATION_KINDS` (`calibration.ts:47-60`) has no subsoiler/shank kind; `cultivator_depth` (365 d) and `tyres` (365 d) remain the only relevant seams (`:84-99`). Source-verified.
- **Why it matters:** shank wear and depth error have no persisted calibration consequence.
- **Fix:** add a `subsoiler_shanks` calibration kind (interval, worker hours, overdue effect on `deepReach`) or document that `cultivator_depth` covers it.
- **Positive regression:** an overdue shank calibration reduces `deepRelief`.
- **Negative regression:** a calibrated subsoiler keeps full relief.

## SS-03 (Low, Corrected) — Cold-start/cold-exposure applicability

- **Location:** `src/farmbench/engine/machinery-system.ts:2555-2562`.
- **Claims:** cold start and exposure apply to the entity.
- **Source:** machines without `fuelTankL` and `winterExposureEligible` are skipped.
- **Correction (enhancement pass, source-verified):** the skip predicate only exempts tankless machines whose `winterExposureEligible !== true`, and every acquired machine is stamped `winterExposureEligible: true` (`tools/registry/machinery.ts:1158` purchases, `:1836` auctions; `engine/scenario.ts:600` opening fleet). A subsoiler is therefore NOT exempt: on freezing nights it takes the tankless exposure path (`machinery-system.ts:2570-2573` → `sprayerWaterFreezeRisk(true)`, loss via `machineColdExposureLossPct` `machinery.ts:1525-1542`, decayed by `coldExposureCount` at `machinery-system.ts:2574-2582`). Only the diesel cold-start branch (`coldStartFailureRisk`) is inapplicable because there is no tank.
- **Why it matters:** the original "N-A" verdict understates a real condition-loss path for stored implements.
- **Fix:** document that tankless implement exposure uses the sprayer-water freeze risk, or gate exposure on an implement-specific eligibility flag if stored steel should not lose condition.
- **Positive regression:** an unlaid-up subsoiler loses condition on a hard freeze night.
- **Negative regression:** a laid-up subsoiler is unchanged (`layUpCoverActive`, `:2563`).

## SS-04 — No-till refusal omits the enabling tool (Low)

- **Location:** `src/farmbench/tools/registry-work-orders.ts:531-540`.
- **Claims:** a refusal discloses the next enabling tool.
- **Source:** `TILLAGE_SYSTEM_CONFLICT` carries no `enablingTool`.
- **Re-verified:** `registry-work-orders.ts:531-540` still returns only `fieldId`, `tillageSystem` and `reason`; `set_tillage_system` is a real tool (`tools/registry/field-work.ts:1667`). Source-verified.
- **Why it matters:** agent friction on recovery.
- **Fix:** add `enablingTool: 'set_tillage_system'`.
- **Positive regression:** payload contains the tool.
- **Negative regression:** other codes unchanged.

## New findings (enhancement pass)

### NEW-01 (Medium) — Deep-rip relief ignores implement condition/wear

- **Evidence class:** source-verified.
- **Exact symbols:** `applyFieldOperationCompletion` deep branch
  `src/farmbench/engine/crop-operations.ts:1795-1832`; `conditionFactor` at
  `:1760-1761` sourced from `machineWorkRateFactor(attachment.condition)`
  (`:442`).
- **Why it matters:** `deepRelief = deepReach * spacingFactor` (`:1812-1820`)
  has no condition term, and `deepCompaction` reduction uses
  `0.55 * deepRelief` (`:1821-1829`). `conditionFactor` only affects the
  shallow `compactionRetention` (`:1782-1785`), residue and weed terms. A worn
  subsoiler at condition 40 relieves exactly as much deep compaction and raises
  rooting depth exactly as much as a fresh one - contradicting the stage-09
  claim that "a worn implement relieves less". Only the shank break hazard
  (`machinery-system.ts:1685-1705`) reflects wear on the deep pass.
- **Fix:** scale `deepRelief` by the implement condition, e.g.
  `deepRelief * (0.5 + 0.5 * conditionFactor)` (or multiply by
  `machineWorkRateFactor(machine.condition)` directly), and keep the shallow
  terms as they are.
- **Positive regression:** same field, same `deepDepthCm`/`shankSpacingCm`,
  condition 40 vs 100 -> strictly smaller `deepCompaction` reduction and
  rooting gain at 40.
- **Negative regression:** a fresh implement's deep relief is unchanged; a
  shallow `till_soil` pass is unchanged.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| SS-01 | Confirmed (Medium) - `registry-work-orders.ts:805-851`; `crop-operations.ts:1795-1832` |
| SS-02 | Confirmed (Low) - `calibration.ts:47-60`, `:84-99` |
| SS-03 | Corrected - exposure is NOT exempt for acquired subsoilers (`winterExposureEligible: true` at `tools/registry/machinery.ts:1158`); only diesel cold-start is inapplicable |
| SS-04 | Confirmed (Low) - `registry-work-orders.ts:531-540`; `set_tillage_system` exists at `field-work.ts:1667` |
| NEW-01 | New (Medium) - deep relief is condition-blind at `crop-operations.ts:1795-1832` |

Counts: confirmed 3, corrected 1, invalidated 0, new 1. Runtime not re-probed;
economic viability not verified.
