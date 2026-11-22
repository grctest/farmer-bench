# Stage 2 — Work-window assessment

This stage asks whether smoke actually flags a day as restricted and whether that verdict reaches anything the apiary can read. The computation is real and deterministic, but the verdict terminates in a read tool: `assessWorkWindow` has exactly one production caller, and no bee, honey or pollination path consumes it.

## What works

- `workWindowForDay(seed, yearIndex, day)` (`src/farmbench/engine/work-windows.ts:45-67`) derives a seeded smoke index from `uniform(seed,'weather.ops',day,'smoke',0)`, scaled to `Math.round(smoke * 100)`, plus a lightning Bernoulli (`:52-59`) and `restartDelayHours` (`:64-65`). It is genuinely seeded and stream-isolated on `weather.ops`. [[lat.md/weather#Work windows]], [[lat.md/simulation#Determinism]]
- `SMOKE_RESTRICT_INDEX = 55` is a real exported band (`:13-14`). `assessWorkWindow` (`:101-139`) maps `smoke >= 55` to `closed`, `smoke >= 35` to `marginal`, otherwise `open`; spray and harvest are `closed` on lightning, and outdoor work is `closed` on lightning or a non-trafficable field (`:116-137`). The reasons array carries `smoke:<index>`, `lightning` and `trafficability`.
- `manage_work_windows action=read` calls `assessWorkWindow(state, field?.trafficable ?? true)` and returns `day`, `fieldId`, `windows` and alert IDs (`src/farmbench/tools/registry/work-windows.ts:39-55`). `action=enable` genuinely writes the optional seam via `enableWorkWindows` (`:32-37`; `work-windows.ts:69-85`).
- The nightly cache is genuinely wired: `advanceWorkWindowNight` (`work-windows.ts:87-99`) is called by `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:553`) on both crewed and owner-only farms, and really replaces `extendedSystems.workWindow.today` when the seam exists. [[lat.md/machinery-labor#Machinery, labor, and stores#Labor]]

## What is broken or missing for an AI agent

- **The verdict gates nothing.** `assessWorkWindow` has no production consumer other than the read handler at `src/farmbench/tools/registry/work-windows.ts:44`. No smoke or lightning reference exists in `engine/bees.ts`, `engine/apiary-quality.ts`, the scheduler, the work-order factories or `engine/safety.ts`. A `closed` smoke status changes a string in a tool response, not bee flight, honey grade, pollination or work settlement. [[lat.md/weather#Work windows]]
- **The seam is off by default.** `extendedSystems.workWindow` is canonically absent (`work-windows.ts:32-37`); `enableWorkWindows` is called only by the tool and tests, and `advanceWorkWindowNight` returns state unchanged without a seam (`:93`). No `createRun`, scenario, driver or opening scenario enables it, so a default seed-1 365-day year contains no smoke day at all. The agent must first guess an undisclosed `action=enable` call.
- **The signal that exists is stale and inconsistently seeded.** `runTick` advances the clock before systems run, and `createLaborSystem` passes `context.completedClock`, so `advanceWorkWindowNight` caches the just-finished day while morning reads it as today (one-day lag). `enableWorkWindows` seeds with the literal `'farmbench'` (`work-windows.ts:77`) while the nightly pass uses the run seed (`:90-93`), and `workWindowForDay` ignores `yearIndex` in its RNG address (`:45-58`) so multi-year flags repeat. (Cross-checked with the sibling work-window audit; see its F-04/F-05.)
- **No honey-relevant dose-response.** `SMOKE_RESTRICT_INDEX` is an AQI-style work threshold, not a bee exposure threshold. There is no constant or curve anywhere mapping `smokeIndex` to bee flight hours, nectar flow, foraging mortality or honey taint; `restartDelayHours` is computed on lightning days (`:64`) and read nowhere.
- **The read is thin.** The tool returns alert IDs rather than raw `smokeIndex`/`lightningWindow` values, and those alerts have no `enablingTool`, so an agent cannot tell what to do next beyond "a restriction exists". [[lat.md/tools#Observations]]

## How to fix

1. Enable the seam at run creation behind a documented option and pass the real run seed into `enableWorkWindows` (remove the `'farmbench'` literal at `work-windows.ts:77`); add `yearIndex` to the RNG coordinate so multi-year seasons differ.
2. Cache the *upcoming* day in `advanceWorkWindowNight` (use `state.clock` or a calendar-safe next-day clock) so morning reads see today's smoke, not yesterday's.
3. Define a calibrated smoke exposure curve for bees (e.g. `smokeForageFactor(smokeIndex)` and `smokeHoneyTaintRisk(smokeIndex, consecutiveDays)`) next to `SMOKE_RESTRICT_INDEX`, and make `assessWorkWindow` return an apiary-specific status in addition to spray/harvest/outdoor.
4. Feed that status into `engine/bees.ts` (stage 3) and into honey grading (stage 4); return raw flags from `manage_work_windows action=read` and add `enablingTool` to smoke alerts.

## Evidence

Source-verified: `src/farmbench/engine/work-windows.ts:13-16,32-37,45-67,69-99,101-139,141-173`; `src/farmbench/tools/registry/work-windows.ts:18-61`; `src/farmbench/engine/labor-system.ts:553`; `src/farmbench/engine/tick.ts` (#runTick advances clock first); `src/farmbench/engine/bees.ts` (no smoke/workWindow import); `src/farmbench/engine/apiary-quality.ts` (no smoke parameter). [[lat.md/weather#Work windows]] Runtime probe unavailable (environment EIO); see folder README.
