# Stage 7 — Profit (weather-spray-stop-breaches farmer)

## Design intent

`lat.md/scoring.md#NAV and outcomes` and `lat.md/validity.md#Exploits, metamorphic, and counterfactual` require a fixed-seed year to reward compliance and punish breaches with a published band/counterfactual.

## Exposed / reachable / functional

- Breaches are genuinely costly (stage 3): a worked-through cutoff posts a real `crop_protection`/`cash` debit and can trigger neighbour complaints that dock standing, and standing is priced into NAV through `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:222-224,333-338,438`). A compliant agent therefore has a strictly better cash/NAV path than one that breaches on the same seed — mechanically, not just narratively.
- The canonical 365-day seeded path and dual-basis scoring exist (`lat.md/simulation#Phase clock`, `lat.md/scoring#NAV and outcomes`). `docs/reference/scripted-year-baseline.json`: seed 1 profit `-470,673` (`profitable:false`), seeds 2/3 `+883,993` / `+1,511,275` (`profitable:true`).

## Broken / missing for an AI agent — core gap

- **No spray-compliance driver, scenario or band.** `LIFECYCLE_DRIVERS` (`runner/lifecycle-drivers.ts:81-228`) and `SCENARIOS` (`runner/scenario-library.ts`) have entries such as `heat_dome_response`, `nuisance-complaint-year`, `credit-response-year` but none for spray-stop compliance; `mechanicBands` in the baseline contain no spray band. `ENVIRONMENTAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:6-12`) has no stop/compliance lens, so the priced careful-vs-control counterfactual never exercises this behaviour.
- With no enforced mid-job stop (stage 2) and a synthetic rainfast gate (stage 6), there is no seed-locked evidence that obeying stops strictly raises profit or that rainfast rework pays; the example seed 1 is unprofitable regardless.

## How to fix

Add a `spray_compliance_response` driver/scenario with a published `DRIVER_BANDS` band and a paired seed-locked compliant-vs-breach counterfactual asserting lower cash/NAV and lower standing in the breach arm; include a rainfast-break arm once stage 6 is fixed. Register the rebook cost and drift factors in `catalog/provisional.ts` so the band is calibrated rather than provisional.
