# Findings and fixes — solar radiation generation

Ranked by severity. Evidence class in brackets. Seed 42 / standard diversified
farm / 365 days; runtime not re-probed.

## H1 [High] Settlement pays a full 365-day season on any day, then locks the year

- Evidence: source-verified. `src/farmbench/tools/registry/diversification.ts:269-284` sums `ENERGY_SETTLEMENT_DAYS = 365` days regardless of `state.clock.day`; `src/farmbench/engine/diversified-enterprises.ts:774-796` computes the season total and `879-899` stamps `lastSettledYearIndex`.
- Why: an agent that calls `settle_energy_contracts` on day 1 receives a full year of metered revenue for weather it has not lived through, and the once-per-year guard then prevents a legitimate later settlement. This rewards early clicking and makes the year's radiation path irrelevant to timing.
- Exact fix: settle only days elapsed in the current year. Pass `state.clock.day` and have the tool sum `energySeasonSolarMjTotal(state.clock.day, ...)` (or pro-rate), or gate the tool to `ENERGY_SETTLEMENT_DAYS` (a settlement due day) and refuse earlier calls with a `SETTLEMENT_NOT_DUE` code.
- Positive regression: call on day 1 → refused (or pays only day-1 irradiation); call at the due day → pays the full measured season exactly once.
- Negative regression: two calls in the same year still return `ALREADY_SETTLED` and never double-post cash.

## H2 [High] Payback and the profit read are decoupled from metered output

- Evidence: source-verified. `energyPaybackYears` (`src/farmbench/engine/diversified-enterprises.ts:379-382`) divides by the flat `ENERGY_ECONOMICS` constant; `get_enterprise_status` exposes only `solarMjToday` (`src/farmbench/tools/registry/diversification.ts:464-476`).
- Why: realised revenue depends on `seasonSolarMj`, capacity factor and structure condition (`diversified-enterprises.ts:809-839`), none of which feed the published payback; the agent also cannot see season-to-date sunlight to judge a radiation year.
- Exact fix: compute payback from expected metered revenue (`energyKwhForDay(seasonTotal, capacityKw, PR) * buyCents * (1-exportShare)`) and surface `seasonToDateSolarMj` plus a year-over-year delta in `energyWeather`.
- Positive regression: a low-radiation season raises reported payback above the flat 7.5 years; a high one lowers it.
- Negative regression: a site at condition 0 reports infinite/blocked payback, not a healthy one.

## M1 [Medium] Contracted floor insulates low-radiation years

- Evidence: source-verified. `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`diversified-enterprises.ts:108`) applied at `824-838`.
- Why: revenue never falls below 40% of the contract constant, so the "punish low-radiation years" edge is dampened and an agent may see identical revenue across a range of weak years.
- Exact fix: keep the floor but expose `meteredVsFloor` in settlement data so the agent knows when the floor, not sunlight, set the payment; or lower the floor for merchant (non-contracted) capacity.
- Positive regression: a very low-radiation year returns revenue equal to the floor and reports `floorBinding: true`.
- Negative regression: a normal year reports `floorBinding: false` and metered revenue.

## L1 [Low] NAV delta per acre uses the flat revenue constant

- Evidence: source-verified. `energyNavDeltaCentsPerAcre` adds `annualRevenueCentsPerAcre` (`diversified-enterprises.ts:384-400`).
- Why: the displayed NAV delta overstates/understates real value because it uses the contract constant rather than the metered stream and ignores condition.
- Exact fix: derive the revenue term from the same metered basis used by settlement, scaled by `energyCapacityFactor(structure.condition)`.
- Positive regression: a degraded structure shows a smaller (or negative) NAV delta.
- Negative regression: a healthy site's delta stays within the resale + one-year revenue bound.
