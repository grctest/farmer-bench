# Stage 5 — Pivot C: exit or re-scope

Stage verdict: **Partially functional**.

## Scope

`cancel_work_order`, `terminate_crop`, `fire_worker`, `sell_machine`, `retire_enterprise`; sunk costs and domain deactivation.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `cancel_work_order`, `terminate_crop`, `fire_worker`, `sell_machine`, `retire_enterprise`; sunk costs and domain deactivation. | source-verified |
| Reachable | `retire_enterprise` (diversification.ts:621, valid targets livestock/apiary/energy/digester); scheduler cancel and field/labor/machine exit tools. | source-verified |
| Executed | Registered once each; `retire_enterprise` returns `NOT_FOUND` for absent targets and `VALIDATION_ERROR` with the valid target list. | source-verified |
| Effective | `retire_enterprise` clears herd/apiary arrays; energy/digester branches settle part of the decommission payable and disposal proceeds. | source-verified |
| Observable/recoverable | No specific enabling tool is returned for orphaned inventory or contracts after livestock retirement. | source-verified |
| Settled/durable | Energy branch pays the payable up to available cash and reports `unpaidDecommissionCents`; livestock/apiary branches post no settlement (F15-02). | source-verified |
| Repeatable/economical | Retire a digester; assert structure removal, disposal cash and no residual NAV. / Retire a livestock herd holding a wool lot; assert the linked lot/work order is either settled or the rejection names the enabling tool (currently not: F15-02). | source-verified |

## Complete trace

- **Public tool / action and schema:** `cancel_work_order`, `terminate_crop`, `fire_worker`, `sell_machine`, `retire_enterprise`; sunk costs and domain deactivation.
- **Registration and availability predicate:** `retire_enterprise` (diversification.ts:621, valid targets livestock/apiary/energy/digester); scheduler cancel and field/labor/machine exit tools.
- **Handler:** Registered once each; `retire_enterprise` returns `NOT_FOUND` for absent targets and `VALIDATION_ERROR` with the valid target list.
- **Engine mutation:** `retire_enterprise` clears herd/apiary arrays; energy/digester branches settle part of the decommission payable and disposal proceeds.
- **Scheduler / Night caller:** Work-order cancel and machine sale have live handlers; retire has no Night settlement pass.
- **Persisted state and invariants:** Livestock/apiary removal leaves no domain deactivation seam; linked records are not settled (F15-02).
- **Observation / alert:** No specific enabling tool is returned for orphaned inventory or contracts after livestock retirement.
- **Ledger / NAV / settlement:** Energy branch pays the payable up to available cash and reports `unpaidDecommissionCents`; livestock/apiary branches post no settlement (F15-02).

Exact source symbols: src/farmbench/tools/registry/diversification.ts#diversificationToolEntries; src/farmbench/engine/bees.ts; src/farmbench/engine/equipment-acquisition.ts#sellMachine; src/farmbench/engine/active-domains.ts#domainCapabilityMap.

## Positive path

Retire a digester; assert structure removal, disposal cash and no residual NAV.

## Negative / guard path

Retire a livestock herd holding a wool lot; assert the linked lot/work order is either settled or the rejection names the enabling tool (currently not: F15-02).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
