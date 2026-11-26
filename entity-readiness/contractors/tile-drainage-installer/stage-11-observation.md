# Stage 11 — Observation and the next enabling tool

Verdict: **Partially functional** (quotes require explicit tools; daily observation lacks quote/share/crew-day/field/week/standing detail). Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| `buildObservation` discloses 8-week quotes | Not in `Observation` (`observe.ts:1503–1513`); only via `get_machinery_status`/`get_contractor_market` | source-verified | **fail (`TDI-M2`)** |
| Booked share / remaining crew-days in observation | `observe-views.ts:2372–2384` publishes only `npcContractorCapacityPct` (competitor aggregate) | source-verified | **fail (`TDI-M2`)** |
| Booked week/field/locked cost in observation | `observe-views.ts:2373–2381` publishes `id`, `dueDay`, `dueYearIndex`, `amountCents` — no service/field/week/crewDays | source-verified | **partial (`TDI-M2`)** |
| Field drainage/trafficability / blowout / outlet in field view | `observe.ts:535–540` (`tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`); `outletBlocked`/`outletControl` **absent** | source-verified | partial |
| `allowExternalLabor` disclosed | `observe.ts:1309` (type), `:1749` (`externalLaborAllowed(state)`) | source-verified | pass |
| Alerts name the next action | `profit-opportunities.ts:298–300` (`hire_contractor`, `requires`); `TILE_BLOWOUT` notice `agronomy-field-weather.ts:157–170`; `observability.ts:1155` names `repair_tile`/`install_tile`; `CONTRACTOR_BOOKING_DEFERRED/EXPIRED/SETTLED` notices `coop-system.ts:434–511`; `market-system.ts:438–452` generic `CONTRACTOR_UNAVAILABLE` | source-verified | partial (no tiling-specific enabling nudge to `install_tile`) |
| Rejection codes specific and non-destructive | `UNKNOWN_FIELD` 996, `CAPACITY_EXCEEDED` 1006, `ENABLING_TOOL_REQUIRED` 984, `CONTRACTOR_UNAVAILABLE` 1103/1204, `EXTERNAL_LABOR_DISABLED` (`dispatcher.ts:973`) | source-verified | pass |

## Full trace

- **Public tool/action + exact schema:** `get_observation`, `get_machinery_status`, `get_contractor_market`, `get_competitors`, `get_field_status`/`observability` reads.
- **Registration / availability predicate:** read-only tools, phase `*`, `toolViewFor` marks `get_` read-only (`registry.ts:553`).
- **Handler:** `observe.ts#buildObservation`, `observe-views.ts#contractorView` 2372–2384, `machinery.ts:190–303/851–882`, `foundation.ts:817–819`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** observation rebuilt per round by provider loop (`tools.md#Observations`); `runTick` appends notices that feed it (`tick.ts#runTick`).
- **Persisted state + invariants:** reads `state.scheduled`, `state.competitors`, `state.fields`, `state.runConfig`; no writes.
- **Observation / alert:** `Observation.contractor` type at `observe.ts:1503–1513`; field view at `:535–540`; `allowExternalLabor` at `:1749`.
- **Ledger / NAV settlement:** none.
- **Exact source symbols:** `observe.ts:535–540, 1309, 1503–1513, 1713, 1749, 1828`; `observe-views.ts:2372–2384, 2452`; `machinery.ts:206–233, 856–869, 877–879`; `foundation.ts:612–621`; `advanced-systems.ts:1780–1813`; `profit-opportunities.ts:298–300`; `market-system.ts:438–452`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · Effective **partial** · **Observable+recoverable partial (`TDI-M2`, `TDI-H4`)** · Settled+durable **pass** · Repeatable+economical **pass**.

Findings: `TDI-M2` (Medium), `TDI-H4` (High).
