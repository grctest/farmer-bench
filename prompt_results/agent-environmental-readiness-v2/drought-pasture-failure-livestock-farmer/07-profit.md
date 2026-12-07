# Stage 7 — Profit

Does a fixed-seed 365-day year reward drought preparation and aid and punish
neglect through mortality, or is it cosmetic?

## What works

- Drought is consequential: pasture withers (0.1x), water need rises 1.5x, reserves drain, condition drops and mortality settles head loss. A prepared herd that holds reserves and files aid survives better than a neglected one.
- Aid pays real cash (receivables then a scheduled grant) and is capped, so it is a bridge, not a windfall.

## What is broken or missing

- The aid bridge is unreachable in a regime-only drought, and the status/notice readouts under-report drought need, so an agent that relies on what it is shown may under-prepare.
- Because `droughtSeverityForState` is 0 in a regime-only drought, pond curtailment, well-capacity discount and apiary desiccation are all disabled even though pasture and herd water demand are drought-scaled, so some drought costs are inconsistent.

## How to fix

Unify the drought authority (F-H1), extend aid to regime drought (F-H2), and use the drought-aware water need in readouts (F-M2, F-M3); then re-baseline a fixed-seed reference year. See findings and fixes.
