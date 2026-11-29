# Stage 6: Planting calendar: right, too early, too late — Winter wheat

**Stage verdict: Not functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window/deadline | timing-curves.ts:54 optimal 253; :907 final 290 | source-verified | autumn optimum + coverage |
| Cross-year reachability | clock.ts:122-127; observability.ts:1704 | source-verified | 365-day run cannot reach harvest (WW-01) |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- A source-derived arithmetic check places the Jul 5-20 (year_offset=1) harvest at run days ~551-566, beyond the default horizon.

## Findings at this stage

- **WW-01 (Critical, Current)** — year_offset=1 harvest is beyond the default 365-day horizon. Evidence: `winter_wheat.json:57` sets `year_offset:1`; `observability.ts:1704-1705` publishes `requiresMultiYear: runDays.endDay > 365` with `enablingTool:'season --days 730'`; `clock.ts:122-127` rolls day 365 into `yearIndex+1/day 1`; the harvest-window work-order gate covers only dry_bean/sugar_beet (`tools/registry-work-order-harvest.ts:171-192`). Jul 5-20 resolves to run days ~551-566. Source-derived impossibility; not a runtime probe.
  - Fix: Require a 730-day horizon whenever a field carries a `year_offset=1` crop, and add a cross-year harvest-window gate comparing absolute days (`yearIndex*365 + day`) to the offset window.
  - Positive: A 730-day fixed-seed run plants in autumn, vernalizes, harvests in year two and settles grain plus straw. Negative: A 365-day run ends at yearIndex 1/day 1 with a mature stand and no grain or straw sale (current default horizon).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
