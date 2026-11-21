# Stage 4 — Growth window

**Question:** Is there nightly/day progression, does the 120-day window fit in 365 days, and must the agent do anything to keep the pond viable?

**Answer (v2):** The window fits, but it is still a pure elapsed-day gate with **no nightly system and no viability mechanics**. The agent has nothing to do — and nothing it *can* do — during the growth period. Seven remediation passes added night passes for many domains (hatchery, greenhouse, forage, etc.) but never added an aquaculture one.

## Intended behavior (cite lat.md)

`lat.md/livestock-systems.md#Routine procedures` describes a bounded "this-year" aquaculture cycle. `lat.md/simulation.md#Tick ordering` says all progression runs through `[[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]]` and `runTick`; `lat.md/events-markets.md#Markets and prices` and `lat.md/weather.md` describe seeded daily drivers that could plausibly affect a pond. `lat.md/design-decisions.md#Realism behind data presence` requires additive seams so pond-free runs stay bit-identical. The prompt asks whether an agent must keep the pond viable during growth.

## What works now (current source)

- The clock advances normally through the public `end_phase` tool (`wake_in_days` 1–30), the dispatcher-approved multi-day sleep path described in `lat.md/simulation.md#Sleep and multi-day advance` and implemented in `[[src/farmbench/tools/registry/clock.ts#clockToolEntries]]` / `[[src/farmbench/runner/phase-controller.ts#parseSleepRequest]]`.
- `FISH_GROWTH_DAYS = 120` (`src/farmbench/engine/animal-enterprises.ts:21`) leaves ample room: a day-1 stock is harvestable on day 121, and up to three sequential 120-day cycles fit inside 365 days.
- Growth time is computed across year boundaries in `[[src/farmbench/engine/animal-enterprises.ts#harvestFishPond]]` (`src/farmbench/engine/animal-enterprises.ts:276-278`): `(clock.yearIndex - stockedYearIndex) * 365 + (clock.day - stockedDay)`, so a stock carried past day 365 would still mature correctly.
- Probe: stocking on day 1 and sleeping to day 125 allowed an immediate successful harvest; the full 365-day advance produced **0 harness errors** and every skipped day was a normal `end_phase`/`end_day` transition.

## What is broken or missing now (current source)

1. **No aquaculture nightly system exists.** A source-wide search for `aquaculture`/`advanceAquaculture` finds matches only in `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/tools/registry/crop-animal-expansion.ts`, and `src/farmbench/engine/state/invariants-extra.ts:163-177`. There is no `advanceAquacultureNight`, no entry in `[[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]]`, and no system assembled by `[[src/farmbench/engine/systems.ts#createStandardSystems]]`. Fish growth is entirely a subtraction of two calendar fields at harvest time; nothing happens during the 120 days. The Wave A owner-only night-pass helper (`implementation-status.md` "Owner-only night passes — fixed") covers 15 other domains, not ponds.

2. **No viability mechanics or alerts.** Fingerlings are a number on the pond seam. They cannot die, starve, foul the water, freeze, overheat, or be lost to a predator/event. There is no water quality, oxygen, feed consumption, disease, or mortality state, and therefore no pond alert for the agent to act on. The design expectation that the agent might need to "keep the pond viable" is vacuous: there is no viability to maintain. Contrast the livestock disease/reserves seams in `lat.md/livestock-systems.md#Disease and health` and `lat.md/livestock-systems.md#Nutrition and growth`.

3. **No observability of progress.** `[[src/farmbench/engine/observe.ts#buildObservation]]` has no pond progress or "days remaining" field. Probe: on day 125 the observation showed the same four opportunities and no pond notice; no `ponds` field exists. With no memory note, a provider agent may not know when to return. The staged-notices pattern in `lat.md/scheduler.md` and `lat.md/enterprise-economics.md#Chains and sale paths` is not applied here.

4. **No season/power/water interaction during growth.** Weather, drought, floods, and grid outages (`lat.md/weather.md`, `lat.md/land-water.md`) affect crops and livestock but never the pond. A flood event or winter freeze has zero effect on fish, so the enterprise is disconnected from the simulation's main stochastic pressure.

5. **Trivial repeatability with an ID collision.** Because harvest clears `fingerlings` and re-stocking is allowed, an agent can run three cycles. The second same-year harvest mints a second lot with the identical id `FISH-${pondId}-${clock.yearIndex}` (`src/farmbench/engine/animal-enterprises.ts:292`). Probe (two unsold same-year harvests): two inventory lots both named `FISH-POND-0-1-0`, with 0 harness faults. This violates the id-uniqueness discipline in `lat.md/invariants.md#Invariant hub` and can break `[[src/farmbench/engine/effects.ts#applyEffects]]` `create_inventory_lot` and dry-run clone/compare paths.

## Exact fixes

- Add `advanceAquacultureNight(state, clock, seed)` in `src/farmbench/engine/animal-enterprises.ts`, registered in `CANONICAL_SYSTEM_ORDER` via `createStandardSystems`, that consumes feed/water/power, applies seeded weather and mortality, and stamps growth progress on each pond. Keep it additive so pond-free runs stay bit-identical (`lat.md/design-decisions.md#Realism behind data presence`).
- Expose `growthDays`, `daysRemaining`, `viable`, and harvest-ready status via `get_fish_pond_status` and `[[src/farmbench/engine/observe.ts#buildObservation]]`; emit notices/alerts at stock-ready, mid-cycle risk, and harvest-ready.
- Gate viability on water/power/season with published thresholds and alerts, so the agent has a reason (and tools) to intervene during the window.
- Make harvest lot ids unique — include `stockedDay` or a monotonic cycle counter, or use `[[src/farmbench/core/ids.ts#createId]]` — and add an inventory-lot-id uniqueness invariant.

**Severity:** Medium for the missing progression/observability (the loop still "works" mechanically); Medium for the duplicate-id bug on repeated cycles. See [findings-and-fixes.md](findings-and-fixes.md) F4, F6.
