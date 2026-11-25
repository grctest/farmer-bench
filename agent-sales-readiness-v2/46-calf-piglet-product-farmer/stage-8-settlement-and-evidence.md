# Stage 8 — Settlement and evidence

A fixed-seed 365-day artifact exists and is profitability-checked in both directions, but it exercises no young-stock product sale. There is also a small doc-vs-artifact drift in the published profit figures.

## What works

- `docs/reference/scripted-year-baseline.json` publishes a 365-day `scripted_farm_year` result for seeds 1/2/3: profit −470,673¢ / +883,993¢ / +1,511,275¢, `profitable:false/true/true`, one harvested crop lot each; `scripts/check-reference-year.ts` verifies NAVs, lot counts, hashes and the published profitability flags against recomputed profit ([[lat.md/validity-evidence#Baselines]]).
- The JSON now includes a `mechanicScenarios` array with per-tool-code counterfactuals (e.g. `livestock_cull_auction`, `machinery_resale_auction`), so individual sale mechanics have committed evidence even though the main year does not.
- Four-phase/1460-tick clock and dual-basis scoring remain intact (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/simulation#Phase clock]]).

## What is broken or missing for an AI agent

- **No young-stock sale in the reference year.** The scripted driver's only product sale is `sell_product {product:'eggs'}` (`src/farmbench/runner/scripted.ts:740`); there is no `beef-calf`, `pork` or `piglet` invocation, so the artifact cannot evidence this persona's edge.
- **Doc drift.** `README.md:3` and `lat.md/validity-evidence.md:11` quote seed profits −478,835 / +945,707 / +1,469,650, which no longer match the committed JSON (−470,673 / +883,993 / +1,511,275). An agent reading prose will mis-state the baseline.
- The `mechanicScenarios` entries do not include a young-stock product sale, so there is no published counterfactual for calf/piglet cash or NAV.

## How to fix

- Add a `youngstock_product_sale` mechanic scenario that buys a beef-calf cohort, advances past standstill, calls `process_livestock` then `sell_product`, and publishes cash, inventory-book delta, reputation delta and NAV.
- Reconcile `README.md:3` and [[lat.md/validity-evidence#Baselines]] prose with the committed JSON, and have `scripts/check-reference-year.ts` keep the bidirectional `profitable` flag check authoritative.
- Add a piglet arm to the scenario once F-01 lands and assert both species settle cash from the engine quote.

## Evidence

Source-verified artifact: `docs/reference/scripted-year-baseline.json` attempts and `mechanicScenarios`; `src/farmbench/runner/scripted.ts:740`; `README.md:3`; `lat.md/validity-evidence.md:11`. Runtime probe unavailable (F-09).
