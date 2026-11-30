# Stage — Observation and enabling tool — Flower seed and plug SKUs — Fully functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| buildObservation / availableToolsForState disclose seed state | SV | `observe.ts#buildObservation; tools/registry.ts#availableToolsForState` | PASS |
| REFUGE_ENABLING_TOOL requires seed before planting | SV | `input-market.ts#REFUGE_ENABLING_TOOL; refugeOrderGate:1187` | PASS |
| Lead time and lot identity observable | SV | `observability.ts; input-market.ts#inputOrdersInTransitCents` | PASS |

## Complete trace

- **Tool**: Observation and status reads; `availableToolsForState` gating.
- **Schema**: No caller-forged values accepted into observation.
- **Availability**: Plant order appears only after seed inventory/identity gates are met.
- **Handler**: Observation assembled from persisted order/inventory state.
- **Mutation**: None on read.
- **Night**: Alerts refreshed each tick.
- **State**: Projection of persisted truth.
- **Observation**: On-order and in-inventory seed, lead time, crop identity and next enabling tool disclosed.
- **Ledger**: None on read.

## Open findings for this stage

- No open finding: every applicable gate passes in current source (source-verified).

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
