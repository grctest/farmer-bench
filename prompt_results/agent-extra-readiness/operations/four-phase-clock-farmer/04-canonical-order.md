# 4. Canonical order — systems invoked in documented order

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/simulation.md#Tick ordering` — one choke point runs every phase tick in canonical order; `lat.md/architecture.md#Rulesets and comparability` — `runTick` throws on system-set divergence.

## Evidence

- **source-verified** — `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (16 slots: clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation); `runTick:99-101` iterates `systems` in order after advancing the clock at 95-98; `validateSystemOrder:130-149` rejects unknown/duplicate/out-of-order names.
- **runtime-probed** — `CANONICAL_SYSTEM_ORDER.length === 16`; `runTick(state, [], {})` with no `expected` did not throw; `runTick(state, [], {}, ['clock'])` threw `tick systems must match the expected set exactly; missing [clock], extra []`.

## What works

The order is iterated on every tick and validated; exact-set comparison is live when a caller supplies `expected`.

## What is broken / missing

`assertSameSystemSet` is invoked only when `expected !== undefined` (`tick.ts:87-89`), so a caller can omit it and pass a subset silently (FC-01, Medium). This contradicts the unconditional wording in `lat.md/architecture.md#Rulesets and comparability`.

## Fix

Make `expected` mandatory for production callers or default it to `standardSystemNames` when omitted.
