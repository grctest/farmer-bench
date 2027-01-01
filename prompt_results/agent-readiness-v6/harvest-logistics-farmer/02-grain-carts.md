# Stage 2 — Grain carts

Goal: trace `manage_harvest action=cart` from the registry to the engine record
and prove (or disprove) an effect on production, throughput or yield.

Evidence: **source-verified**; runtime not re-probed. Provenance as recorded in
[README.md](README.md).

## Public tool and exact schema

- Tool: `manage_harvest`, action `cart`.
- Declared in `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`
  (order 115.1, domain `field_work`, phase `M/A/E`, no prerequisite/available predicate).
- Provider surface (module evaluation of `exportToolSchemas`): includes
  `action`/`verb`, `order_id` (snake) ⇒ `orderId` (alias), `cart_id` ⇒ `cartId`,
  `cartCapacityBu` (number, default 250), plus unrelated migration keys.
  `input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS.manage_harvest` records
  `acres`/`orderId` as honoured.
- Handler reads `orderId`, `cartId`, `cartCapacityBu` via `stringArgAny`/`numberArg`.

## Exact trace

| Step | Symbol | Behaviour |
|---|---|---|
| Dispatcher | `runner/dispatcher.ts#invokeTool` → `validateToolArgs` → `normalizeToolArgKeys` | accepts snake/camel; no idempotency key; a repeat call appends a second record |
| Handler | `registry/harvest-logistics.ts#harvestLogisticsToolEntries` (case `'cart'`) | calls `assignGrainCart(state, orderId, cartId, cartCapacityBu)`; on success returns `{ id }` only (not the risk); on failure returns `{ orderId }` |
| Engine mutation | `engine/harvest-logistics.ts#assignGrainCart` (line 82) | requires `state.workOrders.find(order.id === orderId)` else `NOT_FOUND`; rejects non-finite or `<1` capacity with `VALIDATION_ERROR`; caps at `MAX_CART_ASSIGNMENTS` (12) with `RECORD_CAP_EXCEEDED`; computes `starvationRisk = clamp(1 − cartCapacityBu / COMBINE_THROUGHPUT_BU_H, 0, 1)` (`COMBINE_THROUGHPUT_BU_H = 900`); appends `CartAssignment` to `extendedSystems.harvestLogistics.carts` with id `uniqueNoticeId('CART-<orderId>', carts)`; returns `costCents: 0` |
| Scheduler / Night caller | **none.** `rg starvationRisk src --glob '!*.test.ts'` finds only the writer, the alert filter and the invariant. `scheduler/index.ts#createSchedulerSystem`, `scheduler/capacity.ts#capacityResourcesForState`, `crop-completion.ts#applyCropWorkOrderCompletion` and `crop-operations.ts#applyFieldOperationCompletion` never read carts. | no live production caller |
| Persisted state / invariants | `extendedSystems.harvestLogistics.carts` validated by `state/invariants-extra.ts#assertHarvestLogisticsState`: max 12, unique ids, `cartCapacityBu >= 1`, `0 <= starvationRisk <= 1`. | bounded, but never pruned |
| Observation / alert | `engine/harvest-logistics.ts#harvestLogisticsAlerts` filters `starvationRisk > 0.5` → medium alert `harvestlog:<cart.id>`, `enablingTool: 'manage_harvest'`, aggregated into `buildObservation` tail. `manage_harvest status` returns the alert ids. | alert-only |
| Ledger / NAV | none (`costCents: 0`; no ledger call; no NAV bucket in `scoring.ts#computeNav` reads carts). | money-neutral |
| Effect on throughput / yield | **none.** `starvationRisk` is never consumed by a scheduler, Night system, yield, loss or cost formula. | dead-end record |

## Gate results

- **Exposed:** pass. One registry entry, correct phase/domain, provider-visible,
  schema admits the handler arguments.
- **Reachable:** conditional. Requires an existing work order (`NOT_FOUND`
  otherwise, `enablingTool` absent); the opening scenario has no work orders,
  so the agent must first produce a harvest order. It accepts **any** work order
  id (not restricted to `harvest` or live status), so the prerequisite is weak.
- **Executed:** pass — the handler mutates state and returns a deterministic,
  unique record; a duplicate assignment of the same cart to the same order is
  **not** rejected (a second record is appended until the 12 cap).
- **Effective:** **fail.** Starvation risk changes no throughput, loss, yield or
  cost. This is the core persona lever and it is inert (`HL-01`, V33-01 remains
  open).
- **Observable and recoverable:** partial. The medium alert appears in
  observation; `manage_harvest status` returns only alert ids; there is no
  cancel/remove action, and the 12-record cap is permanent (HL-09). A caller
  can trivially remove the warning by passing `cartCapacityBu >= 450`
  (HL-06).
- **Settled and durable:** the record persists across ticks/phases/years by
  construction, but with no prune the cap is reached permanently and cannot be
  recovered.
- **Repeatable and economical:** no economics at all; no second-cycle effect.

## Evidence matrix

| Gate in the prompt | Result | Symbol |
|---|---|---|
| One registry entry / correct phase / visible | pass | `harvestLogisticsToolEntries` (order 115.1, `M/A/E`) |
| Schema admits action/args/aliases | pass | `fallbackArgKeysFor('manage_harvest')`, `AUDITED_TOOL_ARG_KEYS` |
| Exists an `orderId` prerequisite | `NOT_FOUND` (no enabling hint) | `assignGrainCart` |
| Capacity from a real machine? | **no** — caller-authored `cartCapacityBu` | `assignGrainCart` |
| Duplicate assignments prevented? | **no** | `assignGrainCart` |
| Starvation affects throughput/yield? | **no** | only `harvestLogisticsAlerts` reads it |
| Alert severity / enabling tool | medium / `manage_harvest` | `harvestLogisticsAlerts` |
| Cost / ledger | zero | `costCents: 0` |
| Idempotent? | no (repeat appends) | `assignGrainCart` |
| Pruned on year rollover? | **no** | no prune caller anywhere; clock rollover keeps `extendedSystems` |

## Stage verdict

**Not functional for the persona.** The tool records a self-authored number and
raises an alert; it cannot starve or feed a combine and does not alter any
production or economic variable. Exposed and reachable, executed, but not
effective; recovery is missing. Findings: **HL-01 (High)**, **HL-06 (Medium)**,
**HL-09 (Medium)**.

---

## Implementation update (2026-12-31)

This stage's verdict is the pre-remediation record. Current state: cart capacity is derived from the farm's grain tank (`derivedCartCapacityBu`), not caller-authored; duplicate `(orderId, cartId)`, empty ids and non-live/non-harvest orders are refused; `release_cart` recovers the cart cap; and `harvestStarvationLossPct` prices starvation at harvest settlement (capped at 20% of the lot) with the loss recorded on the harvest summary (HL-01, HL-06, HL-09). Covered by `tests/unit/v6-harvest-logistics-farmer.test.ts`.
