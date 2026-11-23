# Stage 1 — Orientation

Before converting, the agent needs to see daily solar/radiation, the capital and contract terms, and an actionable hint that field-to-energy is available. Radiation is visible (`solarMjToday` on the field view and `weather.solarMj` in the observation), and `get_enterprise_status` publishes the economics and decommission total, but the ranked opportunity list that `buildObservation` feeds to a text-only agent does not surface the energy lever until *after* a diversified seam already exists — a chicken-and-egg reachability gap confirmed by probe.

## What works

- `buildObservation` publishes today's radiation: `weatherView.solarMj` (`src/farmbench/engine/observe.ts:986-994`) is copied onto each field as `solarMjToday` (`observe.ts:1204`, field shape at `:247`). The daily value comes from `dailyWeather` (see stage 2). [[lat.md/weather#Daily weather]] [[lat.md/tools#Observations]]
- `get_enterprise_status` is phase `*`, registered at `src/farmbench/tools/registry/diversification.ts:226-268`; it returns `energyEconomics` with payback and NAV delta (`:252-261`), the live decommission liability total (`:262-263`), and each site's recorded capital/annual revenue (`:236-240`). An agent that calls this tool can read the full contract shape before acting.
- `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts`, via `visibleProfitOpportunities`) lists the energy lever: seed-1 probe returned 37 levers with `energy` at index 26, `tool: 'convert_field_to_energy'`, `requires: 'capital and a field'` (catalog at `src/farmbench/engine/profit-opportunities.ts:187-191`).
- NAV, cash and obligations are observable through the standard finance reads (`observe.ts:1972-2000`, scoring basis at `src/farmbench/engine/scoring.ts:400-460`), so an agent can in principle judge affordability. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **The observation opportunity slice hides energy until it is too late.** `visibleProfitOpportunities` sorts by relevance (`profit-opportunities.ts:529-543`), and the `energy` lever's relevance is 25 **only when `state.extendedSystems.diversified` already exists** (`:494-497`). A fresh seed-1 farm has no such seam, so energy scores 0 and falls outside `buildObservation`'s `slice(0, MAX_OBSERVED_OPPORTUNITIES)` (`observe.ts:1972-1979`, `MAX_OBSERVED_OPPORTUNITIES = 8` at `:45`). Seed-1 probe confirmed `get_observation` returned poultry/crop/… with no energy entry, while `get_profit_levers` did include it. The `diversified` counts view in observation (`:2032-2036`) only reports site counts, not terms.
- **Affordability is invisible in the opportunity data.** The lever's `requires` string is only `'capital and a field'` (`:190`), with no capital-per-acre number, even though the actual gate is 900,000–1,400,000 cents/acre against 10,000,000 cents opening cash (stage 3, F-01).
- There is no energy-specific alert in `buildObservation`; notice/alert sources are work-order and domain alerts, none about conversion feasibility or settlement timing. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Give the `energy` lever a non-zero baseline relevance whenever an affordable, uncropped field exists (extend `opportunityAvailable`/`opportunityRelevance` in `profit-opportunities.ts:377-379,494-497`), so it appears in the 8-item observation slice before conversion. Rotate or prioritise newly active domains rather than only domains already present in state.
- Echo `capitalCentsPerAcre`, `cashCents` and the resulting `enablingTool` into the lever/`get_enterprise_status` data so an agent can plan without a rejected call first.
- Add an observation alert naming `convert_field_to_energy` and `settle_energy_contracts` with their prerequisites when a field has `energyUse === undefined`.

## Evidence

Source-verified: `observe.ts:247,986-994,1204,1972-1979,2032-2036`; `profit-opportunities.ts:187-191,377-379,494-497,529-543`; `diversification.ts:226-268`; `scoring.ts:400-460`. Seed-1 dispatcher probe: `get_observation` opportunities omitted `energy`; `get_profit_levers` listed it at index 26. Runtime probe available this run (F-10); no EIO. Wiki: [[lat.md/tool-catalog#Observation and memory]], [[lat.md/tools#Observations]].
