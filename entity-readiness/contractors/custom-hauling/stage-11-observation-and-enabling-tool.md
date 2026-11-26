# Stage 11 — Observation and the next enabling tool

**Stage verdict: Partially functional.** The eight-week quotes, booked share, remaining crew-days, score and external-labour flag are all observable through tools or `buildObservation`. The booked week/field/locked cost are only partially surfaced, recorded-only status is never disclosed, and no alert names the delivery-path enabling tool (CH-04, CH-13). Evidence labels: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| Eight-week quotes disclosed | Observable | `get_machinery_status` `machinery.ts:206–233`; `get_contractor_market` :856–869 | source-verified | Pass |
| Booked share / remaining crew-days disclosed | Observable | `contractorWeekQuote` fields `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct` :229–256; `get_machinery_status` adjusted :214–231 | source-verified | Pass |
| Booked week and field disclosed | Observable | Response data `startDay`, `weekIndex`, `fieldId` :1174, :1181, :1170; `observe-views.ts#contractor` exposes only `dueDay` and id :2376–2381 (no field/service) | source-verified | Partial (CH-13) |
| Locked cost disclosed | Observable | Response `lockedCostCents` :1180; observation `amountCents` :2380; cancellation response :1498 | source-verified | Pass |
| Service is recorded-only disclosed | Observable | Not present in tool descriptions :892–893, observation :2372–2384, notices `coop-system.ts:417–511`, or opportunities `profit-opportunities.ts:296–301` | source-verified | **Fail (CH-04)** |
| External labour allowed disclosed | Observable | `observe.ts#buildObservation` `allowExternalLabor` :1749; `crewHint` :1751 | source-verified | Pass |
| Standing surfaced for planning | Observable | `get_contractor_market` `contractorScore` :877; `observe-views.ts:2360–2369` | source-verified | Pass |
| Alerts name next action (wait for stored grain, rebook 9 weeks, meet quote, run real delivery, or cancel) | Observable / Recoverable | `observe-alerts.ts` has no contractor alerts (keyword scan); `profit-opportunities.ts#custom_capacity` :296–301 only says "requires cash and an available contractor week" | source-verified | **Fail (CH-04)** |
| Rejection codes are specific and non-destructive | Observable | `UNKNOWN_FIELD`, `CAPACITY_EXCEEDED`, `UNKNOWN_SERVICE`, `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`, `EXTERNAL_LABOR_DISABLED` `machinery.ts:964–1210`, `dispatcher.ts:966–979` | source-verified | Pass |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `get_machinery_status` :184–190, `get_contractor_market` :845–850, `get_competitors` (contractorSource) `advanced-systems.ts:1783–1815`, `get_shared_market` `foundation.ts:146–153` |
| Registration / availability predicate | `machineryToolEntries` :180, 842; `advancedSystemsToolEntries` :1820–1841; `foundationToolEntries` :870–882; `registry.ts:380–429, 520–522` |
| Handler | `machinery.ts:190–303`, `:851–882`; `advanced-systems.ts:1790–1814`; `foundation.ts#invokeE2` :817–818 |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | None at observation; Night notices are appended by `coop-system.ts:417–511` and projected through `observe-views.ts` notices |
| Persisted state + invariants | No state writes; observation derived from persisted `state.scheduled`, `state.reputation`, `state.runConfig` |
| Observation / alert | `buildObservation` composition `observe.ts:1713, 1828, 1749`; `observe-views.ts:2372–2384`; notices `observe-views.ts:2430–2457` |
| Ledger / NAV settlement | None |
| Evidence class | source-verified |

**Conclusion.** The quote/score/external-labour surface is adequate for pricing a hire. The agent cannot learn from the environment that the hire records only cost/crew-days, nor which tool actually moves grain. See CH-04 and CH-13.
