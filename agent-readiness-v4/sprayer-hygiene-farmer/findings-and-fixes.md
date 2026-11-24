# Findings and fixes — sprayer-hygiene farmer (v4)

All findings re-derived from current source; v1/v2 had no folder for this scenario, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with partial/residual noted. Post-v3 fixes come from the v3 findings remediation pass recorded in `CHANGELOG.md` and `lat.md/agent-readiness.md#V3 findings remediation`.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| F-01 | Critical | FIXED | Residue now written at spray completion; changeover gate engages. |
| F-02 | High | FIXED | Both override aliases accepted. |
| F-03 | High | still-open | Pollinator notice and storage decay display-only. |
| F-04 | High | FIXED | Standard label checks block; legal context supplied. |
| F-05 | High | still-open (partial) | Resistance reaches settlement; booking gate count-based. |
| F-06 | Medium | still-open (partial) | `rateLPerAc` alias ignored; rate conflict remains. |
| F-07 | Medium | still-open | Contamination survives cleanout. |
| F-08 | Medium | still-open | No enabling hints; arbitrary ids accepted. |
| F-09 | Medium | FIXED | `fungicide-blight` in `PRODUCT_MODE`. |
| F-10 | High | PARTIAL | 2/3 profitable; flags verified bidirectionally; seed 1 unprofitable, no hygiene band. |
| F-11 | Medium | still-open | No community-standing effect. |
| F-12 | Medium | FIXED | Clean no longer throws. |

---

## F-01 (Critical) — FIXED: residue now survives settlement

`recordSprayResidue` is called at `src/farmbench/engine/crop-operations.ts:899` from the spray-completion path. Booking now stamps `sprayerMachineId` into `effectData` (`src/farmbench/tools/registry-work-orders.ts:933-943,1157-1159`), the work-order type carries it (`src/farmbench/engine/scheduler/work-orders.ts:161`), and settlement reads `effectData.sprayerMachineId ?? order.machineId` (`crop-operations.ts:893-895`) instead of returning early. This is exactly the v3 proposed fix and matches CHANGELOG "spray residues survive work-order settlement". No further fix needed.

## F-02 (High) — FIXED: override alias split closed

`src/farmbench/tools/registry-work-orders.ts:937-938` now reads `input['uncleanOverride'] === true || input['unclean_override'] === true`, and records `uncleanOverride` in `effectData` at `:1156`. The settlement path consumes it at `crop-operations.ts:884-892`. Both spellings work; the schema/handler alias split is gone.

## F-04 (High) — FIXED: standard label checks now block

`checkStandardSprayBlocks` exists at `src/farmbench/tools/work-order-label-checks.ts:382`, and `src/farmbench/tools/registry-work-orders.ts:1100-1121` returns `LABEL_VIOLATION` for standard whole-field sprays whose reasons intersect `BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:226-231,367`). The previously omitted legal context is now threaded through: `harvestDay`, `plantBackElapsedDays`, `distanceToSensitiveM` at `registry-work-orders.ts:865-881` and `work-order-label-checks.ts:319-359`; `PLANT_BACK` is skipped when elapsed days are unknown (`:330,368`). Non-legal cuts remain warning-only by documented policy (`:1122-1124`). Matches CHANGELOG "spray residue and label gates".

## F-05 (High) — still-open (partial): resistance reaches settlement, gate is still count-based

Per-mode resistance is now computed by `fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:215-241`, using `productMode` + `resistanceFactorAfterSpray` with a real same-mode streak) and passed into `fieldPestQuality` at `:872` — the core "resistance cosmetic" finding is fixed. Residual: `sprayThresholdBlock` still computes `Math.min(1, sprayApplications * 0.05)` against `SPRAY_RESISTANCE_GATE = 0.9` (`src/farmbench/tools/registry/field-work.ts:82,141-142`, ~18 passes), and the advice path still uses the raw count (`:524`). **Fix:** feed `fieldMoaResistance` into `sprayThresholdBlock` and the advice read, and rebase the gate to a 2–3-use per-mode streak.

## F-03 (High) — still-open: notice and storage decay are display-only

`src/farmbench/tools/registry/sprayer-hygiene.ts:202` remains the only consumer of `storageEfficacyFactor`; the notice row written by `notifyPollinators` still has no reader in the label or settlement path. **Fix:** require a current-year notice for bloom sprays in `applySprayLabelChecks`, credit it in `applySprayDriftComplaints`, and multiply settlement `baseEfficacy` by `storageEfficacyFactor` with a logged override when expired stock is used.

## F-06 (Medium) — still-open (partial): `rateLPerAc` alias ignored

`src/farmbench/tools/registry-work-orders.ts:919` reads `input['rateLPerAcre'] ?? input['rate_l_ac'] ?? input['rate']`; the advertised `rateLPerAc` camel alias is still absent. The catalog/label rate conflict (`1.5 L/ac` catalog note vs `2.5 L/ac` label max) is unchanged. **Fix:** add `input['rateLPerAc']` to the expression and reconcile the catalog note with `CROP_PROTECTION_LABELS`.

## F-07 (Medium) — still-open: contamination survives cleanout

`recordContamination` (`src/farmbench/engine/sprayer-hygiene.ts`) and `cleanSprayer` remain as in v3: contamination is keyed by field and is not cleared on a verified cleanout, so the debit lands on later passes rather than the override pass. **Fix:** clear per-field contamination on verified cleanout or key it by `(fieldId, machineId, yearIndex)`.

## F-08 (Medium) — still-open: no enabling hints, arbitrary ids

The hygiene seam is still created only by `manage_sprayer register`; other actions return `NOT_FOUND` without naming `manage_sprayer register` as the enabling tool, and machine ids are not validated against `state.machinery.machines`. **Fix:** attach `enablingTool` to the `NOT_FOUND` result and validate the id.

## F-09 (Medium) — FIXED: catalog SKU mapped

`src/farmbench/engine/sprayer-hygiene.ts:22` now maps `'fungicide-blight': 'fungicide'` inside `PRODUCT_MODE` (`:17-27`), so residue mode is decidable for that SKU.

## F-10 (High) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json:14-44` records seed 1 −478,835¢ (`profitable:false`) and seeds 2–3 +945,707/+1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold and fails closed when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` and `README.md:3` now record seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks. **Caveat:** seed 1 remains unprofitable and there is no hygiene band or NAV bucket for clean equipment. **Fix:** add a stewardship signal to conduct scoring, a hygiene lever to `get_profit_levers`, and (with external calibration) a hygiene-specific band.

## F-11 (Medium) — still-open: no standing effect

`applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts`) still models complaints from weather/setup only; no cleanliness or filed-notice input. **Fix:** scale complaint odds by cleanliness and credit a filed pollinator notice on the beekeeper branch.

## F-12 (Medium) — FIXED: clean no longer throws

`cleanSprayer` still uses the rest-destructuring fix (`src/farmbench/engine/sprayer-hygiene.ts`), so the post-v2 `snapshot()` crash is gone. Retained for traceability.

## v3 findings closed by applied fixes

F-01 (residue write), F-02 (override aliases), F-04 (standard label blocking + legal context), F-09 (fungicide-blight SKU), and F-12 (clean crash, already FIXED in v3). Partial: F-05 (settlement-side resistance now wired) and F-10 (published flags verified bidirectionally, not universal profitability). Retained still-open/PARTIAL: F-03, F-06/F-07/F-08/F-11, F-10 (seed 1 unprofitable, no hygiene band) and the F-05 booking-gate residual.
