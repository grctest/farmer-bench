# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show the reserve constraining dispatch in settled work, or is reported capacity cosmetic?

## What works

- **source-verified** the reserve is not cosmetic: it is subtracted in the activation gate and the scheduler's working-hours pass (`registry-work-order-activation.ts:1019-1030`; `scheduler/index.ts:708-711`), so orders queue when the reserve leaves too few hours.
- **source-verified** the capacity tool and the observation use the same derivation functions, so the reported reserve/hours are the engine's values.
- **source-verified** truck/machine caps are in the dispatch path, not only in reporting.

## Gaps

- The report's `schedulableCrew` is not the free remainder (bound operators not netted), so "reported capacity" and "what dispatch can bind" disagree exactly as the prompt suspects; only `schedulableMachines` is netted.
- No committed test asserts `get_action_capacity` parity with the activation gate's slot math.

## Fix

- Add the netting (stage 2) and a test comparing `get_action_capacity` free slots with the number of orders the gate can activate in the same phase.
