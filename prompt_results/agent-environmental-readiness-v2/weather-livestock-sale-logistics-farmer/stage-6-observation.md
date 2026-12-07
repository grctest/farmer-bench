# Stage 6 — Observation

Do pickup risk and discount signals reach the agent in time to change the sale decision?

## What works

- **Pickup risk and due date are in the herd observation.** `processorPickupRisk` and `processorPickupDue` are projected per herd (`src/farmbench/tools/registry/foundation.ts`), and the `HerdObservation` type declares `processorPickupRisk` (`src/farmbench/engine/observe.ts`). The forward-looking risk and its historical mislabel are resolved per the prompt notes.
- **Notices are pushed on a miss.** `PROCESSOR_PICKUP_MISSED` carries the reason and the penalty, so the agent learns after the fact.
- **A sale counterfactual is present**, letting the agent compare the booked price against the alternative, per the prompt notes.

## What is broken or missing for an AI agent

- **Risk is a status string, not an actionable alert.** There is no alert object with `enablingTool`, no countdown, and no "sell or reschedule now" recommendation. An agent must poll every herd to assemble the picture. (Low.)
- **The discount is not observable before commitment.** The only pre-sale signal is `processorPickupRisk`; the expected `penaltyPct` for a given risk band is not published, so the agent cannot compute expected net proceeds before choosing the pickup day. (Medium, shared with stage 4.)
- **Risk uses actual weather (oracle),** so observation is "correct" but not the forecast the agent is supposed to reason under (shared with stage 1).
- **Herd-status projections can disagree with observation.** The prompt's remaining caveat notes that projected herd status (e.g. `readyForMarket`, `daysToMarket`) and the observed sale gate can disagree; the sale gate is authoritative, but an agent planning on the projection can be surprised at the sale.

## Key references

- `lat.md/weather.md#Daily weather`, `lat.md/tool-domains.md`
- `src/farmbench/engine/observe.ts` (`processorPickupRisk` on `HerdObservation`)
- `src/farmbench/tools/registry/foundation.ts` (`processorPickupRisk`, `processorPickupDue`)
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
