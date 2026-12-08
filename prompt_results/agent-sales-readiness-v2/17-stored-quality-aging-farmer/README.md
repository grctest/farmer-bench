# Stored-quality-aging farmer audit

Lens: nightly storability loss regrades grain and drying should recover sale price.
Entity: grain storage / reconditioning → sale settlement.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The nightly storage-quality writer and the
  drying regrade are wired into real code and the sale grade gate reads the persisted lot
  grade, but the storage clock is only stamped for a narrow set of lots, so most stored grain
  never enters the aging loop.
- **Economic result: Partially functional.** Drying can move a `high moisture` lot to
  `US No. 1/2/3` and the elevator quote uses that grade. Nightly grade decay is real for lots
  that carry a storability record (wet barley, oilseeds, specialty crops) but not for ordinary
  dry grain.

No dispatcher probe was run (the brief forbids running the harness), so every claim below is
source-derived, not runtime-probed.

## Enhancement pass

- **Verdict:** original verdict Partially functional -> enhanced verdict Partially functional
  (unchanged; the core findings reproduce at current source).
- **Counts:** 4 confirmed / 1 corrected / 0 invalidated / 1 new.
- F17-1 stays High but its scope was corrected ("never age" -> never enters the storage-days
  ladder; the market pass still shrinks and can regrade ordinary grain) and its fix now covers
  a quantity-writer collision. NEW-01 records the double shrink on storability-carrying
  grain/oilseed lots. See [findings-and-fixes.md](findings-and-fixes.md) and
  [verification.md](verification.md).

## Stage documents

| Stage | File | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial |
| 2 Nightly aging | [stage-2-nightly-aging.md](stage-2-nightly-aging.md) | Functional (for recorded lots) |
| 3 Grade after days | [stage-3-grade-after-days.md](stage-3-grade-after-days.md) | Functional |
| 4 Drying recovery | [stage-4-drying-recovery.md](stage-4-drying-recovery.md) | Functional |
| 5 Tool exposure | [stage-5-tool-exposure.md](stage-5-tool-exposure.md) | Functional |
| 6 Settlement coupling | [stage-6-settlement-coupling.md](stage-6-settlement-coupling.md) | Functional |
| 7 Timing payoff | [stage-7-timing-payoff.md](stage-7-timing-payoff.md) | Not verifiable (no probe) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Partial |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings
- [verification.md](verification.md) — evidence classes, queries, limits
