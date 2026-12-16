# Stage 1 — Orientation

**Verdict: fully functional.** Cheapest seed lots, stand/quality state, no-input options and next enabling tools are visible without buying anything.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_input_market`, `get_field_status`, `get_profit_levers`, `get_observation` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | market quotes derive from catalog base × shock × macro (`market-input-quote.ts`); field status reads stand/quality | source-verified |
| Effective | pass | seed prices per unit and lot, current grade/health, holding state and alerts are disclosed | source-verified |
| Observable | pass | observation alerts resolve flower enabling tools (`observe-alerts.ts:4526`) | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_input_market`, `get_field_status`, `get_profit_levers`, `get_observation`, `get_inventory`, `get_storage_status`.
- Engine read: `placeInputOrder` quote helpers, `flowerEnterpriseObservation` (`flower-enterprise.ts:927`), `produceHoldingWindowStatus`, `stageForGdd`.
- Persisted state: inventory lots, stand stage/health, cooler structures.
- Observation: flower desk and alerts.
- Ledger/NAV: none.

## Notes

The agent can see that it owns no cooler: the storage status lists structures and the cooling alerts name `build_structure`/`repair_structure`. That makes the critical blocker (MI-1) discoverable before buying seed, which is the honest direction.
