# 01 — Tool exposure

Question: is the sleep tool registered, routed by the dispatcher and callable from a fixed-seed run?

Evidence class: `source-verified` + `runtime-probed` (seed 1, `/tmp/pw_probes/p01-exposure.ts`).

## What exists

There is no separate `sleep` tool. Multi-day sleep is an argument mode of the existing `end_phase` tool:

- Handler: `src/farmbench/tools/registry/clock.ts#clockToolEntries` (order 78, `end_phase`), reads `wake_in_days` / `wakeInDays` and `interrupt`, validates `wake_in_days` is a safe integer in `[1, 30]` and `interrupt ∈ {critical, none}`, and returns an advisory `sleep: { days, interrupt, wouldWakeNow, wakeTriggers }` block computed from the current state (`src/farmbench/tools/registry/clock.ts:36-96`).
- Dispatcher routing: `src/farmbench/runner/dispatcher.ts#invokeToolCore` detects `end_phase` OK results and calls `parseSleepRequest(args)` (`src/farmbench/runner/dispatcher.ts:1692`), clamps the request to the attempt horizon (`clampSleepToHorizon`, `dispatcher.ts:872-888`) and runs `advanceSleepDays(session, nextRun, sleep)` (`dispatcher.ts:1695`). The executed outcome (`requestedDays`, `simulatedDays`, `reflectionsSkipped`, `wakeReason`, `quietDay`, optional `clampedToDays`) is merged into `data.sleep` (`dispatcher.ts:1708-1720`).
- Schema/contract: `end_phase` is generated into `inputSchema` with `wake_in_days`, `interrupt`, `reflect`; the fallback vocabulary also accepts `wakeInDays`. The `inputSchema` types `wake_in_days` as `number` and `interrupt` as `not: null`; the handler enforces the real range/enum.
- Prompt visibility: `exportToolSchemas()` includes the `end_phase` description mentioning `wake_in_days=1-30` and `interrupt=critical|none`, so the agent can discover the mode.

## Probe result (seed 1)

```
registry: { end_phase_registered: true, end_phase_provider_visible: true,
            has_inputSchema: true, description_mentions_sleep: true }
validation: { wake_31: VALIDATION_ERROR, interrupt_loud: VALIDATION_ERROR }
wake_in_days_1: { code: OK, hasSleepBlock: true, sleepDays: 1,
                  simulatedDays: null, hasQuietHint: true,
                  clockAfter: { day: 1, phase: afternoon, ticks: 1 } }
```

## Verdict

**PASS for exposure/routing.** `end_phase` is registered, provider-visible, routed through the live dispatcher, and its `wake_in_days`/`interrupt` arguments validate.

## Finding carried forward

`wake_in_days: 1` is accepted by the tool (returns a `sleep` advisory with `days: 1`) but `src/farmbench/runner/phase-controller.ts#parseSleepRequest` returns `null` for `wakeInDays <= 1`, so the dispatcher falls back to a single-phase advance and `simulatedDays` is absent. See [findings-and-fixes.md](findings-and-fixes.md) F3.

