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
