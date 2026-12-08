# Dryland / water-limited stress farmer

Environmental stress audit: water rights, well capacity, frost gates and
drainage as the binding constraints rather than capital or labor.

## Verdict

**Partially functional** (source-verified, runtime not re-probed).

The water-rights, irrigation-scheduling, drainage, power, frost/winterisation and
insurance machinery named by the prompt is present and wired to live callers.
The main drift is the yield-stress claim: `yield.ts#waterStress` is an advisory
alias with no production caller, and `soil.ts#waterStress` is a soil-depletion
read rather than a yield multiplier; the live yield effect is
`etDeficitYieldFactor`. Whether a dryland year is economically survivable cannot
be determined without running the simulation, so that question is
**Not verifiable** here.

- Technical result: constraints are perceivable and enforceable in source.
- Economic result: not re-probed; no dryland profit path was measured.

## Enhancement pass

Verdict: `Partially functional -> Partially functional` (unchanged).

Counts: confirmed 2 · corrected 1 · invalidated 0 · new 0. WLF-01 and WLF-03
reproduce at their citations; WLF-02's consumer list was completed with
`engine/agronomy.ts:1942`. All claims remain source-verified; dryland
survivability stays Needs-runtime (no run authorized).

## Documents

| File | Area |
| --- | --- |
| [stage-rights-sensing.md](stage-rights-sensing.md) | Water rights, feasibility, well capacity, sensing tools |
| [stage-irrigation-scheduling.md](stage-irrigation-scheduling.md) | Irrigation volume/energy/stage weights, VRI, fertigation, frost arms |
| [stage-drainage-power-frost.md](stage-drainage-power-frost.md) | Tile drainage, utilities/power, frost and winterisation |
| [stage-yield-insurance-profit.md](stage-yield-insurance-profit.md) | Water stress vs ET deficit, insurance, survivability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regressions |
| [verification.md](verification.md) | What was verified, what was not, queries, fixed setup |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days, runtime **not re-probed**.
