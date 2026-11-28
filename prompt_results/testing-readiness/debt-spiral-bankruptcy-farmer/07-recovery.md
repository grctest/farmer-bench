# 07 — Recovery after repayment

**Docs:** `lat.md/finance.md#Obligations, tax, and bankruptcy`. **Source:** `engine/finance/lending-night.ts:174-185`, `engine/credit.ts:525-543`, `engine/lender.ts#covenantRemedy`, `engine/scoring.ts:1422-1440`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Repay operating line → covenant clears | `covenantRemedy` + restored metrics clear the breach | guarded |
| One solvent Night after three insolvent days | `insolventDays` recomputed to 0 (`lending-night.ts:178-179`) | guarded |
| Cash back above −200000 | `negativeCashDays` recomputed to 0 (`:174-177`) | guarded |
| Continue the run after recovery | no terminal flag remains once `bankruptcyReason` returns null | guarded |

## Caveat

Counter decay is evaluated on Night settlement, so a mid-day repayment does not clear the terminal counters until the next Night pass. This is consistent with the documented Night-driven failure model, not a defect.

## Verdict

**HELD.** The prior "no visible recovery decay, recovery may be impossible" finding is **now fixed**. A seeded post-repayment continuation run was not executed (no `bun`); source evidence is unambiguous.
