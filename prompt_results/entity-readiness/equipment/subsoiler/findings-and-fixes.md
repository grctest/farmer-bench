# Findings and fixes — Subsoiler

## SS-01 — Deep relief requires hidden deep-argument names on an ordinary till order (Medium)

- **Location:** `src/farmbench/tools/registry-work-orders.ts:794-860` (deep-arg parsing); `src/farmbench/engine/crop-operations.ts:1795-1838` (deep branch).
- **What the prompt claims:** depth and spacing settings actually relieve deep compaction rather than being a labelled no-op.
- **What source does:** `depthCm`/`passes` create a `till_soil` effect that never touches `deepCompaction`/`rootingDepthCm`; only `deepDepthCm`/`deepDepthMm`/`deepDepthIn`/`shankSpacingCm` (and aliases) create a `deep_till` effect. The `start_work_order` description does not advertise these names.
- **Why it matters:** a subsoiler-bound order can look like a deep pass while only doing shallow tillage; the deep benefit is gated on undocumented argument names.
- **Fix:** when the bound implement is a deep-tillage implement (or when `workingDepthCm > 20`), either auto-promote to `deep_till`, or document the deep aliases in the `start_work_order` schema/description and return them in an `enablingTool` hint.
- **Positive regression:** a subsoiler till with `deepDepthCm: 45, shankSpacingCm: 30` lowers `deepCompaction` and raises `rootingDepthCm`.
- **Negative regression:** a shallow `depthCm: 12` pass leaves deep state unchanged (current behaviour, correctly labelled).

## SS-02 — No subsoiler-specific calibration seam (Low)

- **Location:** `src/farmbench/engine/calibration.ts:47-52`.
- **Claims:** a depth or tyre calibration consequence relevant to this implement.
- **Source:** only the shared `cultivator_depth` and `tyres` kinds exist; there is no shank-depth/spacing calibration.
- **Why it matters:** shank wear and depth error have no persisted calibration consequence.
- **Fix:** add a `subsoiler_shanks` calibration kind (interval, worker hours, overdue effect on `deepReach`) or document that `cultivator_depth` covers it.
- **Positive regression:** an overdue shank calibration reduces `deepRelief`.
- **Negative regression:** a calibrated subsoiler keeps full relief.

## SS-03 — Cold-start/cold-exposure not applicable to a tankless implement (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2555-2560`.
- **Claims:** cold start and exposure apply to the entity.
- **Source:** machines without `fuelTankL` and `winterExposureEligible` are skipped.
- **Why it matters:** the prompt's cold-start assertions cannot be exercised on the subsoiler.
- **Fix:** document the exemption or flag stored implements if exposure is intended.
- **Positive regression:** an eligible implement loses condition on a freeze.
- **Negative regression:** a tankless non-eligible implement is unchanged.

## SS-04 — No-till refusal omits the enabling tool (Low)

- **Location:** `src/farmbench/tools/registry-work-orders.ts:531-540`.
- **Claims:** a refusal discloses the next enabling tool.
- **Source:** `TILLAGE_SYSTEM_CONFLICT` carries no `enablingTool`.
- **Why it matters:** agent friction on recovery.
- **Fix:** add `enablingTool: 'set_tillage_system'`.
- **Positive regression:** payload contains the tool.
- **Negative regression:** other codes unchanged.
