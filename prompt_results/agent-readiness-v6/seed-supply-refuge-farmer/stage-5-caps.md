# Stage 5: Caps — seed-supply and refuge farmer

## Stage verdict

Fully functional (source-verified).

## Scope

Category stock caps, positive safe-integer quantities, on-hand plus incoming inventory and honest buffer/hoarding limits.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Stock caps and quantity validation in input orders | source-verified |
| Reachable | Order/cancel registrations | source-verified |
| Executed | `placeInputOrder` enforces `INPUT_STOCK_CAPS` and integer quantities | source-verified |
| Effective | On-hand plus incoming tracked without caller override | source-verified |
| Observable | Stock readouts published | source-verified |
| Settled | Ledger/cash invariant on quantities | source-verified |
| Repeatable | Cap guards repeat orders | source-verified |

## Positive path

An agent holds buffer stock up to the published category cap; incoming deliveries count toward the cap.

## Negative / guard path

Fractional/negative quantities or over-cap orders are refused with unchanged state.

## Exact source citations

- src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS#placeInputOrder#deliverDueInputOrders
- src/farmbench/engine/state/invariants.ts#assertStateInvariants

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
