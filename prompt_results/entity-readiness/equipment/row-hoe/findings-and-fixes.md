# Findings and fixes: `row_hoe`

No Critical or High finding is established from source. Runtime is not re-probed.

## RH-01 - Closed canopy is penalised, not refused (Medium)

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

## RH-02 - Row-spacing misalignment only nudges injury (Medium)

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

## RH-03 - Non-row hoe refusal happens at completion (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/application-constraints.ts:923-930`;
  `src/farmbench/engine/crop-operations.ts:1673-1690`.
- **Why it matters:** the order is executed and penalised (seedbank up, +0.15 spray damage)
  rather than being refused at activation; an agent discovers the mistake after spending.
- **Fix:** run `weedToolDecision` in `machineCapabilityVerdict` at activation.
- **Positive regression:** row crop -> activation OK.
- **Negative regression:** broadcast crop + hoe -> `HOE_NON_ROW_CROP` before any hours burn.

## RH-04 - Cold-season wear is 8x warm, not 2x (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery.ts:180-181`;
  `src/farmbench/engine/machinery-system.ts:449-451`.
- **Why it matters:** winter wear is far above the documented figure.
- **Fix:** use 2, or apply as `1 + COLD_WEAR_MULTIPLIER` / rename; add a pinning test.
- **Positive regression:** freezing wear == 2 x base.
- **Negative regression:** in-season stays 0.5 x.

## RH-05 - No six-exposure cap; automatic lay-up bypasses request (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts:2574-2582`, `:2405`.
- **Why it matters:** documented cap and tool intent are not the authority.
- **Fix:** cap at six exposures and gate automatic lay-up on `layUpRequested`.
- **Positive regression:** seventh freeze night -> notice only.
- **Negative regression:** requested lay-up posts one 8,500c line.

## Not reproduced (caveat stale, no finding)

The prompt's WEED-01 caveat ("no persisted herbicide-resistance change") does not hold in
current source: `src/farmbench/engine/crop-operations.ts:1632-1641` computes and persists a
`weedResistance` stamp on the field at `:1688`/`:1707`. Recorded as resolved, not a defect.
