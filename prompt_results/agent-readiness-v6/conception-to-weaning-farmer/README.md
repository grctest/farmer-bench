# The conception-to-weaning farmer

Calf-crop maximiser: conception probability, dystocia risk, colostrum windows
and neonatal care into weaned, saleable head.

## Overall verdict

**Partially functional.**

- **Technical result:** Breeding, Night gestation/birth, dystocia, colostrum and
  neonatal mortality are wired in source. The mortality engine is live
  (`dailyMortality` + `colostrumMortalityInputs`); `mortalityCheck` is an
  uncalled compatibility shim. Calving due-day is published as a forecast.
  Caller `gestationDays`/`sireBirthWeightKg` are accepted but ignored.
- **Economic result:** **Not established.** No dispatcher probe; runtime is not
  re-probed. Profitability of a calf-heavy herd is not provable from source.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source) |
| 2 Conception | [stage-2-conception.md](stage-2-conception.md) | Partially functional |
| 3 Gestation | [stage-3-gestation.md](stage-3-gestation.md) | Fully functional (source) |
| 4 Calving | [stage-4-calving.md](stage-4-calving.md) | Partially functional |
| 5 Neonatal | [stage-5-neonatal.md](stage-5-neonatal.md) | Fully functional (source) |
| 6 Weaning and sale gates | [stage-6-weaning-sale-gates.md](stage-6-weaning-sale-gates.md) | Fully functional (source) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): Low C-01, C-02, C-05;
Medium NEW-01 (assisted birth ignores the litter curve).

## Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional** (technical
partial, economics not established). Re-verified counts: 3 confirmed /
0 corrected / 0 invalidated / 1 new. Severity counts now 0 Critical / 0 High /
1 Medium / 3 Low. Stage-5's "valued through NAV" line was corrected: colostrum
has no NAV valuation.
