# Gate roll-up — Reachable

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, 365-day/4-phase horizon. Source-only; not re-probed. This is a roll-up of the 13 stage documents, not an additional stage.

## Result: Pass

| Check | Result | Evidence |
|---|---|---|
| `availableToolsForState` admits `donate` | Pass | no `available`/`prerequisite` on the order-87 community entry; phase `M/A/E` |
| Active-domain/opening prerequisites | Pass | community domain always present; `neighbour-foodbank` seeded from `neighbours.json`; intake seam opens on first gift |
| Phase locks / capacity / cash / inventory | Pass | `FOOD_BANK_INTAKE_PHASES` M/A/E, 1,000-unit cap, safe-integer quantity, cash check only in cash branch |
| Enabling tools reachable | Pass | `record_chain_audit`, `sample_lot`, `end_day`, `delegate_work_order` all registered |
| No caller-forged values | Pass | standing delta fixed, transfer id engine-derived, lot resolved from state |

## Trace summary

- Dispatcher: `runner/dispatcher.ts#invokeToolCore` applies phase/availability/domain/bankruptcy/schema/idempotency guards before `donate.invoke` (`tools.md#Dispatcher sessions`).
- Handler preconditions: `tools/registry/community.ts#donationPreconditions` (274–338) gates kind, town distance, `actingAs`/`ORG_OWNER_ID`, phase, replay.
- Neighbour: `engine/community.ts#findNeighbour`; 3.1 km south, standing 50 from `catalog/data/community/neighbours.json:62-71`.
- Evidence matrix: see [01-identity-and-reachability.md](01-identity-and-reachability.md) and [04-scheduling-and-capacity.md](04-scheduling-and-capacity.md).

## Findings

None in this gate. FB-M1 affects execution, not availability; FB-M4 affects authority on the adjacent trade path. Exact fixes in [findings-and-fixes.md](findings-and-fixes.md).
