# 01 — Orientation

## Scope

Trace `get_herd_status`, `manage_dairy action=get_dairy_status`, `milk_test` and
`get_observation`: are lactation, components, SCC, tank temperature, cooler state,
withdrawals, holds and next actions visible from state rather than hidden truth?

## Stage verdict

**Fully functional (source-verified), with two Low observability drifts.** All
quality fields a milk specialist needs are reachable from the public read surface;
one cooling-capacity readout bypasses the effective-cooler authority (MC-08) and the
component-test timestamp is never written (MC-11).

## Evidence matrix

| Gate | Public surface | Registration → availability | Handler / engine | Persisted state | Evidence |
|---|---|---|---|---|---|
| Exposed | `get_herd_status` | `foundationToolEntries` (`registry/foundation.ts`), phase `*`, no prerequisite gate | `invokeE2('get_herd_status')` → `herdStatus` | read-only | source-verified |
| Exposed | `manage_dairy action=get_dairy_status` | `animalCareToolEntries` (`registry/animal-care.ts`), order 94.5, phase `M/A/E`, no prerequisite gate | `manage_dairy` handler (`animal-care.ts`) | read-only | source-verified |
| Exposed | `milk_test` | `observabilityToolEntries` (`registry/observability.ts`), order 81.5, phase `*` | `milkTest` → `dairyPerCow` | read-only | source-verified |
| Exposed | `get_observation` | `observeToolEntries`, phase `*` | `buildObservation` (`observe.ts`) → `observe-views.ts` `parlourCrew`/`qualityDetail` | read-only | source-verified |
| Effective | lactation visible | `herdStatus` reads `herd.lactationDay`; `HerdObservation` `lactationDay` | `advanceHerdForTick` writes `lactationDay` | `herd.lactationDay` | source-verified |
| Effective | components visible | `herdStatus` `milkFatPct`/`milkProteinPct`; `HerdObservation.milk` | `deriveMilkComponents` in tick | `herd.milkFatPct`, `herd.milkProteinPct` | source-verified |
| Effective | SCC/mastitis visible | `herdStatus` `scc`/`mastitis`; `milk_test` `bulkScc`; observation `parlourCrew[].scc` | tick + `runHealthDiagnostic kind=scc` | `herd.scc`, `herd.mastitis` | source-verified |
| Effective | tank/cooler visible | `get_dairy_status` `tankTempC`, `cooler`, `requiredCapacityCPerTick`, `holdsTarget`, `dumpShare`; `get_herd_status` `dairy` block; observation `dairy.dumpShare` | `bulkTankObservation`, `coolerForHerdWithTank` | `herd.tankTempC`, `herd.cooler`, `herd.tankMachineId` | source-verified |
| Effective | withdrawal/hold visible | `get_herd_status` `withdrawal` + `withdrawalClocks`; `get_dairy_status` `withdrawalTicksRemaining`, `milkHoldActive/UntilTick/RemainingTicks`, `antibioticScreenPositive` | `checkLivestockSaleAllowed`, `milkHoldStatus` | `herd.treatments`, `herd.milkHoldUntilTick`, `herd.antibioticScreenPositive` | source-verified |
| Observable | next actions | `get_herd_status` alerts (`withdrawal`, `dry_off` via `enterpriseAlerts`); `get_dairy_status` conditional `enablingTool`; observation `parlourCrew[].enablingTool` | `observe-alerts.ts`, `animal-care.ts` | derived | source-verified |

## Trace detail

- **`get_herd_status`** (`src/farmbench/tools/registry/foundation.ts#herdStatus`)
  emits `lactationDay`, `scc`, `mastitis`, `milkFatPct`, `milkProteinPct`,
  `tankTempC`, `withdrawal` (ticks/blocked/cause), `withdrawalClocks`, plus a
  `dairy` sub-object with `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`,
  `dumpShare` and `rationBasis`. `detail=herd|cohort|individual` is paginated at 25.
- **`manage_dairy action=get_dairy_status`**
  (`src/farmbench/tools/registry/animal-care.ts`, order 94.5) emits
  `tankMachineId`, `tankTempC`, `cooler`, `ambientC`, `requiredCapacityCPerTick`,
  `holdsTarget`, `dumpShare`, milk-hold fields, `antibioticScreenPositive`,
  `milkingsPerDay`, `missedMilkings`, `milkingsToday`, `lastMilkDay`, `scc`,
  `mastitis`, `withdrawalTicksRemaining`, `parlorQualified` and a validated
  `enablingTool`. It uses `bulkTankObservation([herd])` (the single temperature
  authority) and `coolerForHerdWithTank`.
- **`milk_test`** (`src/farmbench/tools/registry/observability.ts#milkTest`)
  reports `bulkScc`, `milkFatPct`, `milkProteinPct`, `residueScreen` and, when a
  per-head table exists, `dairyPerCow` `tankLbDay`/`dumpedLbDay` and paginated cows.
- **`get_observation`** publishes `parlourCrew` (milkings due/done/missed,
  `tankTempC`, `scc`, `withdrawalTicks`, `qualifiedCrew`, `enablingTool`) through
  `observe-views.ts#buildObservation` and `quality.dairy[].sccScore`.
- **Where the counts come from:** `herd.productUnits` (held milk lb), `herd.scc`
  and `herd.mastitis` are written every tick in
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `tankTempC` and
  cooler capacity are persisted by `dairyTankTick`/`service_cooler`/`cool_tank`.

## Gaps

- **MC-08 (Low):** `get_herd_status` and `get_observation` report
  `coolerCapacityCPerTick` from `herd.cooler?.capacityCPerTick ?? 0` directly, so
  an unbound herd with the default cooler reads `0` where the tick uses `1.5`, and
  a bound tank's condition/thermostat attenuation is hidden. `get_dairy_status`
  reports the effective capacity — the two readouts can disagree.
- **MC-11 (Low):** `herd.componentTestYearIndex`/`componentTestDay` are never
  written by any handler, yet the observation publishes `milk.testedYearIndex` /
  `testedDay` and claims "present only once tested"; the fat/protein values are
  actually tick-derived.

## Post-remediation (2026-12-31)

- **MC-08 — fixed:** `herdStatus` and the observation dairy block both read
  `coolerForHerdWithTank`, so an unbound cooler reports the default `1.5` and a
  bound tank reports its effective capacity.
- **MC-11 — fixed:** `run_herd_diagnostic kind=scc` stamps
  `componentTestYearIndex`/`componentTestDay`; the observation exposes them in
  `milk.testedYearIndex`/`testedDay`. Covered by the v6 regression suite.
- **MC-14 — fixed:** `milk_test` now carries `prerequisite: 'livestock'` and a
  dairy-herd `available` predicate.
