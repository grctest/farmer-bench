# Storage → drying → sale-grade seam

Narrow three-entity seam: a wet harvested lot enters a bin, aeration and drying
rewrite its moisture and grade, and every sale outlet must read that same
persisted truth.

- Seed: **42**, ruleset: **current**, opening scenario: **standard diversified farm**, horizon: **365 days**.
- Runtime: **not re-probed**.

## Overall verdict

**Partially functional.**

- Technical support: **Partially functional.** Bin mixing, Night decay, drying
  and the main grain outlets all derive grade/moisture from persisted lot state.
  But `settle_specialty_contract` prices from the raw `lot.grade` and never
  applies `effectiveGradeForLot` or the hold/quarantine gate, so the claimed
  single grade gate is not single (F1).
- Economic result: **Exploitable via F1** (a heating / high-mycotoxin lot can
  settle at a better grade through the specialty outlet). Not quantified at
  runtime.

## Files

| File | Stage |
|---|---|
| [stage-01-bin-truth.md](stage-01-bin-truth.md) | Bin truth |
| [stage-02-storage-decay.md](stage-02-storage-decay.md) | Storage decay |
| [stage-03-drying-authority.md](stage-03-drying-authority.md) | Drying authority |
| [stage-04-single-grade-gate.md](stage-04-single-grade-gate.md) | Single grade gate |
| [stage-05-settlement.md](stage-05-settlement.md) | Settlement |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Evidence, limits, queries |

## Finding counts

Critical 0 · High 1 · Medium 0 · Low 2 (see [findings-and-fixes.md](findings-and-fixes.md)).

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (F1 keeps High).

Counts: confirmed 1 · corrected 1 · invalidated 1 · new 1.

- F2 is **invalidated**: `dryingFeePaidCents` now has a live reader that credits it against the
  elevator drying fee (`src/farmbench/tools/registry/logistics.ts:1601-1618`).
- F1 is **corrected in scope**: the specialty outlet already docks DON/bruise/severe moisture via
  `settledLotPriceCents` (`engine/market-sale-paths.ts:474-594`), but it still skips the
  hold/quarantine gate and the bin-heating/chilling ceilings, so the single-gate claim still fails.
- F3 is **confirmed** at `storage.ts:1042` and `:1194` (the same pattern also appears at `:646`).
- NEW-01 (Low): the dryer fuel tank is checked but never consumed, and `NO_DRYER_FUEL` names
  `refuel_generator`, which cannot refill the dryer.

Current counts after the pass: Critical 0 · High 1 · Medium 0 · Low 2 (F3, NEW-01).
