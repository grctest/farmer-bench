# Executive summary

## Scale of the corpus

| Metric | Value |
|---|---|
| Entity audits (`findings-and-fixes.md`) | 698 |
| Families | 7: entity-readiness (214), agent-readiness-v6 (116), agent-extra-readiness (105), agent-environmental-readiness-v2 (75), agent-sales-readiness-v2 (72), consequences (58), testing-readiness (58) |
| Indexed finding sections | 3,752 (3,433 after removing summary/header sections) |
| Critical (clean) | 33 |
| High (clean) | 328 |
| Medium (clean) | 1,215 |
| Low (clean) | 1,546 |
| Report files in `prompt_results/` | 7,300+ |

README verdicts across the corpus: **652 Partially functional**, **81 Fully functional**,
**3 Not functional**, **2 Not verifiable**.

## What the corpus actually says

The simulation is broad and largely wired, but the audits converge on a consistent picture:

1. **Core loops exist and are exposed** for almost every entity, so the failure mode is rarely
   "nothing is implemented". It is "the mechanic exists but is not consequential, not reachable,
   or not settled through the same authority as the surrounding system".
2. **A small number of seams account for a disproportionate share of High/Critical findings.**
   The recurring symbols in Critical/High findings are `enablingTool` (observation contract),
   `ignoredArgs` (schema trust), `settledLotPriceCents` (price authority), `sell_spot`/`sell_direct`
   (sale outlets), `term_loan`/`mortgageBalanceCents` (land finance), and the zoned-harvest path
   (`applyZoneDECommit` -> `harvestZone`).
3. **There are genuine money-integrity defects**, not just polish items: repeatable cash mints
   (pollination booking deposit, custom-hire re-cashing, futures round-trip, prevented-planting
   indemnity), an inverted distress gate that makes an emergency loan unusable exactly when it is
   needed, and a financed-land path that corrupts the term-loan invariant and erases debt on sale.
4. **The corpus is honest about uncertainty.** Most reports mark runtime as not re-probed and give
   file:line evidence; a minority are thinner. The weakest reports are the pre-existing short-form
   entity reports (beneficials, certifications, competitors, contractors) that have a README but
   no separate `findings-and-fixes.md`.

## Verification performed in this pass

Ten high-impact claims (nine Critical-level, plus one Low checked because it looked
contradictory) were re-derived from current source (see
[01-verification-log.md](01-verification-log.md)). **All reproduced.** No claim checked here was
stale or wrong. One report's nuance (`F108-02`) was checked because it looked contradictory and
turned out to be precisely correct about an internal-versus-public trust boundary.

## The A+ judgement

The project does not need "700 fixes". It needs about **eight systemic changes** plus a policy
for de-duplicating authorities, after which the bulk of the Medium/Low tail becomes either
automatically resolved or a checklist rather than a redesign. The highest-leverage sequence is:

1. Freeze evidence and write an **authority registry** (one owner per datum).
2. Fix **money integrity** (once-keys, reversal-on-delete, term-loan lifecycle, NAV marks).
3. Harden **invariants and ID uniqueness** so crashes become impossible, not just unlikely.
4. Unify **settlement authority** for harvest and sale price.
5. Enforce **schema honesty** (`ignoredArgs`) and the **observation contract** (`enablingTool`).
6. Then realism, capacity, storage-quality and documentation polish.

Full rationale and gates are in [05-execution-plan.md](05-execution-plan.md).

## Limits

This pass loaded the full findings index and verified selected source paths; it did not load all
7,297 files or all 371k source lines verbatim into context. Claims marked verified are backed by
exact `file:line`; everything else is inherited from the original reports and should keep its
original evidence label.
