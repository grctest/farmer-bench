# Seam ordering farmer - audit index

Prompt: `prompts/extra-prompts/interaction/07-seam-ordering-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: same-tick producers run before consumers in the canonical order.
Audit mode: source-only (no dispatcher probe, no live provider, no full test suite).

## Verdict

**PARTIAL PASS - ordering machinery is live and strict, but the audited
producer-before-consumer guarantee does not hold for the scheduler<-agronomy
trafficability pair.**

The canonical order, the single tick choke point, the exact-set assertion and
the order validator are all real and exercised by the live session path. The
seam the prompt asks about is real too: `scheduler` runs before `agronomy` in
`CANONICAL_SYSTEM_ORDER`, and the scheduler's dispatch, pause, resume and
breakdown-recovery gates read `field.trafficable`, which only agronomy writes
during a season. Within one tick the scheduler therefore acts on the value left
by the previous tick's agronomy pass, not on the value agronomy computes in the
same tick. Two consumers in one tick can see two different vintages: the
machinery repair-resume path runs after agronomy and sees the fresh flag. The
observation field documented as the writer tick is stamped from the read clock,
so an agent cannot detect the lag from the observation.

Severity counts: 0 Critical, 1 High, 2 Medium, 4 Low.

## Economic result

Not a profitability audit. The inversion is bounded to one phase per
transition, so it is unlikely to move a season's NAV materially, but it wastes
fuel, wear and soil structure whenever a field becomes untrafficable during a
tick (flood onset, saturation from the agent's own mid-phase actions, frozen
ground) and delays reopened ground by one phase. No model-provider run was made.

## Technical result (short form)

- Order: `clock, climate, events, scheduler, agronomy, livestock, apiary,
  aquaculture, machinery, labor, markets, supplyShocks, competitors, finance,
  scoring, observation` - `src/farmbench/engine/tick.ts:33-50`; scheduler index
  3, agronomy index 4.
- Driver: `runTick` validates the supplied array against that index and runs it
  sequentially - `tick.ts:87-163`; the live caller passes the assembled standard
  set plus expected names - `src/farmbench/engine/facade.ts:344`,
  `src/farmbench/runner/phase-advance.ts:116`.
- Producer: `createAgronomySystem` writes `field.trafficable` -
  `src/farmbench/engine/agronomy.ts:1227`, `1430-1444`, `1534`.
- Consumer: `runScheduler` reads it at four gates -
  `src/farmbench/engine/scheduler/index.ts:965-968`, `1235-1238`,
  `1724-1727`, `1803-1806`, plus the work-window gate at `623-635`.
- Same-tick dependency: unmet for scheduler, met for machinery
  (`src/farmbench/engine/machinery-system.ts:1115`).
- Determinism: stateless seed-addressed RNG (`src/farmbench/core/rng.ts`,
  `lat.md/simulation.md:25-31`); no `Math.random`/wall-clock in the engine
  (grep, comments only).
- Season-level evidence: not produced (runtime not re-probed per batch rules).

## Evidence basis

- source-verified: every finding cites `file:symbol` with its live-caller
  chain. That is the prompt's first evidence option.
- runtime-probed: none. The batch rules forbid running the app, dispatcher
  probes or the full check chain, so runtime behaviour is marked "not
  re-probed". Fixed setup for any future probe: `--seed 1` (the prompt's
  example seed), current realism ruleset, standard diversified starting farm,
  365 days, hash the final state and compare two runs.
- historical: prior reports in this folder were not copied. The implementation
  register entry `FIX-HEAT-SPLIT` was treated as a lead only and is not a finding
  here.

## Documents

| File | Covers | Prompt stage |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Cross-system state visible before/after a tick | 1 |
| [02-canonical-order.md](02-canonical-order.md) | `CANONICAL_SYSTEM_ORDER` and slot positions | 2 |
| [03-tick-driver.md](03-tick-driver.md) | `runTick`, its callers, order enforcement | 3 |
| [04-producer-system.md](04-producer-system.md) | `createAgronomySystem` trafficability write | 4 |
| [05-consumer-system.md](05-consumer-system.md) | `runScheduler` trafficability reads | 5 |
| [06-same-tick-dependency.md](06-same-tick-dependency.md) | Does the consumer see the new value? | 6 |
| [07-determinism-replay.md](07-determinism-replay.md) | Seed-addressed replay determinism | 7 |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Is the ordering observable or cosmetic? | 8 |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, exact fixes, regressions | all |
| [verification.md](verification.md) | What was read, what was not run | - |
