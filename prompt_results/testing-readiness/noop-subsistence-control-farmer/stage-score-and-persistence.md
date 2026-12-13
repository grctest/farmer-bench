# Stage: score floor and persistence

Design intent from `lat.md/scoring.md` (NAV and outcomes, Rankability),
`lat.md/persistence.md` (Run store, Manifests and archives),
`lat.md/persistence-formats.md` and `lat.md/validity.md` (Baselines).

## Score floor

`src/farmbench/engine/scoring.ts#scoreFarmRun` (1320-1375) always computes both
bases and returns both:

- opening is always the **holding** mark (`opening = adjustedOpeningHolding`);
- terminal is the holding mark only for a `completed` outcome, otherwise the
  **forced-liquidation** mark (`terminalBasis`, 1348-1350);
- bankruptcy is authoritative: a caller-supplied `completed` cannot select the
  holding basis for a bankrupt terminal (`bankrupt` at 1329-1331);
- `profitCents = terminal.total - opening.total`, and `profitable` is strictly
  `profitCents > 0` (1367-1375).

`src/farmbench/engine/facade.ts#snapshot` (435-443) returns
`{clock, stateHash, navCents, navBasis}`; `navSnapshot` (399-406) picks `forced`
when bankrupt and `holding` otherwise, so a snapshot cannot silently change
basis.

### Committed reference values

`src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` (110-133)
records the shipped no-op ("null") result for seed 1: `navCents: 12_083_605`,
outcome `completed`, final hash
`26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`.
Against the canonical opening NAV of `35_110_638` cents published in
`docs/reference/scripted-year-baseline.json:18` that is a loss of 23,027,033
cents. These are committed drift sentinels recomputed by the strict baseline
gate at release - **not values measured in this audit**.

Context from the same artifact: the scripted (non-no-op) driver is unprofitable
on all three published seeds (profits -23,045,970 / -27,508,202 / -16,597,981
cents, `scripted-year-baseline.json:14-45`). The no-op is a floor, not a
profitability claim.

## Persistence: the control does not exercise it

- `farmbench run` with the default `noop_loop` driver prints a JSON result but
  creates no run store, manifest or archive.
  `src/farmbench/cli/commands/run.ts:295-320` calls `persistScoredRun` only for
  `scripted_farm_year`; the README states the no-op command does not create a
  scored run archive.
- `runDispatcherNoopYears` builds a session with no store and never calls
  `commitSessionPhase` (`dispatcher-scripted.ts:74-98`).
- The manual public-tool path `src/farmbench/runner/play.ts` likewise runs an
  in-memory `PlaySession`; it exposes briefing/calls/phase/day but no store
  commit.

So snapshots, run store and archive opening/closing are **not** verified by
this control; they are covered elsewhere (`persistence.md`, `verify-run`).
That gap is finding N-10-02.

## Idle observation

Even an idle agent gets a non-empty observation: `buildObservation` always adds
`crewHint` from `crewStrategyHint` (`observe.ts:3680`, field typed at 2311),
which for zero hired hands says a solo run is viable and `hire_worker` is
optional; it also publishes up to eight `opportunities` from
`visibleProfitOpportunities` (capped by `MAX_OBSERVED_OPPORTUNITIES`), notices,
deadlines and the 14-day cash runway. An idle no-op therefore still sees its
obligations and levers rather than an empty prompt - the exact opening entries
are not re-probed.
