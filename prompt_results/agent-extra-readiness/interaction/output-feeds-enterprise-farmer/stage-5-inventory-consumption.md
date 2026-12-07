# Stage 5: Inventory consumption

Downstream consumption must decrement a real balance exactly once and reject
over-consumption.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Shared helper, not a tool: `consumeInventoryQuantity` (engine/storage-logistics.ts:864) |
| Reachable | Pass | Live callers: value-added-processing.ts:775, diversified-enterprises.ts:1271, markets.ts:963, forage.ts:728/760, flower-enterprise.ts:521 |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Throws on unknown lot / non-positive / over-draw (870-880) |
| Observable | Pass | Callers return remaining quantity (value-added-processing.ts:900-908) |
| Settled | Pass (source) | Value pro-rated, lot removed when exhausted (881-907) |
| Repeatable | Pass | Pure function of inventory and quantity |

## Trace

- Tool/schema: no tool; internal settlement helper.
- Registration/availability: imported by seven engine/registry modules
  (grep `consumeInventoryQuantity`).
- Handler: n/a.
- Engine mutation: returns a new inventory array; full draw filters the lot out
  (882-884), partial draw subtracts quantity and pro-rates value and weaned
  premium (885-907).
- Scheduler/Night caller: invoked synchronously inside settlement actions.
- Persisted state/invariants: unique lot ids and storage assignments checked by
  `assertStateInvariants` (engine/state/invariants.ts:122, 158, 1266-1272).
- Observation/alert: callers surface remaining source quantity.
- Ledger/NAV: value reduction matches the consuming caller's ledger legs.
- Source symbol: `consumeInventoryQuantity` in
  `src/farmbench/engine/storage-logistics.ts`.
- Evidence class: source-verified.

## Notes

This is the single guarded consumption authority. Over-consumption is a thrown
`RangeError`, which callers are expected to map to a coded envelope. No path
was found that bypasses it for the four audited sinks.
