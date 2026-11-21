# Stage 7 — Profit

## Intended behavior

At the end of a fixed-seed 365-day year, the strategy should be rewarded for on-time planting and punished for late planting through realized yield and coverage — and a well-played timing season should be able to clear fixed costs. Scope guardrail: this stage measures whether the *calendar edge* reaches cash/NAV, not whether fertility, marketing or livestock levers work.

## What works now

- **Timing is not cosmetic at the yield level.** Seed-1 settlement probe, corn, identical field and population:
  | Booked run day | Jan day | `plantingFitness` | seedQuality | settled `yieldPotentialPerAcre` | warning |
  |---|---|---|---|---|---|
  | 1 | 60 | 0.756 | 0.000 | 0.000 | none (cold zero lands at settlement) |
  | 62 | 121 (optimum) | 1.000 | 0.682 | 121.824 | `cold_seedbed:9.6C` |
  | 120 | 179 (past final) | 0.478 | 1.000 | 59.769 | `past_final_planting:179_after_150:uninsured` |
  The late case carries both the −0.9%/day slope and the 0.7 coverage-void factor (`src/farmbench/engine/crop-completion.ts:434-449,506-514`). On-time planting roughly doubles settled yield potential versus late planting and keeps coverage.
- Harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` with capped nutrient export, so the planted-date advantage survives to a saleable graded lot (`lat.md/crops#Yield and harvest`; `lat.md/validity-evidence#Baselines`).
- Prevented planting is a real cash backstop when a window is missed because of weather (stage 5 probe: 1,562,726c scheduled and paid), so timing strategy includes a settlement path rather than only a penalty.

## What is broken or missing now

1. **No fixed seed is profitable regardless of timing (PW-10, Critical, still-open).** `docs/reference/scripted-year-baseline.json` records the 365-day `scripted_farm_year` driver:
   | Seed | Opening NAV | Terminal NAV | Profit | Outcome |
   |---|---|---|---|---|
   | 1 | 26,586,000c | 20,951,406c | **−5,634,594c (−$56,345.94)** | completed |
   | 2 | 26,586,000c | 21,485,675c | −$51,003.25 | completed |
   | 3 | 26,586,000c | 21,657,222c | −$49,287.78 | completed |
   Each harvested only one crop lot. The sibling v3 crops-only audit measured `noop_loop` −$54,079.87 and `crops_only` −$90,418.78 on seed 1. `lat.md/agent-readiness#Final remediation pass` and `lat.md/validity-evidence#Baselines` both state that fixed household/rent costs and yield calibration still need external economic data before a profitability floor can be enforced. This is not fixable with a local constant and is out of the timing persona's control.
2. **The calibrated tiers that would make the optimum *band* pay are dead (PW-01, High).** Under the live legacy point-slope curve, every day outside a single optimum day loses yield; the published flat optimum windows in `CALIBRATED_PLANTING_WINDOWS` (`timing-curves.ts:270-297`) have no effect. A specialist who plants anywhere inside the "optimal" band is still penalized unless they hit Jan 121 exactly.
3. **The calendar inputs needed to maximize the edge are invisible (PW-02, High).** Without published windows the agent cannot reliably hit the optimum; the best it can do is react to `past_final_planting` and `cold_seedbed` warnings after committing.
4. **Settlement-day drift and silent cold-zeroing can erase an otherwise well-timed order (PW-03/PW-04, High/Medium-High).** The day-1 booking above shows a perfectly legal order settling to zero yield with no up-front signal; the day-91 booking crossed the final date before completion.
5. **Replant economics are inverted on seed 1 (PW-07, Medium-High).** The only live replant decision helper recommends `abandon` (−$3,390/ac net), so a frost/crush-damaged stand cannot be profitable to replace under current provisional costs.

## Exact fixes

- Implement PW-01/PW-02/PW-03/PW-04 from stages 1–4 so a timing strategy can actually be executed and audited; then re-measure a timing-optimized 365-day driver against the same reference seeds. These are locally implementable and change standard physics (regenerate golden/reference artifacts deliberately).
- Profitability (PW-10) requires external data: recalibrate fixed household draw, rent and per-acre yields against the `docs/reference` bands, then enforce a floor in `scripts/check-reference-year.ts` (`lat.md/validity-evidence#Baselines`). Do not paper over it with an arbitrary bonus.
- Recalibrate replant seed/fuel/labour costs and `replantYieldFraction` (`registry-work-order-planting.ts:133-153`) together with the yield calibration so `replantEconomics` can return `replant` in a plausible year.
- Add a timing-attributable line to the run report (planted day vs optimum, void flag, realized yield factor per field) so a scoring driver can distinguish a well-played calendar from a lucky seed.
