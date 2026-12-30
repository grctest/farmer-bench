# Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that 1460 canonical ticks hold, or is the count cosmetic?

## Contract

- The clock's `ticks` field is part of persisted state and is exposed in `get_observation` (`src/farmbench/engine/observe.ts:5993-5996`).
- `commitSessionPhase` writes a day-log row for each completed phase with its tick/day/phase (`src/farmbench/runner/session-commit.ts`; caller `src/farmbench/runner/phase-advance.ts:109-176`).
- `runTick` always checks summary invariants and can check the full hub; the season enables full validation on Night closes (`src/farmbench/engine/facade.ts:344-356`). `assertStateInvariants` reconstructs `clockAtTick(ticks)` and rejects any tick/day/phase disagreement (`src/farmbench/engine/state/invariants.ts:1435-1442`).
- The season horizon is `startAbsoluteDay + days`; with the default 365-day attempt it stops when the absolute day reaches 365, i.e. at tick 1460 from a year-start (`src/farmbench/season/attempt.ts:486-490,570-630`).
- `runDispatcherNoopYears` requests `years * 1460` steps (`src/farmbench/runner/dispatcher-scripted.ts:42-85`), and `scripts/bench/tick-bench.ts:275` runs a real 1,460-tick crop year.

## Runtime evidence (seed 1)

Probes: `probes/probe-clock-core.seed1.ts`, `probes/probe-sleep.seed1.ts`, `probes/probe-comparability.seed1.ts`, plus the committed reference artifact `docs/reference/scripted-year-baseline.json`.

- The pure clock trace produced exactly 1460 phase ticks and rolled to `{ yearIndex: 1, day: 1, phase: "morning" }`; the seeded state hash at tick 8 matched across two independent runs.
- The persisted dispatcher traces showed one day-log row per phase tick (8 ticks → 8 phase commits).
- The committed seed-1 reference artifact records:
  - `kind: "reference-year-baseline"`, `schemaVersion: 2`, `driver: "scripted_farm_year"`, `days: 365`, `years: 1`, `seeds: ["1","2","3"]`;
  - seed 1 attempt `outcome: "completed"`, `finalHash: "362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`.
- The reference artifact is stale/unsealed: it still declares `ruleset: "standard"` (the current config forces `realism_v1`) and has no `artifactHash` even though `scripts/reference-year.ts` now writes one. `scripts/reference-year-common.ts` documents this legacy label.

## Limit

A full live 365-day dispatcher run was not executed in this audit: one `end_phase` on seed 1 took ~4.9 s, so 1460 ticks would take roughly two hours. Year-scale evidence therefore rests on the committed seed-1 reference artifact, the 1460-tick engine loop, and source/test verification. The tick count is **not** cosmetic: it is the actual `ticks` increment used by every system, persisted in state, and checked by the clock invariant.

## Verdict

**Pass for the mechanism; indirect year-scale evidence.** The 1460-tick count is real and observable. The committed seed-1 reference artifact is weaker evidence than a fresh live run because it is legacy-labelled and unsealed; see [findings-and-fixes.md](findings-and-fixes.md#F5).

