# Phase clock

`lat.md/simulation.md#Phase clock` and `lat.md/core-primitives.md#Calendar` define four phases per day over 365 days; `lat.md/simulation.md#Sleep and multi-day advance` says sleep crosses days but every simulated phase still commits.

## Intent and traced reality

| Claim | Source |
|---|---|
| Four phases, 365 days, 1460 ticks | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `src/farmbench/core/clock.ts#PHASE_WINDOWS` |
| `end_phase`, `end_day`, `reflect` tools | `src/farmbench/tools/registry/clock.ts#clockToolEntries` (`end_phase` at :15, `end_day` at :113, `reflect` at :128) |
| Multi-day sleep is bounded and phase-by-phase | `src/farmbench/runner/phase-controller.ts#parseSleepRequest` (:53), `#MAX_END_DAY_TRANSITIONS` (:26); `src/farmbench/runner/phase-advance.ts#advanceSleepDays` (:275) |
| Sleep clamped to the run horizon | `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` (:634) and `#invokeTool` sleep branch (:1208) |
| No-op driver advances exactly `years * 1460` ticks | `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (:46, :92-102) |

The clock tool handlers themselves are advisory (`invoke` returns `state` unchanged with `code:'OK'`); the actual transition is performed by the dispatcher's `end_phase`/`end_day` branches at `src/farmbench/runner/dispatcher.ts:1073` and `:1178`. `reflect` is a reflection-phase-only tool (phase `'R'`, `clock.ts:131`) and `end_day` resolves the reflection window (`dispatcher.ts:1073-1120`).

## Observed results (seed 1)

- `bun run farmbench run --seed 1` → `steps: 1460`; final clock `yearIndex: 1, day: 1, phase: 'morning', ticks: 1460`.
- Parity dispatcher loop: 1460 ticks, hash `cd1df70b0…5def44`.
- Manual public-tool season using `end_phase` + 357 `reflect` + 357 post-reflection `end_day` calls + one `end_phase({wake_in_days: 7})`: 1460 ticks and the **same** final hash `cd1df70b0…5def44`.
- Sleep data returned by the dispatcher: `{days: 7, interrupt: 'critical', requestedDays: 7, simulatedDays: 7, reflectionsSkipped: 7, wakeReason: {reason: 'completed'}, quietDay: true}`.

No skipped or double-committed ticks were observed; reflection and sleep paths converge to the same canonical state as the plain loop.

## Classification: **Guarded**

The 4×365 phase clock, the bounded sleep cascade and the reflection exit all behave as documented in a no-op run. The only nuance is that `end_day` outside reflection advances a full day intentionally and returns a `skippedDay` hint (`dispatcher.ts:1111-1117`), which an audit tool must account for when counting transitions.
