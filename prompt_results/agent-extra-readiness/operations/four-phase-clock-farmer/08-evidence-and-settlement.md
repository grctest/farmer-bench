# 8. Evidence — is the 1460-tick count cosmetic?

**Verdict: PARTIAL**

## Evidence

- `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` requests `years * 1460` steps and reports `finalHash`/`navCents` (documented at `lat.md/runner-internals.md#Scripted dispatch`).
- `src/farmbench/engine/clock.ts:82-97` — `clockAtTick` reconstructs year/day/phase from any persisted tick, so tick evidence is reconcilable.
- No fixed-seed run artifact was captured (FC-04).

## What works

- The tick base is used by horizons and replay, not just published as a constant.

## What is broken or missing for an AI agent

- No runtime proof of 1460 committed ticks in this environment.

## Fix

- Capture a seed-1 trace and reconcile `clock.ticks` at day 365/night against `TICKS_PER_CROP_YEAR`.

