# Verification

Audit date: 2026-12-29. Re-derived from the current `src/` and `lat.md/` tree, plus fixed-seed `--seed 1` dispatcher probes under `probes/`.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read the current file and traced the live caller chain to an observable effect. |
| `runtime-probed` | Executed a fixed-seed (`seed: "1"`) dispatcher/engine probe; output saved in `probes/*.out`. |
| `test-verified` | Ran the focused existing test suites. |
| `docs-verified` | Checked the claim against the relevant `lat.md` document. |
| `reference-artifact` | Inspected the committed `docs/reference/scripted-year-baseline.json` for year-scale context (not a fresh run). |

## Runtime probes

| Probe | Command | Key observed result |
|---|---|---|
| Clock core | `bun prompt_results/agent-extra-readiness/operations/four-phase-clock-farmer/probes/probe-clock-core.seed1.ts` | `TICKS_PER_CROP_YEAR = 1460`; pure 1460-tick loop → year 1 day 1 morning with 365 each phase; tick 0 observation `{tick:0, phase:"morning"}`; night mutation rejected; 10 morning reads auto-close phase; 8 dispatcher ticks → commits at ticks 0–7, no gaps/dups; `end_day` rejected `NOT_IN_REFLECTION` outside reflection. |
| Sleep | `bun prompt_results/agent-extra-readiness/operations/four-phase-clock-farmer/probes/probe-sleep.seed1.ts` | `wake_in_days: 2` → 8 phase commits and tick 8; same state hash as manual 8-tick stepping; `reflectionsSkipped: 2`; horizon clamp 0 → `simulatedDays: 0`, no tick advance. |
| Comparability | `bun prompt_results/agent-extra-readiness/operations/four-phase-clock-farmer/probes/probe-comparability.seed1.ts` | Two seed-1 openings hash identically (`779448e9…`); both 1460-tick traces match (`00b43880…`). |

Probe files and full outputs:

- `probes/probe-clock-core.seed1.ts` / `probes/probe-clock-core.seed1.out`
- `probes/probe-sleep.seed1.ts` / `probes/probe-sleep.seed1.out`
- `probes/probe-comparability.seed1.ts` / `probes/probe-comparability.seed1.out`

## Focused tests

Command:

```
bun test tests/unit/engine/clock.test.ts tests/unit/engine/tick.test.ts tests/unit/engine/tick-completeness.test.ts tests/property/engine/seasonal-boundaries.test.ts
```

Result: **22 pass, 0 fail** (6,399 assertions). These cover full-year `clockAtTick`/`advancePhase` agreement, phase windows, canonical order, exact system-set assertion, and facade assembly.

## Source anchors and live caller chains

| Symbol | File | Live caller chain / effect |
|---|---|---|
| `TICKS_PER_CROP_YEAR` | `src/farmbench/core/calendar.ts:14` | `run-store.ts:1429` snapshot condition; `events.ts`, `tax.ts`, `input-market.ts`, `crop-operations.ts`, `work-order-planning.ts`, `grid-tick.ts`; season horizon is 365 absolute days (`season/attempt.ts:486-490,570-630`). |
| `PHASE_WINDOWS` | `src/farmbench/engine/clock.ts:24-50` | `dispatcher.ts:191` (round budget), `providers/session.ts:601-606`, `providers/prompt.ts:533`, `scheduler/capacity.ts:496-500`, `market-system.ts:546-547`, `automation-effects.ts:812-813`, `persistence/run-manifest.ts:78`. |
| `CANONICAL_SYSTEM_ORDER` | `src/farmbench/engine/tick.ts:26-41` | `runTick` builds `SYSTEM_INDEX` and `validateSystemOrder`; `endPhase` passes `standardSystemNames`/`createStandardSystems`; observation shows the 13 live systems. |
| `advancePhase` | `src/farmbench/engine/clock.ts:112-141` | `runTick` advances the clock; `dispatcher.ts:153` uses it for phase-lock recovery; probes confirm 4-tick day and year rollover. |
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | `get_observation` tool at `tools/registry/observe.ts:350`, `play.ts:176`, `validity/performance.ts:188`; observation exposes tick/year/day/phase/date. |
| `advanceSleepDays` / `parseSleepRequest` | `phase-advance.ts:287`, `phase-controller.ts:41` | `dispatcher.ts:1680-1720` end_phase sleep branch; probe confirms 8 commits for 2-day sleep. |
| `clampSleepToHorizon` | `src/farmbench/runner/dispatcher.ts:869-889` | Called in `dispatcher.ts:1694`; probe confirms `clampedToDays: 0` at horizon 0. |
| `input-schema-fallbacks` | `src/farmbench/tools/input-schema-fallbacks.ts` | `registry.ts:450,785`, `tool-validation.ts:13`, `registry/inputs.ts:47`; `end_phase` schema admits `wake_in_days`/`wakeInDays`/`interrupt`. |

## Reference artifact check

Inspected `docs/reference/scripted-year-baseline.json` (not regenerated):

- `days: 365`, `years: 1`, `seeds: ["1","2","3"]`.
- Seed 1 attempt: `outcome: "completed"`, `finalHash: "362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`.
- Caveat: `ruleset: "standard"` (legacy) and no `artifactHash`; current `resolveRunConfig` forces `realism_v1`. See finding F5.

## Limitation: year-scale live run not executed

The environment is slow for live dispatcher simulation: a single `end_phase` on seed 1 took ~4.9 s (measured in the smoke run; one `createRun` ~0.55 s). A full 365-day live dispatcher year would require roughly 1,460 ticks × ~5 s ≈ 2 hours and was not run. Year-scale evidence therefore combines:

1. the 1460-tick pure clock and 8-tick dispatcher/commit probes,
2. the focused test suites (including the full-year property test),
3. source verification of the 365-day horizon and 1460-step scripted driver, and
4. the committed seed-1 reference artifact (documented as legacy/unsealed).

## What was not modified

No files under `src/`, `tests/`, catalogs, config, or `lat.md/` were modified. Only this report folder and its `probes/` were written.


## Post-implementation verification (2026-12-31)

Commands run against the fixed tree (scoped checks only):

| Command | Result |
|---|---|
| `bun test tests/unit/extra-four-phase-clock-farmer.test.ts` | 4 pass, 0 fail (20 assertions; 52.4s, includes the ~19s sleep/advance cases) |
| `bun test tests/unit/extra-four-phase-clock-farmer.test.ts -t 'end_day outside reflection'` | 1 pass, 0 fail |
| `bun test tests/unit/engine/clock.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/engine/tick-completeness.test.ts` | 6 pass, 2 pre-existing failures (summary invariant rejects duplicate parcel ids) |
| `bun test tests/manure-compliance.test.ts tests/unit/workerfixes-community.test.ts` | manure 5/5 pass; workerfixes-community 3 pre-existing failures (`NO_AUTHORITY` / `INVALID_COUNTERPARTY`, unrelated) |
| `bun test tests/unit/entity-readiness/contractors-custom-tillage.test.ts tests/unit/engine/enh-parlor-sessions.test.ts` | 48 pass, 1 pre-existing failure (out-of-service parlor negative returns `OK`) |
| `bun run scripts/check-enabling-tools.ts` | `Reflection-only hints outside reflection: 0`; 100 pre-existing new refusals and 4 pre-existing invalid hints remain against the stale baseline |
| `bun prompt_results/agent-extra-readiness/operations/four-phase-clock-farmer/probes/probe-clock-core.seed1.ts` | exit 0; output saved as `probes/probe-clock-core.seed1.after-fix.out`; `endDayCode: "NOT_IN_REFLECTION"`, `endDayData.enablingTool: "advance_one_day"`, corrected `endDayToolDescription` |

Additional verification evidence:

- `tests/unit/extra-four-phase-clock-farmer.test.ts` asserts the `horizon` observation block (`ticksPerCropYear: 1460`, `ticksRemainingInYear` decrementing from 1460 to 1459, `horizonEndAbsoluteDay: 365`, `horizonTicksRemaining` 1460 → 1459).
- `tests/unit/engine/tick-completeness.test.ts` asserts `CANONICAL_SYSTEM_ORDER` reserves exactly `clock`, `scoring`, `observation` and that standard names are the 14 live slots in canonical order.

Files modified in this pass:

- `src/farmbench/tools/registry/clock.ts` — `end_day` description.
- `src/farmbench/tools/registry/observe.ts` — pass `horizonEndAbsoluteDay` into observation.
- `src/farmbench/engine/observe.ts` — `ObservationHorizon`, `Observation.horizon`.
- `src/farmbench/engine/clock.ts` — `PHASE_WINDOWS` metadata comment.
- `src/farmbench/engine/tick.ts` — `CANONICAL_SYSTEM_ORDER` reserved-slot comment.
- `src/farmbench/runner/dispatcher.ts` — `NOT_IN_REFLECTION` top-level `enablingTool`; remove wrong `end_day` hint from horizon `LIMIT_REACHED`.
- non-reflection `end_day` hints replaced with `advance_one_day` in engine and tool handlers (see findings-and-fixes implementation status).
- `scripts/check-enabling-tools.ts` — reflection-only hint gate.
- `lat.md/simulation.md` — phase clock hour metadata and observation horizon documentation.
- tests: `tests/unit/extra-four-phase-clock-farmer.test.ts` (new), `tests/unit/engine/tick-completeness.test.ts`, and the stale `end_day` expectations listed in findings-and-fixes.md.

`lat.md/simulation.md` changed, so `lat check` was run: it reports 293 pre-existing errors across the repository (unrelated test-link/leading-paragraph issues), none referencing `simulation.md` or `ObservationHorizon`. `bunx biome check` on the touched files passes apart from a pre-existing format error in `src/farmbench/tools/registry/markets-specialty.ts:2189` (untouched code).
