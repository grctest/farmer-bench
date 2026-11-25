# Stage 2 — Seedbank and carryover

## Stage verdict

Partially functional. Seedbank and carryover are real persisted fields advanced by a live Night caller, but the escape/control cadence is per-tick while the design describes per-day units, and the "recently weeded" control signal has no expiry (source-verified; runtime not re-probed).

## Scope

Trace `createAgronomySystem` into `advanceWeedSeedbank` and `decayHerbicideCarryover`; verify escape/control inputs, cover-crop effects, organic-matter decay, per-tick versus per-day units, and persistence across the year boundary.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Agronomy advance is a Night system reached from `src/farmbench/engine/systems.ts#createStandardSystems`, not a directly registered tool; orientation reads are in `observabilityToolEntries`. | source-verified |
| Provider schema / fallback / aliases | No direct tool writes these fields; view through `get_field_status`. | source-verified |
| Dispatcher validation | `invokeTool` routes orientation reads; Night mutation bypasses the dispatcher. | source-verified |
| Handler | `src/farmbench/engine/agronomy.ts#createAgronomySystem` advance body. | source-verified |
| Engine mutation | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (+0.06 escape, +0.01 baseline, −0.18 control, −0.05 cover); `#decayHerbicideCarryover` (daily 0.02 + OM×0.006, exponent `days`). Live caller at `src/farmbench/engine/agronomy.ts:736-754` computes `weedControl = weededRecently(...)`. | source-verified |
| Scheduler / Night caller | `createAgronomySystem` runs on the tick pipeline; source-only, no runtime verification. | source-verified |
| Persisted state / invariants | `field.weedSeedbank`, `field.herbicideCarryover` written at `agronomy.ts:826,988`; bounded to 0..1; invariants at `assertStateInvariants`. | source-verified |
| Observation | `buildObservation` / `get_field_status`. | source-verified |
| Ledger / NAV / scoring | `weedSeedbank` feeds `seedbankPenalty` at `src/farmbench/engine/agronomy.ts#createAgronomySystem:406,421`; no direct ledger write. | source-verified |

## Positive path

With a standing crop and no completed weed order, each agronomy tick applies `advanceWeedSeedbank({escaped:true})`; a cover crop adds another −0.05; carryover decays as `current*(1-daily)^days` with organic matter accelerating decay.

## Negative / guard path

`advanceWeedSeedbank` clamps input to 0..1; `decayHerbicideCarryover` throws a `RangeError` on negative or non-finite inputs; a completed weed order sets `controlled:true`. The guard is stale: `weededRecently` never expires (WF-08).

## Citations

`src/farmbench/engine/soil.ts#advanceWeedSeedbank` (:1066), `#decayHerbicideCarryover` (:1135), `#projectWeedSeedbank` (:1084); `src/farmbench/engine/agronomy.ts:736-754`, `#createAgronomySystem`, `weededRecently` (:197).

## Stage findings

- **WF-02 — High — still-open (source-verified):** per-tick escape growth of 0.06 has no day reconciliation in the caller; four ticks/day imply saturation in roughly five days without control. Fix at `src/farmbench/engine/agronomy.ts:736` (normalize per-day inputs) and/or `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (accept a `days` parameter).
- **WF-08 — Medium — still-open (source-verified):** `weededRecently` at `src/farmbench/engine/agronomy.ts:197` accepts any completed weed order with no time window, so a single pass suppresses escape forever.
