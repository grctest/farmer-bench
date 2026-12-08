# Entity audit: `row_hoe` ("Row hoe", T1 weeder)

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard diversified
farm", horizon `365` days. Runtime is **not re-probed**.

## Overall verdict: Partially functional -> Partially functional (unchanged after the enhancement pass)

The hoe is a distinct catalog implement, acquirable and leasable, binds as a mounted
`weed` implement, and a completed weed pass really reduces the persisted weed seedbank and
books timing/skill injury. The original report said canopy closure and tight row spacing
were penalised, not refused, and that the non-row refusal happened only at completion; the
enhancement pass found that current activation now refuses all three (`CANOPY_CLOSED`,
`ROW_SPACING_MISMATCH`, `HOE_NON_ROW_CROP`, `registry-work-order-activation.ts:845-905`).
What remains partial: row spacing is still read only from zone metadata with no hoe-width
fit check, and the six-exposure cold cap is still absent (re-graded High in RH-05).

## Technical vs economic result
- **Technical support: Partial.**
- **Economic viability: Not established** (no 365-day reconciliation run).

## Enhancement pass (2026-12-08)

Re-verified every finding against current source: **1 confirmed / 2 corrected / 2 invalidated / 0 new**. RH-01 and RH-03 are invalidated by activation-time gates; RH-02 is corrected (the `<0.3 m` refusal now exists); RH-05 is re-graded Low -> High to match the same defect graded High in the 150/300 hp tractor reports. Cross-report collisions: RH-05's cap fix is the same `applyMachineColdExposure` change proposed by RC150-01, RC300-01 and S2-F05, and its lay-up gate is the same `applyMachineLayUp` change as RC150-02/RC300-02 - apply each once, not per report. Runtime was not re-probed. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Files
- [stage-01-03-identity-acquisition.md](stage-01-03-identity-acquisition.md)
- [stage-04-06-conditions-settings-operation.md](stage-04-06-conditions-settings-operation.md)
- [stage-07-09-wear-repair-layup.md](stage-07-09-wear-repair-layup.md)
- [stage-10-13-enterprise-resale-failures.md](stage-10-13-enterprise-resale-failures.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
