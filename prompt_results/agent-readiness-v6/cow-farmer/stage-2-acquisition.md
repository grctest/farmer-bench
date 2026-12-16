# Stage 2 - Acquisition

Goal: buy dairy/beef/feedlot stock, order feed and minerals, manage forage and pasture, respect housing capacity.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `buy_livestock` (one entry), `order_input`, `manage_forage`, `manage_pasture` in the field/animal and machinery groups | committed-artifact |
| Reachable | pass | `buy_livestock` applies `HERD_HOUSING_CAPS` (dairy 40, beef cow 40, feedlot 60) and three-day feed/water reserve; dairy lactation can be seeded only for a new herd and supplied fields are reported ignored | committed-artifact |
| Executed | pass | purchase books cash, creates herd, stamps reserves; input orders deliver on the morning tick of `dueDay` | committed-artifact |
| Effective | pass | caps and reserves are engine-owned; caller cannot raise them | source-verified (`livestock-constants.ts:51-53`) for caps |
| Observable / recoverable | pass | `get_herd_status` publishes capacity, feed and product units; `pendingInputs` lists undelivered orders | committed-artifact |
| Settled / durable | pass | cash debit and inventory asset post once through the ledger | committed-artifact |

## Trace

- Tools: `buy_livestock`, `order_input`, `manage_forage`, `manage_pasture`.
- Owner symbols: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- Night caller: input delivery; forage work-order completion (`applyForageWorkOrderCompletion`).
- Invariants: `assertLivestock` (non-negative reserves, capacity).
- Ledger/NAV: cash -> inventory/herd value.

## Findings

None confirmed. Purchase age defaults and feeder weight were re-verified as resolved for feedlot in the 103 scenario.
