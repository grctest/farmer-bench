# Stage 2 — Canonical order

**Question:** does `CANONICAL_SYSTEM_ORDER` place the producer system (agronomy)
before the consumer system (scheduler)?

**Verdict: no.** The frozen order puts `scheduler` at slot 3 and `agronomy` at
slot 4. The order is fixed and validated, but it is inverted for the exact
producer/consumer pair in this lens.

## Design intent (lat.md, non-test docs)

- `lat.md/simulation.md#Tick ordering` — "one choke point runs every phase tick
  in canonical order"; it explicitly lists "clock through climate,
  **scheduler, agronomy**, livestock, markets, finance, and the reporting
  passes" (simulation.md:19–23). The document guarantees a *fixed* order and
  a validated system set; it never states a producer-before-consumer guarantee.
- `lat.md/architecture.md#Rulesets and comparability` — one pinned realism
  system set; `assertSameSystemSet` rejects added or dropped systems so runs are
  comparable (architecture.md:43–49).
- `lat.md/design-decisions.md#Comparability contracts` — sixteen named slots,
  validator rejects unknown/duplicate/out-of-order systems (design-decisions.md:21–27).

## Source-verified trace

1. `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (26–43):
   `clock`(0), `climate`(1), `events`(2), **`scheduler`(3)**,
   **`agronomy`(4)**, `livestock`(5), `apiary`(6), `aquaculture`(7),
   `machinery`(8), `labor`(9), `markets`(10), `supplyShocks`(11),
   `competitors`(12), `finance`(13), `scoring`(14), `observation`(15).
2. `tick.ts#SYSTEM_INDEX` (61–63) maps names to those indices;
   private `validateSystemOrder` (144–163) rejects unknown, duplicate or
   decreasing-index systems; `assertSameSystemSet` (127–141) rejects a missing
   or extra name. Both have live callers in `runTick` (91, 93).
3. `src/farmbench/engine/systems.ts#standardSystemNames` (131–149) lists
   `scheduler` (137) then `agronomy` (138).
   `src/farmbench/engine/systems.ts#createStandardSystems` (152–220) pushes
   `createSchedulerSystem` (160–174) then `createAgronomySystem` (175–181).
4. Live caller chain: `facade.ts#endPhase` (297–347) resolves the cached or
   freshly assembled set at line 319 and the expected names at 326–328, then
   calls `runTick` at 340–342. Tool path:
   `runner/phase-advance.ts#advanceSessionPhase` (116) → `endPhase` → `runTick`.
   So the assembled, validated, executed order is scheduler-before-agronomy on
   every phase of the season.

## What works

- The order is genuinely frozen, validated and single-sourced; there is no
  divergent ad-hoc ordering in the dispatcher, facade or runner.
- `assertSameSystemSet` makes no-op / provider / shock runs physically
  comparable (architecture.md intent is honoured).
- Other cross-system pairs do follow producer-before-consumer: `climate` (1) →
  `agronomy` (4), `events` (2) → `agronomy` (4), `markets` (10) → `finance` (13).

## What is broken / missing for an agent

- **F1 (High):** consumer precedes producer. Agronomy's trafficability write
  (agronomy.ts:1562) cannot be read by the scheduler (scheduler/index.ts:971)
  in the same tick.
- The docs describe the inverted order as the canonical fact rather than
  documenting the intended producer-before-consumer property, so an agent
  reading `simulation.md#Tick ordering` would reasonably conclude scheduling
  sees the current tick's trafficability when it does not.

## Fix

See [F1 in findings-and-fixes.md](findings-and-fixes.md): reorder the tuple (and
both assembly sites and the doc) so `agronomy` precedes `scheduler`, or introduce
a read-time effective-trafficability authority so the consumer no longer depends
on slot position. Reordering is a hash-visible comparability change.
