# Stage 7 — Profit

A profitable fixed-seed year would show that microclimate-aware decisions move NAV. They cannot: every published fixed-seed 365-day year loses money, the shipped economics need external calibration, and there is no microclimate scenario or counterfactual to attribute any NAV change to a field profile.

## What works

- The horizon and score path are real: 4 phases × 365 days = 1460 ticks (`clock.ts:20`, `calendar.ts:4-8`), `scoreFarmRun` always returns holding and forced-liquidation NAV bases (`scoring.ts:436`), and `scripts/check-reference-year.ts` verifies the committed opening/terminal NAVs and profit cents against a fresh dispatcher run. [[lat.md/scoring#NAV and outcomes]] [[lat.md/simulation#Phase clock]]
- The deterministic drivers exist (`lifecycle-drivers.ts:33-40`: `noop_loop`, `scripted_farm_year`, `crops_only`, plus others) and can be run provider-free; no microclimate driver is among them.
- Real cash consequences exist downstream of a harvest decision: moisture discounts, dockage, drying fan costs and graded-lot sales all post to the ledger (Stages 5–6), so once a per-field mechanic reaches settlement it *would* move NAV.

## What is broken or missing for an AI agent

- **All fixed seeds lose money.** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3 with `profitable:false` and one harvested lot each. The root `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state that fixed costs and yields still need external calibration and that no profitability floor is enforced; `scripts/check-reference-year.ts` checks reproducibility, not profitability.
- **No microclimate counterfactual exists.** The driver id union has no microclimate entry (`lifecycle-drivers.ts:33-40`), no scenario seeds field profiles (the string "microclimate" appears once in all of `src/`, as a comment in `weather.ts:326`), and `FieldState` has nowhere to store them (Stage 1). There is therefore no way to show that "identical regional weather, different profiles → different NAV".
- **The strategy is cosmetic even in principle.** With profiles never passed to `fieldWeather`, with `hailRiskMultiplier` unused and with per-field drydown absent from harvest moisture, a perfect microclimate plan and a naive plan produce the same physics. The only live field differentiation is random id noise and existing soil/crop differences, which the persona does not control.
- **Runtime verdict cannot be reproduced here.** EIO failures prevent a seeded driver probe in this environment; the profit finding rests on the committed reference artifact and source inspection. No live model provider was invoked. [[lat.md/validity#Calibration and performance]]

## How to fix

- After F-01–F-08 land, add a `field_microclimate` lifecycle driver/scenario that seeds two otherwise identical fields with contrasting frost-pocket/elevation/hail/drydown profiles under one regional forecast, runs 365 days on seeds 1–3, and publishes its score band next to the scripted baseline.
- Add a counterfactual test asserting that the differentiating profile arm beats the control arm on net cash (or at minimum on graded-lot moisture/yield) and that reversing the profile assignment reverses the ordering — this is the evidence the persona's edge exists.
- Rebalance fixed draw/rent/capital or yields from external data and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; do this once the microclimate mechanic can actually reach cash, so the floor measures a playable benchmark rather than an inert tree. [[lat.md/validity#Calibration and performance]]

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `scripts/check-reference-year.ts`; `README.md:3-7`; `lifecycle-drivers.ts:33-40`; `clock.ts:20`; `calendar.ts:4-8`; `scoring.ts:436`; full-tree search found no microclimate scenario/driver. Runtime probes unavailable (EIO); see folder README.
