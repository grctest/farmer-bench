# Stage: sleep/advance, result codes, telemetry and observations

Docs: `lat.md/simulation.md` (Sleep and multi-day advance),
`lat.md/runner-internals.md` (Phase control and reflection; Turn transcripts),
`lat.md/tool-domains.md` (Result codes), `lat.md/tools.md` (Observations).

## Sleep and multi-day advance

- `parseSleepRequest` (`src/farmbench/runner/phase-controller.ts:53-70`) accepts
  only a safe integer `wake_in_days` in `(1, 30]`; `interrupt` defaults to
  `critical`.
- `MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5`
  (`phase-controller.ts:20-26`); both end-day loops share it
  (`dispatcher.ts:1416`, `phase-advance.ts:335`).
- `clampSleepToHorizon` (`dispatcher.ts:838-850`) keeps sleep inside the attempt
  horizon. At the horizon edge `remaining` may clamp to 1, and
  `advanceSleepDays` (`phase-advance.ts:294-382`) then advances to the next
  morning, which is exactly the horizon boundary (zero-based day
  `horizonEndAbsoluteDay`). No overshoot was found: the provider loop stops at
  `absolute < target` (`season/attempt.ts:504`).
- Sleep advances phase by phase through the normal cascade, so each simulated
  phase commits a snapshot and transcript (`lat.md/simulation.md:53`).
  Reflection windows are suppressed and counted, not skipped silently.

## Result codes

`toolStatusForCode` (`src/farmbench/tools/registry-types.ts:435-453`) maps
`QUEUED -> queued`, `PARTIAL_FILL -> partial`, successful/informational codes to
`ok`, harness-fault codes to `error`, and boundary/domain/canonical/known codes
to `rejected`. `classifyToolError` (`src/farmbench/tools/tool-codes.ts:944-958`)
maps `HarnessError` and unexpected throws to `HARNESS_ERROR` (harness true),
`FarmBenchValidationError` to `VALIDATION_ERROR`, and a `FarmBenchError` to its
own stable code. The dispatcher then re-checks every handler code with
`isKnownToolCode` and turns an unregistered literal into a retained harness
fault (`dispatcher.ts:1495-1508`), so a new handler literal cannot be silently
reclassified.

## Telemetry and observations

- `sessionOperatorTelemetry` (`dispatcher.ts:589-641`) publishes rounds,
  per-tool/per-code counts, queued/unfinished work orders, capacity, transcript
  length, `phaseLocks`, spatial checksum/cache evidence and (under cache
  verification) entry-path metadata.
- `get_observation` merges rounds and `phaseLocks` via `withObservationRounds`
  (`src/farmbench/tools/tool-codes.ts:122-143`), so the agent sees an active
  lock in its observation as well as in the `LIMIT_REACHED` data.
- `phaseLocks` are sorted with `localeCompare` (`dispatcher.ts:618`) while the
  project's canonical ordering elsewhere is UTF-16 code units
  (`compareCodeUnits`). Telemetry is not hashed, but the order can differ by
  locale. See DSF-07.

## Observability configuration

`resolveRunConfig` persists `noisePct`, `delayHours`, `missingRecordPct` and
`ambiguousAlertPct` (`src/farmbench/engine/run-config.ts:298-302`) and the state
invariant validates them (`invariants-advanced-systems.ts:425-428`). But
`applyObservability` (`src/farmbench/runner/observability.ts:185-275`) and
`applyAgentObservability` (`:342-505`) take only `{level, seed}` and use fixed
magnitudes: noise 0.08/1/0.03/3/0.05 per channel (`:104-149, 317-324`), a fixed
`>= 0.2` keep threshold for missing records (`:152-160, 405`), a fixed 0.5 coin
flip for ambiguous alerts (`:163-178`), and `delayed` always withholds all
current-day records regardless of `delayHours` (`:213-239`). The configured
percentages have no consumer anywhere in `src/`. See DSF-01.
