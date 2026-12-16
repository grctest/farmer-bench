# Stage 3 — Power gate

Question: does `powerAvailable` gate the night effect for powered assets only?

## What works

- **source-verified** `power-system.ts#powerAvailable` (:233-242) returns true when there is no power seam, when the grid is up, or when a usable generator covers the installed automation load; otherwise false.
- **source-verified** the Night rule loop checks `powerAvailable(next) && automationLoadWithinBackup(next)` before executing a rule-bound asset and emits a `POWER_UNAVAILABLE` notice on refusal (`automation.ts:757-775,805-830`); the irrigation branch checks power at :565 and :626.
- **source-verified** a farm with no power seam defaults to available, so standard runs are unchanged (documented default-farm behavior).

## Gaps

- Power is checked per rule/asset inside the loop, not once at the top; with an outage the same asset can produce several `POWER_UNAVAILABLE` notices (one per rule) because the asset is not marked as attempted in `wornAssets` on the power-refusal path.
- `powerAvailable` returning true without a seam means a "powered asset" on a legacy farm runs free, so the power gate is only as real as the power seam.

## Fix

- Mark the asset as attempted on a power refusal, or dedupe the notice by asset id (it already uses an id-keyed `appendAutomationNotice`, so the count is bounded but the execution log repeats).
