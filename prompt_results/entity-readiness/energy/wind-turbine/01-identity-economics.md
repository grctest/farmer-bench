# Stage 1 - Identity and economics

> **Audit context.** Seed `1`, ruleset `realism_v1`, `standard` opening, 365 days / 1,460
> ticks, one `wind` site on `F-001`. Runtime not re-probed; no tests or check chain run.

## Scope

Does the `wind` technology exist as a bounded, catalog-backed energy site whose identity and
economics are exposed to an agent from state rather than caller labels?

## Trace

| Layer | Exact source symbol | Detail | Evidence class |
|---|---|---|---|
| Identity | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES` (L79) | `['solar','wind']`; `EnergyTechnology` union; `isEnergyTechnology` narrows | source-verified |
| Economics | `#ENERGY_ECONOMICS` (L83-91) | `wind: { capitalCentsPerAcre: 1_400_000, annualRevenueCentsPerAcre: 160_000 }` | source-verified |
| Meter profile | `#ENERGY_METER_PROFILES` (L94-102) | `wind: { capacityKwPerAcre: 6, performanceRatio: 0.35 }` | source-verified |
| Record bound | `#MAX_ENERGY_SITES` (L257) | `20`; enforced by `#convertFieldToEnergy` (L706) and `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` (L266) | source-verified |
| Persisted state | `#EnergySite` (L218-235), `#DiversifiedEnterprisesState` (L249-253) on `ExtendedSystemsState.diversified` (L329-333) | per-site capital, annual revenue, decommission, capacity, PR, settlement stamps | source-verified |
| Public tool (status) | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` entry `get_enterprise_status` (L422-559) | `markets` domain, phase `*` | source-verified |
| Public tool (power) | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` entry `get_power_status` (L976) | `operations` domain, phase `*` | source-verified |
| Registration | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (spread at L195); `#TOOL_BY_NAME` throws on a duplicate (L908-912) | exactly one entry per name | source-verified |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` (L1054-1088) | diversification entries declare no `available`/`prerequisite`, so phase is the only gate | source-verified |
| Handler readout | `get_enterprise_status` invoke (L430-557) | publishes `diversified`, `energyEconomics`, `energyWeather`, `energySiteStatus`, `decommissionLiabilityCents`, offerings | source-verified |
| Invariant | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (calls `assertDiversifiedState` at L147) | caps and meter bounds | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (diversified counts L4590-4596); `observe-views.ts` energy export slice (L1790-1801) | counts, not per-site economics | source-verified |
| Ledger | `convertFieldToEnergy` posts `energy-capital:<lifecycle>` and `decommission-book:<lifecycle>` once keys (L757-784) | cash/equipment and losses/payable pairs | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed - exactly one registry entry | **Pass** | `TOOL_BY_NAME` duplicate guard (`registry.ts` L908-912); single entries at `diversification.ts` L422 and `operations.ts` L976 |
| Exposed - correct phase/domain | **Pass** | `markets` / `*`; `operations` / `*` |
| Exposed - provider-visible, no placeholder | **Pass** | entries are ordinary `OrderedToolDefinition`s; no `placeholder: true` |
| Exposed - schema admits handler actions/args | **Pass (status)** | `get_enterprise_status` reads no args; `get_power_status` accepts optional `generatedKwh` (`schemaWithExtraArgs`, L982-984) |
| Reachable - phase/domain/opening prerequisites | **Pass** | phase `*`; no prerequisite domain; works on the standard opening with no energy site (returns counts and economics) |
| Executed - real handler | **Pass** | handler body in `diversification.ts` L430-557; `get_power_status` in `operations.ts` L985-1040 |
| Effective - state-derived values | **Pass with caveat** | site rows read `state.structures` condition and persisted site fields; `energyWeather` reads `weatherForRunDay` from `energyWeatherSeedForState`. The `energyEconomics` block is advisory catalog math (`energyPaybackYears(technology)`, `energyNavDeltaCentsPerAcre`) and is not the metered result |
| Observable - economics disclosed | **Partial** | status publishes per-site condition, capacity, PR, floor share, export share, due day, enabling tool; it does not publish last settled kWh/condition or a prospective season multiplier (WI-NAV-CAPACITY) |
| Settled/durable - invariant bounds records | **Pass** | `assertDiversifiedState` bounds cap, capacity ≤ 10,000 kW, PR ≤ 1, multiplier ≤ 2, condition factor ≤ 1 |
| Repeatable/economical | **Partial** | identity works every year; economics are negative in one season (stage 10) |

## Arithmetic (source-derived)

- Nameplate annual energy per acre: `6 kW × 0.35 × 8760 h = 18,396 kWh`.
- Metered cash at tariff 8¢ and multiplier `m` (above the floor):
  `18,396 × m × 8 = 147,168 × m` cents, split 50/50 between on-farm contract and export.
- Published annual revenue implies `m = 160,000 / 147,168 ≈ 1.09` (season mean wind ≈ 6.5 m/s
  under `windResourceMultiplier`), while the daily-wind generator has a mean near
  4 m/s (`2 + 3·E[u] + gust share`), giving `m ≈ 0.6–0.75`.
- Advisory payback is `1,400,000 / 160,000 = 8.75` years; metered payback at `m = 0.68` is
  `1,400,000 / (18,396 × 0.68 × 8) ≈ 14.0` years.

These are formulas over published constants, not a run: the exact season mean depends on the
seed and regime.

## Findings

- WI-NAV-CAPACITY (Low) - economics readout is advisory and lacks last-settled detail.
- WI-CUBIC (Medium) - published revenue is not derived from the metered physics.
- WI-PROVISIONAL-UNREGISTERED (Low) - these economics carry no provisional-register row.
