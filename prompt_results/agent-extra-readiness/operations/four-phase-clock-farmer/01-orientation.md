# Stage 1 — Orientation

## Question

Does the agent see the current tick, phase, and crop-year progress before it advances time, and can it discover the clock tools it needs?

## Intended contract (docs)

`lat.md/core-primitives.md#Calendar` fixes 365 days and four phases per day. `lat.md/glossary.md#Simulation terms` states "a tick advances one phase; a day has four phases; a crop year has 365 days." `lat.md/tools.md#Observations` says `buildObservation` projects farm truth to one compact view, and `lat.md/tool-plumbing.md#System tool groups` names the clock tool group. `lat.md/tool-domains.md#Schema fallbacks` promises enabling tool arguments are exposed through generated schemas.

## What works

- `src/farmbench/engine/observe.ts#buildObservation:895` returns, at lines 1965–1970, `yearIndex`, `day`, `phase`, `tick`, and a resolved `date` (`runDay`, `month`, `calendarDay`, `weekday`, `season`, `daylightHours`) via `resolveDate:2109-2127`. The `--seed 1` probe confirmed `observation_ok: true`, `has_tick: true`, `yearIndex: 0`, `day: 1`, `phase: 'morning'`.
- The clock tools are live and registered: `src/farmbench/tools/registry/clock.ts#clockToolEntries:11-136` publishes `end_phase`, `end_day`, `reflect`; the dispatcher probe also sees `advance_one_day`. `clock_related_tools: ['advance_one_day','end_phase','end_day','reflect']`.
- `src/farmbench/tools/registry.ts#exportToolSchemas:562-587` publishes a closed `inputSchema` for `end_phase`. Probe `probe-schema.ts`: `schemaPresent: true`, `hasWakeInDays: true`, `hasInterrupt: true`, `hasReflect: true`, and `validateToolArgs` accepts `{wake_in_days:5, interrupt:'none'}`. The multi-day sleep arguments are genuinely discoverable and valid.
- Round budgets from `PHASE_WINDOWS` are visible: an evening-phase probe closed after 4 read-only rounds with `reason: 'round_budget_exhausted'`, `nextPhase: 'reflection'`, matching `PHASE_WINDOWS.evening.maxRounds = 4` via `dispatcher.ts#maxRoundsForPhase:137-141`.

## What is broken or missing for an AI agent

- **No clock-contract view.** The observation has no `ticksPerCropYear`, `phasesPerDay`, `window`, or explicit progress fraction; probe `has_ticks_per_crop_year_field: false`. An agent must infer "1460 ticks/year" from prose, not state.
- **No read-only clock/window tool.** The four clock tools are all mutators or reflection consumers. There is no `get_clock`, `get_phase_window`, or equivalent, so an agent cannot ask "which phase am I in, which window applies, how many ticks are left in the year?" without reading a snapshot of internal state.
- **The prompt cheat-sheet omits the clock's load-bearing arguments.** `src/farmbench/providers/prompt.ts#buildDayPrompt` renders the core-mutation argument cheat-sheet (`prompt.ts:101`, `:481`), which names `machine_id`/`operator`, `repair_machine`→`activate_work_order`, planting windows, and reflection; probe shows the generated prompt contains `end_phase`, `end_day`, and `night` but **not** `wake_in_days`. A text-only caller can advance one phase and can reflect, but is never told that a bounded multi-day sleep exists, even though its schema advertises it.
- **Night is never an observable phase.** The short trace from `--seed 1` was `morning>afternoon>evening>morning>afternoon>evening>…` with tick increments `1,1,2`; `phase: 'night'` never appears after any tool call. See [Stage 5](05-phase-commit.md).

## Fix

1. Add a `clock` view to `src/farmbench/engine/observe.ts#buildObservation` carrying `{ticks, ticksPerCropYear, phasesPerDay, phaseWindow, daysRemaining}` derived from `calendar.ts#TICKS_PER_CROP_YEAR` and `clock.ts#phaseWindow`, so crop-year progress is explicit.
2. Add a read-only `get_clock` tool to `src/farmbench/tools/registry/clock.ts#clockToolEntries` returning the same view; keep it phase-agnostic and `readOnly: true` so it is callable at night.
3. Extend the `buildDayPrompt` cheat-sheet with one line: `end_phase(wake_in_days=1..30, interrupt='critical'|'none')` and its horizon clamp, so the public prompt matches the published schema.

## Evidence citations

`--seed 1` probe fields: `constants.TICKS_PER_CROP_YEAR`, `orientation.observation_keys`, `orientation.has_tick`, `orientation.has_ticks_per_crop_year_field`, `orientation.clock_related_tools`, `round_budget`; `probe-schema.ts` fields `end_phase.schemaPresent`, `end_phase.hasWakeInDays`, `prompt.mentionsWakeInDays`. Source: `src/farmbench/engine/observe.ts#buildObservation:895,1965-1970`, `#resolveDate:2109-2127`; `src/farmbench/tools/registry/clock.ts:11-136`; `src/farmbench/tools/registry.ts#exportToolSchemas:562`; `src/farmbench/providers/prompt.ts:101,481`.
