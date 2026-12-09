# Findings and fixes: `row_hoe`

No Critical or High finding is established from source. Runtime is not re-probed.

Enhancement pass (2026-12-08): all five findings re-derived from current source. Counts: 1 confirmed, 2 corrected, 2 invalidated, 0 new. Two findings (RH-01, RH-03) describe behaviour that current activation gates already refuse, and RH-05 is re-graded High to match the identical cold-exposure defect graded High in the 150/300 hp tractor reports. Runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days if it is ever run).

## [INVALIDATED] RH-01 - Closed canopy is penalised, not refused (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/application-constraints.ts:1039-1075`
  (`LATE_CANOPY_STAGES`, efficacy 0.75/0.6, injury 0.06); the order still completes in
  `src/farmbench/engine/crop-operations.ts:1692-1709`.
- **Why it matters:** the audit premise expects a closed-canopy pass to be refused; instead
  the agent pays diesel/hours for a weaker pass and stand damage with no hard stop.
- **Fix:** in `weedToolDecision` (or the activation gate) return a refusal code
  (`CANOPY_CLOSED`) when `cropStage` is in `LATE_CANOPY_STAGES`, with `enablingTool` for an
  alternative (herbicide) path.
- **Positive regression:** stage `vegetative` -> allowed.
- **Negative regression:** stage `flowering` -> refused before binding, no seedbank change.

**Invalidated - reason:** the activation handler now refuses exactly this case with `CANOPY_CLOSED` before the order can run (`registry-work-order-activation.ts:888-905`, using `weedPassTimingOutcome`; `LATE_CANOPY_STAGES` is still `application-constraints.ts:1039-1043`). The completion-side efficacy/injury remains only as a residual path for an order activated before the canopy closed (`crop-operations.ts:1625-1631,1692-1709`), so the premise "not refused" is no longer true. The proposed fix is already implemented (at activation rather than in `weedToolDecision`).

## RH-02 (Medium; scope corrected) - Row-spacing misalignment only nudges injury

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/application-constraints.ts:1060-1074`
  (`tightRows` adds 0.04 injury); `src/farmbench/engine/crop-operations.ts:1617-1619`
  reads `rowSpacingM` only from zone metadata.
- **Why it matters:** a hoe narrower than the row spacing, or on a field with no zone row
  metadata, is never refused; there is no "misaligned rows" mechanic.
- **Fix:** derive row spacing from the field/planting geometry (not only zones) and refuse
  when the implement cannot fit between rows; keep the injury path for marginal cases.
- **Positive regression:** 0.76 m rows + 6.1 m hoe -> allowed.
- **Negative regression:** no row geometry + hoe -> refusal with an `enabling` readout.

**Corrected scope:** the `rowSpacingM < 0.3` case is now refused at activation with `ROW_SPACING_MISMATCH` (`registry-work-order-activation.ts:872-887`), not merely penalised by 0.04 injury. What remains is the rest of the finding: the spacing is still read only from zone metadata (both at activation `:873-875` and completion `crop-operations.ts:1617-1619`), and there is no fit check between hoe width and row spacing. The injury path still applies for marginal cases (`application-constraints.ts:1060-1074`). The fix is partially implemented; the remaining work is unchanged.

## [INVALIDATED] RH-03 - Non-row hoe refusal happens at completion (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/application-constraints.ts:923-930`;
  `src/farmbench/engine/crop-operations.ts:1673-1690`.
- **Why it matters:** the order is executed and penalised (seedbank up, +0.15 spray damage)
  rather than being refused at activation; an agent discovers the mistake after spending.
- **Fix:** run `weedToolDecision` in `machineCapabilityVerdict` at activation.
- **Positive regression:** row crop -> activation OK.
- **Negative regression:** broadcast crop + hoe -> `HOE_NON_ROW_CROP` before any hours burn.

**Invalidated - reason:** activation now returns `HOE_NON_ROW_CROP` for a hoe on a non-row crop before binding (`registry-work-order-activation.ts:845-871`), so the order no longer runs and books the penalty. The completion-side penalty remains reachable only if a stand's crop changes after activation (`crop-operations.ts:1673-1690`). The proposed fix is already implemented at activation (in `activateOperationWorkOrder`, the same gate family as `machineCapabilityVerdict`).

## RH-04 - Cold-season wear is 8x warm, not 2x (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery.ts:180-181`;
  `src/farmbench/engine/machinery-system.ts:449-451`.
- **Why it matters:** winter wear is far above the documented figure.
- **Fix:** use 2, or apply as `1 + COLD_WEAR_MULTIPLIER` / rename; add a pinning test.
- **Positive regression:** freezing wear == 2 x base.
- **Negative regression:** in-season stays 0.5 x.

Re-verified: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`) is consumed as `(freezing ? 4 : 0.5)` (`machinery-system.ts:449-451`; also `inputs.ts:1005`, `registry-livestock.ts:1804`), i.e. 8x the warm factor, while the prompt says 2 vs 0.5 (source-verified). Severity Low (documentation/constant drift) stands. The fix is valid as written.

## RH-05 (Low -> High) - No six-exposure cap; automatic lay-up bypasses request

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts:2574-2582`, `:2405`.
- **Why it matters:** documented cap and tool intent are not the authority.
- **Fix:** cap at six exposures and gate automatic lay-up on `layUpRequested`.
- **Positive regression:** seventh freeze night -> notice only.
- **Negative regression:** requested lay-up posts one 8,500c line.

Re-verified: `applyMachineColdExposure` (`machinery-system.ts:2534-2611`) still decays by `max(0.1, 1/(1+count×0.25))` with no annual limit (`:2574-2592`), and `const automatic = true` (`:2405`) still lays up idle machines and posts 8,500¢ without a request or cash check (`:2457-2474`) (source-verified).

**Re-grade rationale (Low -> High):** the missing cap component is the identical defect graded **High** in `row-crop-tractor-150` (RC150-01) and `row-crop-tractor-300` (RC300-01): a harmonic-decayed loss of up to 8%/night can accumulate past 50 condition points across one freeze season and ground the machine. The automatic-lay-up component is Medium (hidden spend, no funds guard). The bundle takes the higher grade. The original Low understated it.

**Improved fix:** split the two: add `MACHINE_MAX_COLD_EXPOSURES_PER_YEAR = 6` keyed on the persisted `coldExposureCount` and gate the automatic lay-up branch on `layUpRequested` (or an options flag) with an insufficient-cash notice. Regression: positive - ten freezing nights produce six losses and a requested lay-up posts exactly one 8,500c line; negative - laid-up and warm machines take zero, and an unrequested, cash-short lay-up posts nothing.

## Not reproduced (caveat stale, no finding)

The prompt's WEED-01 caveat ("no persisted herbicide-resistance change") does not hold in
current source: `src/farmbench/engine/crop-operations.ts:1632-1641` computes and persists a
`weedResistance` stamp on the field at `:1688`/`:1707`. Recorded as resolved, not a defect.

Re-verified: the stamp patch is still applied on both the refused (`:1688`) and allowed (`:1707`) weed paths (source-verified).

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| RH-01 | Invalidated - `CANOPY_CLOSED` activation gate exists (`registry-work-order-activation.ts:888-905`) |
| RH-02 | Corrected - `<0.3 m` rows now refused at activation; remaining gap is geometry source and hoe-width fit |
| RH-03 | Invalidated - `HOE_NON_ROW_CROP` activation gate exists (`registry-work-order-activation.ts:845-871`) |
| RH-04 | Confirmed - cold multiplier 4 vs warm 0.5 (8x), prompt says 2 |
| RH-05 | Corrected - Low -> High; no annual cap (High) + automatic lay-up (Medium) |

Counts: 1 confirmed / 2 corrected / 2 invalidated / 0 new. No runtime probe was performed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
