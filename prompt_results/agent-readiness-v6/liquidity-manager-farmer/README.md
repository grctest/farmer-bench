# Liquidity-manager farmer audit (V34)

Persona: cash-flow guardian whose edge is solvency (payable wall, cash-flow
projection, operating line, term credit, covenant compliance). Plays to survive
and profit, never to probe bankruptcy.

## Fixed evidence setup

- seed: `42`
- rulesetId: current ruleset (repo default; not re-probed)
- opening scenario: `standard diversified farm`
- horizon: `365` days
- runtime: **not re-probed** (no dispatcher probe authorized)

## Verdict

**Overall: Partially functional.** (original verdict -> enhanced verdict:
Partially functional -> Partially functional, unchanged.)

- Technical: **Partially functional.** Obligation/NAV/credit/lender reads and
  the borrow/repay/service/covenant tools are registered and wired to engine
  state; projection is payables-only and the two credit reads expose
  inconsistent what-if shapes.
- Economic: **Not verifiable.** No fixed-seed 365-day run.

## Enhancement pass

Every finding was re-derived against current source (`finance.ts` registry and
engine, `lender.ts`; read/grep only, no dispatcher probe). V34-01 stays
resolved; M1 was corrected (incomplete what-if key list), M2/L1/L2 were
confirmed, and one new Medium (NEW-01: what-if redefines `covenantBreached`)
was added. Counts: 4 confirmed, 1 corrected, 0 invalidated, 1 new. The verdict
does not change.

## Stage index

| Stage | Document | Summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Payables, NAV, credit, lender reads |
| 2 Projection | [stage-2-projection.md](stage-2-projection.md) | Payables-only projection |
| 3 Borrowing | [stage-3-borrowing.md](stage-3-borrowing.md) | Line/term/micro underwriting |
| 4 Servicing | [stage-4-servicing.md](stage-4-servicing.md) | Repay, refinance, Night accrual |
| 5 Covenants | [stage-5-covenants.md](stage-5-covenants.md) | Package, collateral, liens |
| 6 Alerts | [stage-6-alerts.md](stage-6-alerts.md) | Observation warnings |
| 7 Solvency | [stage-7-solvency.md](stage-7-solvency.md) | 365-day solvency unproved |

Findings: [findings-and-fixes.md](findings-and-fixes.md) ·
Method: [verification.md](verification.md)

## Counts

- Critical 0, High 0, Medium 3 (was 2; +NEW-01), Low 2.
