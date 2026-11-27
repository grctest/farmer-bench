# Stage 6: Standing feedback

Status: **Delivery outcome is state-derived and feeds the next premium.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `directDeliveryOutcome` (`src/farmbench/engine/direct-channels.ts:167-197`) called at `src/farmbench/tools/registry/market-channels.ts:707`; `directStandingDelta` (`:147-152`) at `:831,1001`; `clampStanding` (`:208-210`) at `:829,999`.
- Misses come from `state.programsState.funds["delivery_miss:<channelId>"]` and past-due bookings; caller flags cannot manufacture an on-time delivery. Verdict: **works**.
