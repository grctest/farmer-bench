# Harvest-logistics farmer audit (V33)

Persona: harvest-operations coordinator whose edge is logistics (grain-cart
assignment, custom crews in non-overlapping windows, straw fate). Scope: the
harvest-coordination tech tree over a 365-day season through the public tools.

## Fixed evidence setup

- seed: `42`
- rulesetId: current ruleset (repo default; not re-probed)
- opening scenario: `standard diversified farm`
- horizon: `365` days
- runtime: **not re-probed** (no dispatcher probe authorized)

## Verdict

**Overall: Partially functional.** (Enhanced: Partially functional -> Partially functional, unchanged. Enhancement pass: confirmed 5, corrected 1, invalidated 0, new 0.)

- Technical: **Partially functional.** Crew booking is wired into hand-harvest
  gating and posts cash; cart starvation and straw fate are advisory records with
  no production/settlement caller.
- Economic: **Not verifiable.** No fixed-seed 365-day run.

## Stage index

| Stage | Document | Summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Reads + `manage_harvest status` |
| 2 Grain carts | [stage-2-grain-carts.md](stage-2-grain-carts.md) | Alert-only starvation |
| 3 Custom crews | [stage-3-custom-crews.md](stage-3-custom-crews.md) | Priced booking, gates hand harvest |
| 4 Standing effects | [stage-4-standing.md](stage-4-standing.md) | Reputation paths |
| 5 Straw fate | [stage-5-straw-fate.md](stage-5-straw-fate.md) | Stored, unconsumed |
| 6 Cost settlement | [stage-6-cost-settlement.md](stage-6-cost-settlement.md) | Immediate vs scheduled |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Economics unproved |

Findings: [findings-and-fixes.md](findings-and-fixes.md) ·
Method: [verification.md](verification.md)

## Counts

- Critical 0, High 2, Medium 3, Low 1.

Enhancement pass (source re-verification, runtime not re-probed): H1, H2,
M1-M3 re-confirmed; L1 scope corrected (year-blindness also affects the
hand-harvest gate and the horizon end). No new finding met the evidence bar.
Tally unchanged.
