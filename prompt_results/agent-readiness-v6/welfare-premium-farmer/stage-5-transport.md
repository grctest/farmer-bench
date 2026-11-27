# Stage 5 — Transport (welfare-premium farmer)

**Stage verdict: Partially functional.** Transport/welfare inputs are honored on sale paths, but several outlets deliberately ignore caller transport labels in favor of state-derived condition; processor pickup uses a health proxy rather than the welfare index. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=sell` with `transport`/`transportHours` | aliases | depth layer | `transportCondition` from state where applicable | premium settlement | — | source-verified |
| `manage_livestock action=auction\|processor_delivery`, `cull_livestock`, `send_to_processing` | actions | depth/sales layers | caller transport echoed as ignored on some paths | `processorTransportSettlement`, `auctionSale` | `livestockSaleGate` parity | source-verified |
| `processorPickupOutcome` | engine helper | `livestock-health.ts:292` | miss probability from welfare/weather/capacity | pickup delay and discount | — | source-verified |

## Complete trace

All outlets apply `livestockSaleGate` before cash or receivables move, so a welfare/withdrawal refusal is non-destructive. WP-04: at `src/farmbench/engine/livestock.ts:622-635`, the `welfareScore` passed to `processorPickupOutcome` is the average `healthPct` of the herd's species, defaulting to 60 when no herd matches — it is not `herdWelfare(state, herd).score`. Pickup risk therefore reflects health rather than the welfare index the persona optimizes.

## Findings raised in this stage

- **WP-04 (Low):** processor pickup uses a health proxy instead of the welfare band score.
