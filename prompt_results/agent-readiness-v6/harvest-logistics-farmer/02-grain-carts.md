# Stage 2 — Grain carts

**Persona:** harvest-operations coordinator · **Run record:** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks).

**Stage verdict: Partially functional.** Cart assignment is exposed, reachable and executed as a bounded persisted record with an alert. It is not effective: the starvation estimate is caller-authored, tied to no machine, and no production path reads it. Duplicate assignments are not prevented.

## Evidence matrix

| Gate | Status | Evidence class | Source symbols | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified + committed-artifact | `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`; `docs/reference/tools/field-work-17.json` | One `manage_harvest` entry. The exported schema carries `cart_id` and `cartCapacityBu` but **not** `orderId`/`startDay`/`days`/`acres` (HLF-04). |
| Reachable | Partial | source-verified | `availableToolsForState`; `harvestLogisticsToolEntries` | Phase `M/A/E`, no predicate. A schema-only provider cannot express `orderId`, so it cannot name the order (HLF-04); a dispatcher caller can. |
| Executed | Pass | source-verified | `src/farmbench/engine/harvest-logistics.ts#assignGrainCart` | Validates the order exists and capacity ≥ 1, appends a `CartAssignment`. |
| Effective | **Fail** | source-verified | `assignGrainCart`; `src/farmbench/engine/observe-views.ts` (`harvestLogisticsAlerts` fan-in) | `starvationRisk` is consumed only by the >0.5 alert filter. No scheduler, harvest, yield or settlement caller exists (grep over `src/farmbench`). |
| Observable / recoverable | Partial | source-verified | `harvestLogisticsAlerts` | Emits a medium `event` alert with no `enablingTool`; the cart action result returns only `{id}`; status returns alert ids only. |
| Settled / durable | Fail (none applicable) | source-verified | `assertHarvestLogisticsState` | Persisted in `extendedSystems.harvestLogistics.carts`; no ledger or NAV entry. Records are never retired. |
| Repeatable / economical | Fail | source-verified | `MAX_CART_ASSIGNMENTS` (12) | Lifetime cap with no removal: after twelve assignments the action is dead for the rest of the run. A small cart costs nothing, so the "risk" is free to create and free to ignore. |

## Complete trace

| Aspect | Trace |
| --- | --- |
| Public tool/action and exact schema | `manage_harvest` action `cart` (also `verb: cart`). Provider schema keys relevant to this action: `cart_id`, `cartCapacityBu`, `action`/`verb`. `orderId`/`order_id` is accepted at dispatch but not exported (HLF-04). |
| Registration / availability predicate | `harvestLogisticsToolEntries` at order 115.1, domain `field_work`, phase `M/A/E`, no `available` predicate. |
| Handler | `harvestLogisticsToolEntries` → `assignGrainCart(state, orderId, cartId, cartCapacityBu)`. |
| Engine mutation | Appends `{ id, orderId, cartId, cartCapacityBu, starvationRisk }` to `extendedSystems.harvestLogistics.carts`; `starvationRisk = clamp(1 − cartCapacityBu / 900, 0, 1)` rounded to 3 dp. |
| Scheduler / Night caller | None. No Night pass, no scheduler read. |
| Persisted state and invariants | `HarvestLogisticsState.carts`; `src/farmbench/engine/state/invariants-extra.ts#assertHarvestLogisticsState` checks ≤ 12 records, unique record ids, capacity ≥ 1 and risk in 0..1. It does **not** check that `orderId` names an order, that `cartId` is non-empty or real, or that `(orderId, cartId)` is unique. |
| Observation / alert | `harvestLogisticsAlerts` → alert fan-in in `observe-views.ts`: `{ id: harvestlog:<recordId>, kind: 'event', message: 'Cart <cartId> may starve the combine', severity: 'medium' }` when risk > 0.5. No enabling tool. |
| Ledger / NAV settlement | None. No cash, no inventory, no NAV bucket. |
| Exact source symbols | `harvestLogisticsToolEntries`, `assignGrainCart`, `harvestLogisticsAlerts`, `CART_CAPACITY_BU`, `COMBINE_THROUGHPUT_BU_H`, `MAX_CART_ASSIGNMENTS`, `assertHarvestLogisticsState`. |
| Evidence class | source-verified; schema committed-artifact. |

## Re-derived prior status

The prompt's implementation notes list **V33-01** as still open (High): "cart starvation is alert-only with no activation path". Re-derived from current source, that status holds, and the problem is broader than alert-only:

1. **Caller-authored capacity.** `cartCapacityBu` is a free number (default 250). No machine record, grain-tank capacity or implement is resolved, so the "starvation estimate" measures the caller's own number against the constant 900 bu/h.
2. **No production effect.** No caller consumes `starvationRisk` except the alert filter.
3. **No duplicate guard.** Assigning the same order and cart repeatedly appends records (id suffixed by `uniqueNoticeId`) up to the cap.
4. **No lifecycle.** Records are never removed when an order completes or fails, and there is no unassign action.
5. **Weak order validation.** Any existing work order is accepted, including a `plant` or `spray` order.
6. **Silent success.** An empty `cartId` is accepted (`stringArgAny` returns `''`), and the result does not echo the computed risk.

This is recorded as **HLF-02** (the V33-01 successor) plus **HLF-09** (record hygiene) in [findings-and-fixes.md](findings-and-fixes.md).
