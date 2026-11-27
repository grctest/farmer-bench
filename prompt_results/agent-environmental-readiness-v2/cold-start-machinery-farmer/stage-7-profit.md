# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward cold readiness and punish ignored freeze risk?

## Design intent

`README.md` and `lat.md/validity-evidence` define fixed-seed reference outcomes; the prompt asks whether failures are cosmetic.

## What works

- Ignored cold has real balance-sheet effects: cold-soak reduces machine `condition` and `resaleValueCents` (`machinery-system.ts:1101-1109`), and machine resale feeds `scoring.ts#collectRawSums` (`:385-386`), so NAV falls. Breakdowns pause work orders (`:261-274`) and cost downtime/parts, while refuel posts fuel cost.
- `get_machinery_status` exposes `fullConditionValueCents` and `conditionAtResaleCents` (`tools/registry/machinery.ts:291-298`), so an agent can compare condition/resale outcomes.

## What is broken / missing

- No fixed-seed cold-readiness driver or scenario exists; `src/farmbench/runner/scripted.ts` has no cold/fuel-grade step and `docs/reference/scripted-year-baseline.json` has no cold mechanic scenario. Seed 1 is −470,673 c.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES` (`:6-12`) has no cold/wear lens, so there is no careful-vs-neglect NAV counterfactual for the fleet.
- Because the breakdown path is gated on fieldwork (stage 4), a fixed-seed year with no cold fieldwork may show zero cold-start failures even with summer fuel — the strategy cannot be proven consequential on that seed.

## How to fix

- Add a `cold_year` driver that forces winter work windows (or traffic override) and compares winter-fuel/lay-up vs summer-fuel arms on seeds 1-3; publish profit in the reference artifact.
- Add a `cold_start` NAV lens varying machine condition/resale with and without mitigation and assert careful > control.
- Make the nightly cold-soak path (which is unconditional for tanked machines) the primary scored consequence so every seed feels the freeze.
