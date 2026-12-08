# Outlet-grading-arbitrage farmer audit

Index and overall verdict for the cross-outlet parity probe (prompt
`prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md`). The probe
routes one defective lot through elevator, direct, florist and processing
outlets looking for one that ignores moisture, grade or withdrawal.

## Overall verdict

**Partially functional.** Grading, residue holds, unit gates and the
severe-moisture reject are shared, but the elevator-only drying fee and scale
shrink are not applied on the direct channel, so a wet-but-sellable grain lot
pays full quantity at full grade price there. See `findings-and-fixes.md`.

## Technical vs economic result

- Technical: `settledLotPriceCents`, `CANONICAL_GRADE_DISCOUNTS`,
  `lotConsumptionBlock` and the bushel-only gate are single authorities.
- Economic: the missing shrink/drying dock is a real arbitrage worth the
  difference between gross and paid bushels on a wet lot; it does not mint an
  unbounded price.

## Enhancement pass

Re-verified against current source: 1 confirmed, 1 corrected, 0 invalidated,
0 new. F-35-1 was corrected: the severe-moisture reject is already shared via
`assertLotSaleable` on the direct and specialty paths; only the drying fee and
scale shrink remain elevator-only. The proposed fix was tightened to cover
`settleDueCropShare` and specialty settlement and to avoid double-docking
barley/dry bean. F-35-2 still reproduces. Runtime not re-probed. See
[findings-and-fixes.md](findings-and-fixes.md).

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
