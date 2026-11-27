# Stage 7 — Comparability

## Question

Do two `--seed 1` years produce identical tick/phase traces under the ruleset, and is that evidence reachable?

## Intended contract (docs)

`lat.md/architecture.md#Rulesets and comparability` says standard and realism runs share code but never share leaderboards or physics assumptions, and `runTick` throws on system-set divergence. `lat.md/simulation.md#Determinism` says seed-addressed draws make replays bit-identical. `lat.md/design-decisions.md#Determinism first` excludes wall-clock time from state and hashing. `lat.md/testing.md#Golden runs` pins whole-run identity with golden no-op hashes.

## What works

- Two independent `--seed 1` years in the same process produced identical results: `commitTracesIdentical: true`, `finalClocksIdentical: true`, `finalHashesIdentical: true`, both `finalHash: 8a648f9901…`. Each had `commitCount: 1824`, 365 of each canonical phase, 364 reflection records, 1095 `end_phase` calls and 364 reflection `end_day` closures.
- The dispatcher-driven trace's final hash matches the CLI no-op driver exactly (`8a648f99…` in both `bun run farmbench run --seed 1` and the probe), so the tool-driven path and the no-op driver are comparable — not two different clocks.
- `src/farmbench/engine/tick.ts#assertSameSystemSet:105-119` and `#validateSystemOrder:122-141` enforce set and order on every tick when `expected` is supplied; `createSession` (`dispatcher.ts:414-415`) supplies both `systems` and `expectedSystems` from `createStandardSystems`/`standardSystemNames`, so a silently missing system is a hard failure, not a skewed score.
- Determinism plumbing is live: `src/farmbench/core/rng.ts#RNG_STREAMS` isolates streams and `src/farmbench/core/canonical.ts#canonicalHash` fixes serialization (`lat.md/simulation.md#Determinism`, `lat.md/design-decisions.md#Determinism first`). The engine hash is computed by `facade.ts#stateHash:328-330` and cached per state identity (`#snapshot:312-324`).

## What is broken or missing for an AI agent

- **Comparability is not exposed at the tool surface.** No tool or observation field reports `seed`, ruleset, catalog hash, `expectedSystems`, or the state hash alongside the tick trace. The agent must trust the harness; it cannot assert "this year is the same ruleset as the last" from what it sees.
- **The trace identity is only observable with a persistence hook.** The probe had to fabricate a `SessionPersistence` store to capture `commitPhase` calls. Without it, the only per-call identity in the envelope is `stateHash`/`navCents`, and the envelope jumps two ticks on evening calls ([Stage 5](05-phase-commit.md)), so an agent counting tool calls (1095) would not derive 1460.
- **A horizon-bypassing agent breaks year-over-year comparability.** [Stage 6](06-multi-day-sleep.md) showed ordinary advances ignore the horizon; two seed-1 "years" with different tool-call patterns can end at different ticks unless the outer driver decides when to stop. The exact-tick guarantee is a driver convention, not a dispatcher invariant.

## Fix

1. Add a `run` view to `buildObservation` with `seed`, `rulesetId`, `catalogHash`, `expectedSystems` count, and `stateHash`, plus a read-only `get_run_identity` tool, so an agent can verify comparability from public state.
2. Include a monotonic `phaseCommitIndex` (1…1460) in each `phase_resolution` payload, distinct from the pre-advance `tick`, so the trace can be counted directly.
3. Enforce the horizon in the dispatcher (Stage 6 fix #1) so every tool-driven year terminates on the same coordinate regardless of call pattern.

## Evidence citations

`--seed 1` probe fields from `probe-full-year.ts`: `comparability.commitTracesIdentical`, `comparability.finalClocksIdentical`, `comparability.finalHashesIdentical`, `runA.finalHash`, `runA.endPhaseCalls:1095`, `runA.endDayCalls:364`; CLI probes: no-op `finalHash: 8a648f99…`, scripted `finalHash: b5ec822f…` (a different driver, so a different state — not a comparability failure). Source: `src/farmbench/engine/tick.ts#assertSameSystemSet:105-119`, `#validateSystemOrder:122-141`; `src/farmbench/runner/dispatcher.ts#createSession:360-424`; `src/farmbench/engine/facade.ts#snapshot:312-324`, `#stateHash:328-330`. Docs: `lat.md/architecture.md#Rulesets and comparability`, `lat.md/simulation.md#Determinism`, `lat.md/design-decisions.md#Determinism first`, `lat.md/testing.md#Golden runs`.
