# Stage 7 — Profit

**Verdict: Heat is consequential; the read used for planning is not.**

## Design intent

A fixed-seed 365-day year should reward heat mitigation through gains, milk and calves.

## What works

- [source-verified] Intake factors change gain/yield, `mitigateThermalLoad` changes mortality, and conception probability changes calf counts — all settled in the nightly tick.
- [committed-artifact] `runner/lifecycle-drivers-environmental.ts` registers a heat-load herd lens in the environmental driver matrix.

## What is broken or missing for the agent

- [source-verified] An agent planning from `get_herd_status` (H1) can under-buy cooling under a heat regime; the resulting losses are real but attributed to a signal the tool never showed.
- [source-verified] Beef/dairy shelter inconsistency (M3) means the same barn buys different protection by species.

## How to fix

- Unify herd weather and shelter relief, then assert a mitigated-vs-unmitigated profit delta in the lens.

## Renewal (current source)

Stage is functionally consequential — intake, mitigation and conception all settle — and herd weather is now unified. The remaining profit attribution gaps are species-limited shelter recovery (F2) and the split intake computation (F3); no measured mitigated-vs-unmitigated NAV band is published.
