# Stage 1 — Orientation

**Persona/evidence header:** seed `'1'` (not dispatched), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. Evidence: `source-verified` unless marked `committed-artifact`. Runtime behavior was **not re-probed**.

**Stage verdict: Partially functional.** The engine publishes an unusually complete orientation payload (eligible crops, storage bands, windrow projections, cure advice, cut window, alerts, cover), and the read-only tools are phase `'*'`, but the public `manage_forage` schema omits the very arguments that would let a provider-directed agent interrogate a specific state, and the `status` payload leaks baled windrows that the observation path filters out.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | **Fail** for `manage_forage`, pass for read tools | `registry.ts#mutationToolArgKeys:391-413` drops `action`-scoped args from the generated `inputSchema`; `registry.ts#fallbackInputSchema:434-465` sets `additionalProperties:false`. `get_field_status` (`observability.ts:495-503`) and `get_weather_forecast` (`observe.ts:500`) are phase `'*'`, exported normally. |
| Reachable | Pass (reads) | `availableToolsForState` (`registry.ts:1053-1088`) has no domain/opening prerequisite for these names; phase `'*'` for read tools, `M/A/E` for `manage_forage`. |
| Executed | Pass (static) | `manage_forage#status` handler returns a payload without mutating state (`registry-work-order-forage.ts:262-361`). |
| Effective | Pass (static) | Windrow projections share `projectForageWindrows`/`cureWindrowDay` with the Night cure path (`forage.ts:571-597,637-690`), so the cure advice is the same authority the simulation uses. |
| Observable / recoverable | **Partial** | Observation `forage` block (`observe.ts:568-595`) filters `status === 'baled'`; the `manage_forage#status` tool does not (`registry-work-order-forage.ts:277-291`). |
| Settled / durable | N/A (read-only) | No ledger or NAV mutation. |
| Repeatable / economical | Pass (static) | Pure read; no guard state. |

## Evidence matrix

| Public tool/action | Schema & registration | Availability predicate | Handler | Engine read | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_forage action=status` | One entry, order 24.85, `field_work`, phase `M/A/E`; exported schema keeps `action`/`verb` but not `fieldId`/`operation` | no `available`/`prerequisite` in entry; `providerVisibleTools` admits it (`registry.ts:962-970`) | `switch(action) case 'status'` `registry-work-order-forage.ts:262-361` | `forageFor`, `projectForageWindrows`, `forageCutWindow`, `availableForageKg`, `forageCoverDays`, `forageBudgetClosure`, `forageAlerts`, `FORAGE_CROPS`, `FORAGE_STORAGE` | none (read) | reads `extendedSystems.forage`; `assertForageState` bounds it (`invariants-extra.ts:1652-1740`) | `alerts: forageAlerts(state).map(id)`; cutWindow carries `enablingTool: manage_forage`, `operation: mow_forage`, `deferred` when wet | none | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | `source-verified` |
| `get_field_status` | One entry, order 1.5, `observe`, phase `'*'`, paginated 25 | generic phase gate only | `observability.ts#getFieldStatus:495-...` | field soil/stand/prescription, water budget, harvest moisture | none (read) | reads live fields | advisory alerts | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | `source-verified` |
| `get_weather_forecast` | One entry in `observe`, phase `'*'` | generic phase gate only | `registry/observe.ts:500` | `dailyWeather(seed, day)` via forecast helper | none (read) | seeded, not persisted | rainfall/work-window signal | none | `src/farmbench/tools/registry/observe.ts#get_weather_forecast` | `source-verified` |
| `get_profit_levers` | One entry, order in `info`/`systems` group, read-only | generic phase gate | `registry/profit-levers.ts#profitLeversToolEntries:21` | catalog-derived revenue levers | none | none | `basis`/`enablingTool` hints; explicitly labelled advisory, not settlement | none; note at `profit-levers.ts:69` says no sale path reads the band | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | `source-verified` |

## Complete trace

`manage_forage action=status` reads the optional `extendedSystems.forage` seam (`forageFor`, `forage.ts:294-296`). With no seam it returns empty windrows/lots, `coverDays: 0` and neutral bands — an agent can orient before any bale exists. When a seam exists, `projectForageWindrows` (`forage.ts:637-690`) runs every retained field record through the **same** `cureWindrowDay` step (`forage.ts:571-597`) the Night pass applies via `advanceCuring` (`forage.ts:600-605`), so `moisturePct`, `status`, `rainHits`, `daysToBaleWindow` and `cureAdvice` are engine truth, not a separate forecast guess. `FORAGE_CROPS` and `FORAGE_STORAGE` are published directly from the engine singletons (`forage.ts:73-96`; `forage-constants.ts:7-12`), including alfalfa's 15–18% safe band, 20–30% cut band, 92 base quality and 6,000 kg/ha, and the four storage kinds' monthly loss/cost.

`labTurnaroundDays` is `FORAGE_TEST_TURNAROUND_DAYS = 3` (`registry-work-order-forage.ts:359`; `forage-constants.ts:4`) — the identical constant `testForageLot` uses to stamp `resultDay` (`forage.ts:1442-1443`), so the advertised lab timing and persisted result cannot diverge. `forageCutWindow` (`forage.ts:1294-1307`) checks the next three seeded days for `precipMm > 1` and returns `canCut` plus `enablingTool: manage_forage` / `operation: mow_forage` / `deferred`.

Alerts come from `forageAlerts` (`forage.ts:1682-1737`): ready-to-bale, rain-hit windrow, combustion-risk lot and winter cover shortfall. They are surfaced in the tool result as ids only (`registry-work-order-forage.ts:337`); the full message is in `buildObservation`'s `forage` block (`observe.ts:571-595`) and the notice system. `domainObservationAlerts` mirrors the actionable ones (subagent-verified; see `verification.md`).

Defect: `projectForageWindrows` is called with **all** retained fields in the tool (`registry-work-order-forage.ts:278-280`), whereas `buildObservation` filters `.filter((windrow) => windrow.status !== 'baled')` (`observe.ts:589-593`). After a bale, the tool still lists the retired windrow with cure advice, even though the observation view has retired it. Localized drift, Low.

## Recovery / next enabling tool

A dry cut window names `manage_forage` + `mow_forage`; a wet window sets `deferred: true` with the same enabling tool. No hidden state is required to orient: eligible crops, storage bands and turnaround are all in the status payload.

## Regression scenarios

- **Positive (source check):** with `extendedSystems.forage` absent, `manage_forage action=status` returns empty windrows/lots, `bands.crops` containing `alfalfa` and `cover_mix`, `labTurnaroundDays: 3` and `cutWindow.deferred` driven by seeded rain.
- **Negative:** after a bale, the tool's `windrows` array still contains the `status:'baled'` record while `get_observation().forage.windrows` does not — the fix is to apply the same filter in both readers.
