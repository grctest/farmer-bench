# 1. Orientation

## Scope

`get_field_status`, `get_zone_detail`, `get_climate`, `get_advice`, `get_value_of_information`, `get_observation`; check the agent can see field/zone truth, information freshness, sensor coverage, trial confidence and the next enabling tool without hidden-state leakage.

Evidence class: **source-verified** (current tree, 2026-12-28). Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year` (2-field corn/soybean, 365 days / 1,460 ticks). See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_observation` (`observe`, action `get`, phase `*`, read) | `observeToolEntries` order 0; `providerVisibleTools` includes it; generated read schema | `buildObservation` read-only | none | none | full `Observation` (info slice, field/zone alerts) | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (line 328); `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Exposed | `get_field_status` (`observe`, action `get_field_status`, phase `*`, read) | `observabilityToolEntries` order 1.5; read-only allowlist keeps field ids + paging | pure read | none | none | per-field soil/stand/zone/prescription, `sensor` scope, water budget, irrigation window | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (line 504) | source-verified |
| Exposed | `get_zone_detail` (`observe`, action `get_zone_detail`, phase `*`, read) | order 1.6; requires `zoneId` | pure read | none | none | zone soil/stand/prescription/pest/disease/progress + pending-test handling | none | `src/farmbench/tools/registry/observability.ts#getZoneDetail` (line 1268) | source-verified |
| Exposed | `get_climate` (`climate`, action `get_regime`, phase `*`, read) | `advancedSystemsToolEntries`, order 114 | pure read | weather system persists regime | none | active regime, bounded history, catalog definition | none | `src/farmbench/tools/registry/advanced-systems.ts#climateTool` (line 3007) | source-verified |
| Exposed | `get_advice` (`observe`, action `get_advice`, phase `*`, **readOnly:false**) | `infoAdviceToolEntries` order 54; hand-written closed schema with all aliases | free advisory read, or paid `adviceSource` + `adviceObservation`; writes `adviceReads`/`pendingAdviceRequests`/`adviceRequestKeys` | `advanceAdviceNight` resolves delayed signals | `infoNotExpired` shared freshness; `MAX_ADVICE_READS` = 16 eviction | returns sources, covered-by-subscription flags, advice alerts, stale-read code | paid visits debit `professional_fees`, credit `cash` | `src/farmbench/engine/info-network.ts#adviceObservation` (432); `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (271) | source-verified |
| Exposed | `get_value_of_information` (`observe`, action `get_value_of_information`, phase `*`, read) | `infoValueToolEntries` order 85.5 | pure read; descriptive only | reads persisted trials/sensors/subscriptions | none | portfolio counts, trial estimates, forecast calibration, pricing | none | `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` (line 79) | source-verified |
| Reachable | all six reads | no phase lock (phase `*`), no domain prerequisite; `availableToolsForState` only filters on `isAgentAdmitted` / phase / sparse prerequisite | — | — | — | — | — | `src/farmbench/tools/registry.ts#availableToolsForState` (1092) | source-verified |
| Executed | dispatcher pipeline | `normalizeToolArgKeys` → `validateToolArgs` closes schema → `invokeToolCore`; read-only tools use `aliasExpandedSchema` | handlers run | — | — | `toolStatusForCode` `ok` |  |
| Effective / Observable | field truth | `get_field_status` publishes `soilWaterMm`, `soil.nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, `organicMatterPct`, `waterFilledPoreSpace` directly (lines ~624–660) | n/a | n/a | n/a | exact soil chemistry is disclosed for free | n/a | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Recoverable | pending precision-grid test | `get_field_status` returns `prescriptionsPending` and hides pending prescriptions; `get_zone_detail` returns `SOIL_TEST_PENDING` with `availableAt` | n/a | n/a | pending test read is withheld | explicit pending flag + enabling hint | n/a | `observability.ts` lines 550–587, 1335–1390, 1496–1504 | source-verified |

## Trace

- **Discovery / enabling tools.** The orientation reads are registered without a prerequisite, so an agent can always discover the farm. `get_advice` advertises every source's `coveredBySubscription`, `costCents`, `lagDays` and `ownerHours`, and after a paid read names the enabling tool `get_advice` for stale/expired reads (`info-state.ts#adviceAlerts`).
- **Information freshness.** Advice reads use `infoDate`/`addInfoDays`/`infoNotExpired`; `get_advice` returns `STALE_ADVICE` and `get_observation` exposes `adviceReadExpiry` (`expiring`/`expired`). Imagery freshness is surfaced per field and in `get_imagery_status`; strip-trial progress/confidence is in `get_value_of_information` and `get_trial_results`.
- **Sensor coverage.** `get_field_status` adds a `sensor` scope note (`sensorScopeNote`) and `get_observation`'s `info.sensorCoverage` publishes `installedCount`, `marketNoiseMultiplier`, `weatherNoiseMultiplier` and up to 8 installed sensors. Scouting precision falls when field sensors cover the field (`sensorNoiseMultiplier`).
- **Hidden-state leakage.** The observation `info` slice is marked `ADVISORY_PROJECTION_BASIS` with `settlementInput: false`; `adviceObservation` never publishes the hidden `truth`; advice error bands use published parameters only. **However**, `get_field_status` publishes the exact underlying soil chemistry and water (see finding PA6-02), which is the very truth the paid soil test, nutrient/moisture scouting and imagery are priced to reveal.

## Stage verdict

**Partially functional.**

- Exposed / Reachable / Executed: yes for all six reads.
- Observable / Recoverable: yes for freshness, sensor coverage and pending soil tests.
- **Effective fails** for information value: free field status leaks exact soil truth (PA6-02), and `get_value_of_information` provides no value arithmetic (PA6-06).
- Settled / Durable: reads are pure; no ledger/NAV effect.
- Repeatable: reads are idempotent and can be called every phase/day.

### Related findings

- **PA6-02** (High): free field status publishes exact soil chemistry and water.
- **PA6-06** (Medium): `get_value_of_information` is descriptive only.
- **F08-02** (High): observation fidelity is advisory and not priced into settlement.
