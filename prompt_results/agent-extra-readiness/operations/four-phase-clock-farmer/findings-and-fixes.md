# Findings and fixes

Audit of `prompts/extra-prompts/operations/01-four-phase-clock-farmer.md` against the current tree and fixed-seed `--seed 1` probes. Severity is ordered from most to least actionable for an AI agent.

<a id="F1"></a>
## F1 (High) — `end_day` advertises "advance until next morning" but is reflection-only

**Evidence**

- `src/farmbench/tools/registry/clock.ts:113-121` describes `end_day` as `"Advance the simulation until the next morning."`
- `src/farmbench/runner/dispatcher.ts:1467-1490` rejects any `end_day` call when `session.reflectionPhase` is false with `NOT_IN_REFLECTION` and `cause: "end_day only closes the reflection window"`.
- Seed-1 dispatcher probe (`probes/probe-clock-core.seed1.out`, `orientation.endDayCode`) observed `NOT_IN_REFLECTION` on a morning session.
- Eleven in-tool advisories point agents at `enablingTool: 'end_day'` for non-reflection recovery: `src/farmbench/tools/harvest-gates.ts:105`, `src/farmbench/tools/registry-work-order-activation.ts:358,409`, `src/farmbench/tools/livestock/registry-livestock.ts:1359`, `src/farmbench/tools/registry/community.ts:1492,1616`, `src/farmbench/tools/registry/market-channels.ts:1052`, `src/farmbench/tools/registry/manure-storage.ts:94`, `src/farmbench/tools/registry/perennial-blocks.ts:61`, `src/farmbench/tools/registry/machinery.ts:226`, `src/farmbench/tools/registry/markets-specialty.ts:1138`.
- The correct non-reflection tool already exists: `advance_one_day` at `src/farmbench/tools/registry/labor.ts:867-879`, description `"Use this outside reflection; end_day is reserved for closing the reflection window..."`.

**Impact:** an agent following the tool description or a rejection hint wastes a round (and can trip the three-strike lock if repeated) before discovering `advance_one_day`.

**Fix**

1. Correct the `end_day` description in `src/farmbench/tools/registry/clock.ts:113-121` to say it closes the reflection window and returns `NOT_IN_REFLECTION` outside reflection; name `advance_one_day` for full-day advances.
2. Replace the eleven `enablingTool: 'end_day'` advisories with `advance_one_day` (or `end_phase` where the intended action is only the next phase).
3. Add a regression assertion in the tool-enabling integrity check that a refusal whose `enablingTool` is `end_day` is only produced inside reflection, and re-run `bun run enabling-tools`.

<a id="F2"></a>
## F2 (Medium) — Observations lack explicit crop-year progress and attempt horizon

**Evidence**

- `buildObservation` publishes `tick`, `yearIndex`, `day`, and `phase` (`src/farmbench/engine/observe.ts:5993-5996`), but the seed-1 probe found no `ticksRemaining`, no `horizonEndAbsoluteDay`, and no `ticksPerCropYear` field.
- The session's attempt horizon exists at `src/farmbench/runner/dispatcher.ts:268,474` and is enforced by `clampSleepToHorizon` (`src/farmbench/runner/dispatcher.ts:869-889`) and the `end_phase`/`advance_one_day` guards (`src/farmbench/runner/dispatcher.ts:1437-1510`), but it is never projected into the agent's observation.
- An agent sees `tick: 0` and `day: 1`; computing "days left in the scored year" requires knowing the hidden 1460-tick constant and the session horizon.

**Fix**

- Add a `horizon` block to `sessionOperatorTelemetry` or `withObservationRounds` (`src/farmbench/runner/dispatcher.ts:624-699`) containing `ticksPerCropYear: TICKS_PER_CROP_YEAR`, `ticksRemainingInYear`, and (when configured) `horizonTicksRemaining` / `horizonEndAbsoluteDay`.
- Alternatively, publish `ticksRemainingInYear` directly in `buildObservation` at `src/farmbench/engine/observe.ts:5993-5996`. Note that this changes observation bytes and may change prompt fingerprints/goldens; version the observation or gate the new field behind the session envelope.

<a id="F3"></a>
## F3 (Low) — `CANONICAL_SYSTEM_ORDER` has three reserved slots and `runTick` only enforces completeness when `expected` is passed

**Evidence**

- `src/farmbench/engine/tick.ts:26-41` lists 16 slots; the seed-1 probe confirmed the 13 live tick systems exclude `clock`, `scoring`, and `observation`.
- `runTick` (`src/farmbench/engine/tick.ts:83-124`) validates and runs the caller-supplied list; with no `expected` it runs any subset (used intentionally by isolated tests).
- `endPhase` (`src/farmbench/engine/facade.ts:344-352`) always passes `standardSystemNames`, so production comparability is preserved.

**Fix**

- Document the reserved slots in the `CANONICAL_SYSTEM_ORDER` comment or add a small test asserting `standardSystemNames(defaultOptions)` equals `CANONICAL_SYSTEM_ORDER` minus the three reporting/clock slots (the existing `tick-completeness` tests already cover the core of this).
- If direct engine callers should never run subsets, require `expected` in the production export and expose an explicit `runIsolatedTick` helper for tests.

<a id="F4"></a>
## F4 (Low) — `PHASE_WINDOWS.startHour/endHour` are not tick-boundary enforcement

**Evidence**

- `SimClock` has no hour field (`src/farmbench/engine/clock.ts:66-74`); phase changes are driven solely by `advancePhase`.
- The hour fields are consumed as duration metadata by `src/farmbench/engine/scheduler/capacity.ts:496-500`, `src/farmbench/engine/market-system.ts:546-547`, and `src/farmbench/engine/automation-effects.ts:812-813`.
- The seeded 1460-tick loop confirmed the tick order and equal phase counts (`probes/probe-clock-core.seed1.out`).

**Fix**

- Clarify in `lat.md/simulation.md#Phase clock` and the `PHASE_WINDOWS` comment that hours are capacity/duration metadata and that a phase ends at its tick boundary. No behavioural change is required unless wall-clock hour stamps are intended to become observable.

<a id="F5"></a>
## F5 (Low) — Committed seed-1 reference artifact is legacy-labelled and unsealed

**Evidence**

- `docs/reference/scripted-year-baseline.json` has `days: 365`, `years: 1`, seed 1 `outcome: "completed"` and `finalHash: "362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b"`, but declares `ruleset: "standard"` and contains no `artifactHash`.
- Current `resolveRunConfig` forces `rulesetId: "realism_v1"` (`src/farmbench/engine/run-config.ts`).
- `scripts/reference-year.ts` now writes `artifactHash` and `scripts/reference-year-common.ts` documents the legacy label.

**Fix**

- Regenerate and commit the artifact with `bun run reference:year` (this is a 365-day per-seed run).
- Tighten `scripts/check-reference-year.ts` to require `artifactHash` and the current `realism_v1` label once the regenerated artifact is committed, so year-scale evidence cannot silently drift.

<a id="F6"></a>
## F6 (Low) — `wake_in_days: 1` is advertised as sleep but degrades to one phase

**Evidence**

- `src/farmbench/tools/registry/clock.ts:25-28` describes `wake_in_days=1-30` as a multi-day sleep.
- `parseSleepRequest` (`src/farmbench/runner/phase-controller.ts:41-58`) returns `null` for values `<= 1`, and the dispatcher then calls `advanceInteractivePhase` (one phase tick, not one day).
- `lat.md/simulation.md#Sleep and multi-day advance` states that `wake_in_days` must be greater than 1 for sleep.

**Fix**

- Align the tool description with the parser: state `wake_in_days=2-30` for sleep and `1`/omitted for a single-phase advance. Alternatively, raise the tool schema minimum to 2 and keep `1` only as a compatibility alias for single-phase.

## Summary

Core clock mechanics passed every probe. F1 is the only defect likely to change an agent's immediate action loop; F2 is an observability gap; F3–F6 are contract/documentation/evidence-quality issues. None of these break the 1460-tick clock itself.

