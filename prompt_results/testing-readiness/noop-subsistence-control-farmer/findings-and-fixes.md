# Findings and fixes - no-op / subsistence control farmer

Ranked by severity. Prior-report leads were re-derived from current source; a
resolved one is noted once at the end.

## 1. LOW - The no-op band permits a positive terminal multiple, so it is not a score floor

- Evidence class: source-verified.
- `src/farmbench/runner/lifecycle-drivers.ts:299-303` - `DRIVER_BANDS` for
  `noop_loop`/`null` is 0.5-1.5 terminal-NAV ratio, `basis:
  'provisional-interim'`; `driverWithinBand` raises only outside that range.
- Why it matters: a do-nothing farm ending at 1.2x opening NAV would pass, so a
  positive no-op result (revaluation, an unbooked liability) hides inside the
  band instead of failing the control.
- Fix: split the band by basis and tighten the holding upper bound to <= 1.0
  (a no-action year may not create value), keeping the forced basis as the
  downside guard; record the measured full-year ratio when one is available.
- Positive regression: a no-op year with unchanged assets reports ratio <= 1.0.
- Negative regression: a scripted active year is still allowed above 1.0.

## 2. LOW - The no-op CLI result drops the forced basis, the score and the bankruptcy reason

- Evidence class: source-verified.
- `src/farmbench/runner/dispatcher-scripted.ts:105-114` returns only
  `seed`, `steps`, `finalHash`, `navCents` (holding basis from
  `snapshot(session.run)`), and optional provenance labels. `navBasis`,
  `openingBases`/`terminalBases`, `outcome` and `bankruptcyReason` are not
  returned, and `run.ts` prints that object verbatim.
- Why it matters: the prompt asks for a control that establishes the score
  floor and verifies bankruptcy consistency; a run that reports only holding
  NAV cannot show the forced-liquidation floor or why a run terminated.
- Fix: extend `DispatcherScriptedResult` (and the CLI printout) with
  `navBasis`, `score` from `scoreFarmRun`, and `bankruptcyReason` from the
  final state.
- Positive regression: a no-op run prints both bases and `outcome`.
- Negative regression: a bankrupt no-op prints `bankrupt` with its reason.

## 3. LOW - The no-op CLI control is never persisted, so its snapshots/run store/archive are untested

- Evidence class: source-verified.
- `src/farmbench/cli/commands/run.ts:329-331` calls `persistScoredRun` only when
  `driver === 'scripted_farm_year'`; `runDispatcherNoopYears` takes no
  persistence option. No run store or archive is written for the no-op.
- Why it matters: the prompt explicitly lists persistence as a control area;
  replay, archive verification and snapshot integrity are exercised by other
  drivers, but not by the baseline that every other scenario is compared to.
- Fix: persist the no-op when a `--save`/data-dir option is supplied (it is a
  cheap deterministic artifact), or state in the prompt/docs that the no-op is
  intentionally ephemeral.
- Positive regression: `farmbench run --seed 1` writes a store that
  `farmbench replay` and `verify-run` accept.
- Negative regression: no file is written by default.

## 4. INFO - `end_day` is a reflection-window closer, not a general day advance

- Evidence class: runtime-probed.
- After Night, the session opens a reflection window and `end_phase` is refused
  with `PHASE_NOT_ALLOWED` until `end_day` runs; in the morning `end_day`
  returns `NOT_IN_REFLECTION` and names `advance_one_day`/`end_phase`. A
  multi-day sleep requested during reflection is also refused, while from the
  morning `end_phase {wake_in_days:2}` simulated 2 days/8 ticks and skipped 2
  reflections.
- Why it matters: an agent that treats `end_day` as "skip to tomorrow" will
  stall or waste rounds; the no-op driver's
  `reflectionPhase ? 'end_day' : 'end_phase'` is the correct pattern.
- Fix: none in code - the refusals are correct. Tighten the tool description
  for `end_day` (`registry/clock.ts:117`) to say it closes the reflection
  window only.

## 5. INFO - The golden canary pins 24 ticks, not a full no-op year

- Evidence class: committed-artifact.
- `tests/golden/canary-hashes.ts` holds `NOOP_GOLDEN_TICKS = 24`, every tick hash
  and the final clock (day 7 morning); `lat.md/testing.md#Golden runs` records
  that full-year shards were removed for runtime cost.
- Why it matters: drift after tick 24 is not caught by the canary; long-horizon
  coverage rests on nightly double-runs, property suites and the reference-year
  artifact.
- Fix: none required; keep the reference-year check in the release chain.

## 6. INFO - A full no-op year is expensive to run

- Evidence class: runtime-probed (attempt).
- `bun src/farmbench/cli.ts run --seed 1 --years 1` was still running after
  ~23 CPU minutes (1,460 ticks at roughly one second each) and was lost when the
  environment crashed; the full-year result is therefore not re-probed.
- Why it matters: the control is cheap in code but not in wall clock, which
  limits how often it can be run in review.
- Fix: none required for correctness; if a faster control is wanted, run the
  24-tick canary plus a scored short window, which this report did.

## Prior lead not re-verified

- The prior "upkeep deferral age resets at the year boundary" note is a
  multi-year concern outside this one-year control; it was not re-verified
  here and is not claimed fixed or open.
