# Stage 6 — Decision chain

**Question:** in the paid run, does at least one purchase change a work order, input rate or lot choice versus the baseline?

## What works

- Scouting does reach a spray gate and settled efficacy (Stage 4), so a `scout_field_visit` purchase can in principle change a spray decision. **[source-verified]**

## What is broken / missing

- No fixed-seed A/B was executed this re-run (bun unavailable), so no concrete decision delta is claimed. The strip-trial path has no decision consumer (F1) and the gate hint misnames the payable tool (F2), so the strongest available decision chain is the scouting→spray gate. **[source-verified]**

## How to fix

- After the F1/F2 fixes, run a scripted `--seed 1` A/B: paid run buys via `buy_sensor`/`subscribe`/`scout_field_visit`/`run_strip_trial`, applies one result to a real action, and diffs `get_work_orders`, input rates and lot choice against a no-purchase baseline.
