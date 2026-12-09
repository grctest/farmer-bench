# Findings and fixes — solar radiation generation

Ranked by severity. Evidence class in brackets. Seed 42 / standard diversified
farm / 365 days; runtime not re-probed.

Enhancement pass (re-verified against current `src/farmbench`): Enhanced counts:
High 2, Medium 0, Low 3. Dispositions: confirmed 3, corrected 1, invalidated 0, new 1.

## H1 [High] Settlement pays a full 365-day season on any day, then locks the year

- Evidence: source-verified. `src/farmbench/tools/registry/diversification.ts:269-284` sums `ENERGY_SETTLEMENT_DAYS = 365` days regardless of `state.clock.day`; `src/farmbench/engine/diversified-enterprises.ts:774-796` computes the season total and `879-899` stamps `lastSettledYearIndex`.
- Why: an agent that calls `settle_energy_contracts` on day 1 receives a full year of metered revenue for weather it has not lived through, and the once-per-year guard then prevents a legitimate later settlement. This rewards early clicking and makes the year's radiation path irrelevant to timing.
- Exact fix: settle only days elapsed in the current year. Pass `state.clock.day` and have the tool sum `energySeasonSolarMjTotal(state.clock.day, ...)` (or pro-rate), or gate the tool to `ENERGY_SETTLEMENT_DAYS` (a settlement due day) and refuse earlier calls with a `SETTLEMENT_NOT_DUE` code.
- Positive regression: call on day 1 → refused (or pays only day-1 irradiation); call at the due day → pays the full measured season exactly once.
- Negative regression: two calls in the same year still return `ALREADY_SETTLED` and never double-post cash.

Re-verified: the tool has no clock-day gate (`diversification.ts:268-284`), `ENERGY_SETTLEMENT_DAYS = 365` (`diversified-enterprises.ts:281`), and the once-key is `lastSettledYearIndex` (`:774-776, 879-899`). (source-verified)

## H2 [High] Payback and the profit read are decoupled from metered output

- Evidence: source-verified. `energyPaybackYears` (`src/farmbench/engine/diversified-enterprises.ts:379-382`) divides by the flat `ENERGY_ECONOMICS` constant; `get_enterprise_status` exposes only `solarMjToday` (`src/farmbench/tools/registry/diversification.ts:464-476`).
- Why: realised revenue depends on `seasonSolarMj`, capacity factor and structure condition (`diversified-enterprises.ts:809-839`), none of which feed the published payback; the agent also cannot see season-to-date sunlight to judge a radiation year.
- Exact fix: compute payback from expected metered revenue (`energyKwhForDay(seasonTotal, capacityKw, PR) * buyCents * (1-exportShare)`) and surface `seasonToDateSolarMj` plus a year-over-year delta in `energyWeather`.
- Positive regression: a low-radiation season raises reported payback above the flat 7.5 years; a high one lowers it.
- Negative regression: a site at condition 0 reports infinite/blocked payback, not a healthy one.

Re-verified: `energyPaybackYears` unchanged at `:379-382`; `energyWeather` still only `day`, `solarMjToday`, `windMs` (`diversification.ts:464-476`). (source-verified)

Improved fix: the proposed revenue formula misses two real cash channels - the contracted floor (`max(floor, contractedKwh * buyCents)`, `diversified-enterprises.ts:824-838`) and the export half settled separately at the export tariff (`:820, 867, 907-909`; 50% export share at `:284`). Payback should use `max(floor, contractedKwh*buy) + exportKwh*exportTariff`, scaled by condition. Also, the metered basis is already persisted (`lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`, `:892-897`) - surface those instead of only adding a new season-to-date number.

## M1 [Medium -> Low] Contracted floor insulates low-radiation years

- Evidence: source-verified. `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`diversified-enterprises.ts:108`) applied at `824-838`.
- Why: revenue never falls below 40% of the contract constant, so the "punish low-radiation years" edge is dampened and an agent may see identical revenue across a range of weak years.
- Exact fix: keep the floor but expose `meteredVsFloor` in settlement data so the agent knows when the floor, not sunlight, set the payment; or lower the floor for merchant (non-contracted) capacity.
- Positive regression: a very low-radiation year returns revenue equal to the floor and reports `floorBinding: true`.
- Negative regression: a normal year reports `floorBinding: false` and metered revenue.

Re-verified: floor at `:108` and `:824-828`. (source-verified)

Corrected number: the floor is `annualRevenueCents * 0.4 * contractedShare` (`:824-828`), and `contractedShare` is about 0.5 because `ENERGY_GRID_EXPORT_SHARE = 0.5` (`:284, 820-823`) - so the guaranteed payment is about 20% of the contract constant, not 40%. The settlement payload does not report `floorBinding` (`:910-922`), which is the real observation gap. Severity lowered: the floor is published economics and the metered figure is still returned.

## L1 [Low] NAV delta per acre uses the flat revenue constant

- Evidence: source-verified. `energyNavDeltaCentsPerAcre` adds `annualRevenueCentsPerAcre` (`diversified-enterprises.ts:384-400`).
- Why: the displayed NAV delta overstates/understates real value because it uses the contract constant rather than the metered stream and ignores condition.
- Exact fix: derive the revenue term from the same metered basis used by settlement, scaled by `energyCapacityFactor(structure.condition)`.
- Positive regression: a degraded structure shows a smaller (or negative) NAV delta.
- Negative regression: a healthy site's delta stays within the resale + one-year revenue bound.

Re-verified: `:384-400` unchanged; the function takes only `technology`, so it cannot read a structure's condition. (source-verified)

Fix assessment: Needs improvement - add a condition argument (default 100) and keep the decommission liability (already subtracted at `:391-398`) exactly once; do not add it again when switching to the metered basis.

## New findings (enhancement pass)

### NEW-01 (Low) Settlement persists the metered basis but the status view hides it
- Evidence: `settleEnergyContracts` writes `lastSettledSolarMjTotal`, `lastSettledKwhGenerated` and `lastSettledConditionFactor` on each site (`src/farmbench/engine/diversified-enterprises.ts:892-897`), but `energySiteStatus` publishes only `lastSettledYearIndex` and `lastSettledWindMultiplier` (`src/farmbench/tools/registry/diversification.ts:477-504`).
- Evidence class: source-verified.
- Why: the agent cannot audit what the last settlement was actually based on, so it cannot tell whether the floor or the meter set the payment, or compare a year's radiation with its revenue.
- Fix: add `lastSettledSolarMjTotal`, `lastSettledKwhGenerated` and `lastSettledConditionFactor` to `energySiteStatus`, and a `floorBinding` flag from settlement.
- Positive regression scenario: after one settlement the status view shows the same solar total and kWh that the settlement returned.
- Negative regression scenario: an unsettled site reports `null` for each new field and keeps the existing shape.

## Enhancement pass summary

| ID | Disposition | Severity | Evidence |
|---|---|---|---|
| H1 | Confirmed | High | source-verified (`diversification.ts:268-284`; `diversified-enterprises.ts:281,774-796,879-899`) |
| H2 | Confirmed (fix improved) | High | source-verified (`diversified-enterprises.ts:379-382`; `diversification.ts:464-476`) |
| M1 | Corrected (Medium -> Low; floor is ~20% of constant, not 40%) | Low | source-verified (`diversified-enterprises.ts:108,284,820-838`) |
| L1 | Confirmed (fix needs improvement) | Low | source-verified (`diversified-enterprises.ts:384-400`) |
| NEW-01 | New - metered basis hidden from status | Low | source-verified (`diversified-enterprises.ts:892-897`; `diversification.ts:477-504`) |

Counts: confirmed 3, corrected 1, invalidated 0, new 1. No runtime probe was run; the fixed-seed revenue comparison across radiation years remains unproven at runtime (runtime not re-probed).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H1 | High | OPEN | No clock gate: `settle_energy_contracts` sums all `ENERGY_SETTLEMENT_DAYS = 365` (`diversification.ts:268-284`; `diversified-enterprises.ts:281`) then stamps `lastSettledYearIndex` (`:774-776,879-899`). Cross-report #4 still lists solar idempotency open. |
| H2 | High | OPEN | `energyPaybackYears` still divides the flat `ENERGY_ECONOMICS` constant (`diversified-enterprises.ts:379-382`), and `energyWeather` still exposes only day, solarMjToday and windMs (`diversification.ts:464-476`). |
| M1 | Low | BY-DESIGN | The contracted floor is published economics (`diversified-enterprises.ts:108,824-838`); the guaranteed share is about 20% because contractedShare is about 0.5 (`:284,820-823`). The real gap, no `floorBinding` in the payload (`:910-922`), is carried by NEW-01. |
| L1 | Low | OPEN | `energyNavDeltaCentsPerAcre` still adds the flat `annualRevenueCentsPerAcre` and takes no structure condition (`diversified-enterprises.ts:384-400`). |
| NEW-01 | Low | OPEN | `energySiteStatus` still publishes only `lastSettledYearIndex` and `lastSettledWindMultiplier` (`diversification.ts:477-504`) although the metered basis is persisted (`diversified-enterprises.ts:892-897`); no `floorBinding` flag. |

Counts: 5 dispositioned - 0 fixed, 0 duplicate, 1 by-design, 0 deferred, 4 open, 0 needs-runtime.
<!-- closure-pass:end -->
