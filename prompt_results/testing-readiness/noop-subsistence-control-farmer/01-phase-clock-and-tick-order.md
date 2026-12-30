# Phase clock, tick ordering, and invariants

## Intent

- `lat.md/simulation.md#Phase clock` defines four interactive phases per day (morning, afternoon, evening and non-interactive night) with the night left to settlement. `lat.md/simulation.md#Tick ordering` requires one choke point and an exact canonical system set.
- `lat.md/simulation.md#Absolute day and horizons` fixes 365 days × 4 phases = 1,460 ticks per crop year.
- `lat.md/architecture.md#Run lifecycle` requires the same `runTick` path for no-op, provider and shock runs.

## Source verification

- `src/farmbench/core/calendar.ts` pins `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4` and `TICKS_PER_CROP_YEAR = 1460`.
- `src/farmbench/engine/clock.ts#advancePhase` rolls day 365 into the next year index.
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (line 26) fixes the sixteen slots: `clock`, `climate`, `events`, `scheduler`, `agronomy`, `livestock`, `apiary`, `aquaculture`, `machinery`, `labor`, `markets`, `supplyShocks`, `competitors`, `finance`, `scoring`, `observation`.
- `src/farmbench/engine/tick.ts#runTick` (line 83) advances the clock, checks `assertSameSystemSet` when `expected` is supplied, rejects unknown/duplicate/out-of-order systems via `validateSystemOrder`, runs the systems, and calls `assertSummaryInvariants` on every tick and `assertStateInvariants` when validation is enabled.
- `src/farmbench/engine/facade.ts#endPhase` (line 300) assembles the system set, asserts the expected names, validates on Night close (or with `validateAlways`), freezes a bankrupt run, and delegates to `runTick`.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256) is the full hub; `assertSummaryInvariants` (line 282) is the cheap per-tick tier.
- `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase` (line 229) calls `advanceSessionPhase` once for morning/afternoon and twice from evening: evening→night and night→morning. The Night tick is therefore committed individually rather than silently skipped.
- `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (line 35) requests `years * 1460` steps, loops with `end_phase`/`end_day`, and stops early on `bankruptcyReason`.

## Runtime probe (seed 1)

- Manual public-tool season: `bun /tmp/noop-manual-probe.ts --days=365 --grid=10` (the 10 m gridRef was used only to make 1,460 ticks finish; see note below).
- Result: 1,304 ticks / 326 full days were committed before bankruptcy stopped the season at day 327 morning. Every phase was seen (`afternoon`, `evening`, `night`, `morning`).
- Observed step deltas: `morning→afternoon = 1 tick`, `afternoon→evening = 1 tick`, `evening→morning = 2 ticks` (the Night phase plus the next morning), exactly as `advanceInteractivePhase` specifies. No unexpected jump or skipped tick occurred.
- 10-day prefix: 1 m and 10 m runs both reached day 11 morning at tick 40 with identical cash (9,844,622 cents), debt (0), operating line (5,000,000), holding NAV (22,055,442) and 82 postings.
- Multi-day sleep probe: `end_phase` with `{wake_in_days: 3, interrupt: 'none'}` returned `OK` and moved day 1 morning (tick 0) to day 4 morning (tick 12): 3 simulated days, 3 reflections skipped, `wakeReason: completed`. Every skipped day committed its normal phase ticks.
- Canonical order observed for the session: `['climate','events','scheduler','agronomy','livestock','apiary','aquaculture','machinery','labor','markets','supplyShocks','competitors','finance']` — the exact `standardSystemNames` subset (clock, scoring and observation are reserved outside the system list).
- No invariant assertion failed on any tick; `endPhase` validates the full hub at each Night close and the run completed with `ledgerBalanced = true`.

## Note on the gridRef acceleration

`src/farmbench/engine/scenario.ts` uses 1 m grid refs in the starting state (`buildStartingState` comment at line 723), and `src/farmbench/engine/run-config.ts#resolveSpatialConfig` accepts 1/5/10 m without the opening gridRef consuming it. For the 365-day mechanics probe only, the probe rewrote `field.gridRef` to 10 m. The default 1 m run was also started (`bun run farmbench run --seed 1`), but a 1 m agronomy tick is ~5–9 s in this environment; the full 1 m run did not finish in the audit window. The 10-day equivalence above and the finance-only nature of the no-op milestones mean the 10 m result is a reliable mechanics proxy, not a substitute for the committed score floor.

## Verdict

- Phase clock: **pass** (all four phases and the evening→night→morning cascade commit; no drift).
- Tick order and system set: **pass** (canonical set and order enforced; no divergence).
- Invariants: **pass** on the exercised path; full hub passed at every Night close.
- Default 1 m full-year replay: **not completed** (environment latency) — see [verification.md](verification.md).
