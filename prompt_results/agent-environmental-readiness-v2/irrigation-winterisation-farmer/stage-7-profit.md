# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward timely close-out and punish neglect, or is winterisation cosmetic?

## What works

- Timely close-out avoids a real $650/field cash debit: `winterisedYearIndex`/`winterisedDay` persist, `burstPipeOutcome` returns `failed: false` when winterised, and no `burstRepairs` record is posted (`agronomy-field-weather.ts:178-199`; `agronomy.ts:1267-1286`). The charge reaches cash and NAV through the reconciled ledger.
- The cost is observable (`observation.winterisation.burstCostEstimateCents`), so the agent can price the decision.

## What is broken / missing for an agent

- **No winterisation counterfactual or driver.** `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) has no winterisation lens; `scenario-library.ts`/`lifecycle-drivers.ts` have no winterisation driver; `runner/scripted.ts` never irrigates or winterises, so the baseline does not even include the $650 charge.
- Seed 1 is unprofitable (−470,673 cents in `docs/reference/scripted-year-baseline.json`), so saving at most `irrigated_fields × $650` is a rounding error against the structural loss (F-50-05).
- Because the physical gate is dead (stage 6), neglect costs only a flat fee and cannot lose an irrigation season's crop, which would be the genuinely consequential outcome.

## How to fix

Add a `winterisation_response` driver with timely-close-out vs neglected arms on seed 1, make the scripted driver irrigate so the charge is regression-locked, and assert `timelyNav > neglectedNav` by exactly `fields × 65,000` cents (plus any crop loss once the physical gate is wired). Publish the band in the reference artifact.

**Docs:** `lat.md/scoring.md#NAV and outcomes`, `lat.md/runner-scripts#Lifecycle drivers`, `lat.md/agent-readiness.md#Environmental-effect prompts`.
