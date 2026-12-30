# 1. Orientation

## Header

- **Seed:** `1`, fixed-seed public-dispatcher probe executed (`probes/probe-18-orientation.ts`).
- **Ruleset:** `realism_v1`. **Opening:** canonical `standard`. **Horizon:** 365 days / 1,460 ticks.
- **Evidence classes:** `source-verified`; `source-derived arithmetic`; `runtime-probed` (seed `1`).

## Scope

`get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, `get_profit_levers`: verify published offerings, current sites/digesters, policy prerequisites, capital needs, and decommissioning liabilities before investing.

## Evidence matrix

| Gate | Tool / action | Schema & registration | Availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_enterprise_status` (order 136, `markets`, `*`) | fallback keys `["action"]`; one registry entry; no required args | always available (phase `*`, no `available`/`prerequisite`); `isAgentAdmitted` true | `diversificationToolEntries[...].invoke`; read-only over `state` | none (read) | reads `extendedSystems.diversified` (events/energySites/digesters), `state.structures`, `state.livestock`, `state.inventory`; no mutation | returns offerings, `energyEconomics`, `energySiteStatus`, `digesterStatus`, `decommissionLiabilityCents`, `standalonePowerSurplus` (advisory only) | none (read) | `diversificationToolEntries`; `get_enterprise_status`; `diversifiedObservationBlock` | source-verified |
| Exposed | `get_non_crop_insurance` (order 32, `insurance`, `*`) | generated fallback; one entry | always available | reads `programsState.applications` via `findNonCropPolicy`; read-only | none | reads decoded `noncrop_policy:` applications; `policyActive` gate | returns policy, premium, payout quote, `policyActive`, `sumInsuredCents` | none | `insuranceToolEntries`; `get_non_crop_insurance`; `policyActive` | source-verified |
| Exposed | `get_upcoming_obligations` (order 26.5, `finance`, `*`) | hand schema `horizonDays`/`horizon_days`, optional, integer 1..365 | always available | `financeToolEntries[...].invoke` → `upcomingObligationItems` | none | reads `obligations`, `scheduled`, `termLoans`, premiums, lease rent, wages, property tax | N-day payable wall (default 30) | none (read) | `financeToolEntries`; `upcomingObligationItems` | source-verified |
| Exposed | `get_nav_breakdown` (order 6.6, `observe`, `*`) | paging cursor/limit ≤25 | always available | `observabilityToolEntries[...].invoke` → `computeDetailedNav` + `forcedLiquidationBreakdown` | none | reads structures/inventory/obligations/etc. | holding + forced bases, reconciled buckets, memo-only rows | none (read); includes `obligations` (`accounts_payable` → decommission) and `structures` (energy/digester) | `observabilityToolEntries`; `computeDetailedNav`; `computeNav` | source-verified |
| Exposed | `get_power_status` (order 80, `operations`, `*`) | `schemaWithExtraArgs` (`generatedKwh`) | always available | `operationsToolEntries[...].invoke` | none | reads `extendedSystems.power`, `automationAssets` | grid/generator/fuel, `exportQuote` (`powerExportQuoteCents`), `enablingTool` | none | `operationsToolEntries`; `powerExportQuoteCents` | source-verified |
| Exposed | `get_profit_levers` (order 151.5, `finance`, `*`) | hand schema `focus` | always available | `profitLeversToolEntries[...].invoke` → `visibleValidatedProfitOpportunities` | none | reads `state` only | returns relevant levers with prerequisite tool names; optional advisory crop band | none (read) | `profitLeversToolEntries`; `PROFIT_OPPORTUNITIES`; `opportunityAvailabilityReport` | source-verified |
| Reachable | orientation data present at opening | — | n/a | `buildStartingState` (cash 10,000,000c, line 5,000,000c, field F-001, 60 layer heads, no diversified/digester/power seams) | n/a | `extendedSystems.diversified` absent → defaults `{events:[],energySites:[],digesters:[]}`; power seam absent → `powerAvailable() === true` | `get_enterprise_status` returns full catalogue + `digesterStatus` headShortfall 40 | n/a | `scenario.ts#buildStartingState` | source-verified |
| Effective | pre-investment liability disclosure | — | — | — | — | — | **partial:** `navDeltaCentsPerAcre` is net of decommission/resale but components are not itemized; `get_upcoming_obligations` omits `accounts_payable` (F18-08) | — | `get_enterprise_status`; `upcomingObligationItems` | source-verified |
| Observable | recovery hints | — | — | — | — | — | `digesterStatus.enablingTool` (`buy_livestock` / `settle_biogas_revenue`), `energySiteStatus.enablingTool` (`settle_energy_contracts`), `standalonePowerSurplus.creditTool` (`sell_power_export`) | — | `get_enterprise_status` | source-verified |

## Complete trace

`invokeTool` (`src/farmbench/runner/dispatcher.ts:961`) → `invokeToolDispatch` (phase/availability → `validateToolArgs` → `normalizeToolArgKeys` → `tool.invoke`) → for `get_enterprise_status` the handler at `src/farmbench/tools/registry/diversification.ts:136` composes:

- `state.extendedSystems.diversified` (defaults when absent);
- `diversifiedObservationBlock(state)` (counts, relevance);
- `ENERGY_ECONOMICS[technology]` + `energyPaybackYears(technology, site, condition)` + `energyNavDeltaCentsPerAcre(technology)` for `solar` and `wind`;
- `energySiteStatus[]` with `condition`, `capacityKw`, `performanceRatio`, `conditionFactor`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay` (365), `lastSettledYearIndex`, `decommissionLiabilityCents`, `enablingTool`;
- `digesterStatus` with `herdHead`, `requiredHead` (100), `headShortfall`, `gateMet`, `flatRevenue` (`BIOGAS_REVENUE_IS_FLAT`), `annualRevenueCents`, `settlementDueDay` 365, `lastSettledYearIndex`, `digestateLots`;
- `standalonePowerSurplus` explicitly labelled `advisory: true` with `creditTool: 'sell_power_export'` (matches `creditStandalonePowerSurplus` having no live caller; only `creditPowerExportMeter` is called by `settleEnergyContracts`);
- `decommissionLiabilityCents` via `diversifiedDecommissionLiabilityCents`;
- `offerings: AGRITOURISM_OFFERINGS`.

`get_nav_breakdown` calls `computeDetailedNav`/`forcedLiquidationBreakdown`; `structures` includes energy/digester structures created by `convertFieldToEnergy`/`buildDigester`; `obligations` includes `accounts_payable` (the decommission credit posted at construction). `get_upcoming_obligations` does not include `accounts_payable`, so the decommission liability has no deadline row (see F18-08).

## Probe evidence (seed `1`, `probes/probe-18-orientation.ts`)

- Opening state: day 1, year 0, evening; cash 10,000,000 c; operating line 5,000,000 c; field `F-001` 40 acres; herd 60 head; 6 structures; 10 machines; `extendedSystems.diversified` and `.power` absent.
- `availableToolsForState` listed all 17 diversification/power/ancillary/exit tools plus the six orientation reads.
- `get_enterprise_status` → `OK`: `energyEconomics.solar = {capitalCentsPerAcre 900000, annualRevenueCentsPerAcre 120000, paybackYears 7.5, navDeltaCentsPerAcre -330000}`, `wind = {… 1400000, 160000, 8.75, -540000}`; `digesterStatus = {herdHead 60, requiredHead 100, gateMet false, enablingTool 'buy_livestock'}`; `decommissionLiabilityCents 0`; `offerings` keys `u_pick`/`farm_tours`/`school_visits`/`harvest_dinner`.
- `get_non_crop_insurance` → `UNKNOWN_POLICY` (no policy on the opening state); `get_upcoming_obligations` → `OK` (1 item, no `accounts_payable` row); `get_nav_breakdown` → `OK` keys include `basis`, `holding`, `forced`, `components`, `memoOnly`, `reconciliation`; `get_power_status` → `OK` with `exportQuote`; `get_profit_levers` → `OK` with `agritourism`/`energy`/`digester`/`custom_work`/`land_enterprise` levers naming their tools and prerequisites.

## Stage result

- Evidence class: `source-verified` + `runtime-probed` (seed `1`).
- Exposed: **yes** (six unique registrations, correct phases/domains).
- Reachable: **yes** — every read is admitted, phase `*`, and needs no state prerequisite.
- Effective: **partial** — pre-investment decommission/resale split is only netted (F18-08).
- Observable/recoverable: **yes** except the liability wall gap above.
- Outcome: **orientation tools present, coherent and runtime-reachable.**

