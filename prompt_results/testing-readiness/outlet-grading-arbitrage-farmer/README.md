# Outlet-grading-arbitrage farmer audit

Index and overall verdict for the cross-outlet parity probe (prompt
`prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md`). The probe
routes one defective lot through elevator, direct, florist and processing
outlets looking for one that ignores moisture, grade or withdrawal.

## Overall verdict

**Partially functional.** Grading, residue holds and unit gates are shared, but
the elevator-only moisture machinery (severe-moisture reject, drying fee, scale
shrink) is not applied on the direct channel, so a wet grain lot pays full
quantity and full grade price there. See `findings-and-fixes.md`.

## Technical vs economic result

- Technical: `settledLotPriceCents`, `CANONICAL_GRADE_DISCOUNTS`,
  `lotConsumptionBlock` and the bushel-only gate are single authorities.
- Economic: the missing shrink/drying dock is a real arbitrage worth the
  difference between gross and paid bushels on a wet lot; it does not mint an
  unbounded price.

## Stage index

| File | Outlet parity path | Gate outcome |
| --- | --- | --- |
| `stage-grade-authority.md` | one grade table | Effective |
| `stage-moisture-shrink.md` | moisture / shrink parity | **Gap (Medium)** |
| `stage-withdrawal-parity.md` | residue / withdrawal holds | Effective |
| `stage-unit-integrity.md` | unit mismatch | Effective |
| `stage-no-arbitrage.md` | best price from economics | **Gap (Medium)** |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime "not re-probed": no dispatcher probe authorized, no model
provider invoked. Evidence is source-verified unless marked otherwise.
