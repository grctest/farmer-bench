# 105 — Findings and fixes

Evidence: source-verified. Runtime not re-probed.

## F105-01 (Medium) — Shared costs debit once at farm level; no enterpriseId/work-order allocation

- **Evidence:**
  - `enterpriseId` exists on `WorkOrderState` (`src/farmbench/engine/scheduler/work-orders.ts:367,468`), defaults to `fieldId` at creation (:548), and is used only for arbitration interleaving (`sortWorkOrders` :1429-1452; `selectNextQueuedOrder` :1605-1606) and observation echo (`observe-views.ts:3203-3205`). The public creation path never sets it (`src/farmbench/tools/registry-work-orders.ts:1051-1075` passes no enterpriseId), so even the arbitration key is field-granular.
  - `postWorkOrderCosts` (`src/farmbench/engine/scheduler/index.ts:1865-1942`) posts fuel/wear to farm accounts `fuel`/`repairs`/`cash`/`inventory` with memo `` `${order.id} costs` `` (:1939) — no enterprise field.
  - Night shared-asset charges are generic: automation labour `Automation labour upkeep` (`automation.ts:247-255`), generator fuel `Generator fuel: outage night` (`power-system.ts:359-372`); wear is a single condition decrement (`automation.ts:221-224`).
  - Grep `enterpriseId` in `src/farmbench/engine`: only scheduler + observe hits — no ledger/NAV allocation consumer.
- **Impact:** Three-enterprise P&L cannot be reconstructed; an agent (or grader) cannot tell which enterprise consumed the cooler/generator/crew. Farm-level cash/NAV remain correct (debited once), so this is Medium (material agent friction / partial mechanic), not a money mint.
- **Exact fix:**
  1. `tools/registry-work-orders.ts#createOperationWorkOrder`: accept optional `enterpriseId` (add to tool schema `inputSchema` via the registry-work-orders schema extras) and pass it to `createWorkOrder`; validate non-empty (already guarded `work-orders.ts:530-532`). Default remains `fieldId` for back-compat.
  2. `scheduler/index.ts#postWorkOrderCosts`: include the enterprise in the memo (`` `${order.id} costs enterprise:${order.enterpriseId ?? order.fieldId}` ``) **and** accumulate a persisted per-enterprise cost subledger, e.g. `state.extendedSystems.enterpriseCosts[enterpriseId] += fuelCents+wearCents`, validated by an invariant that the subledger sums to fuel+repairs debits.
  3. `automation.ts#chargeAutomationLabourNight` and `power-system.ts#advancePowerNight`: where a rule/order binding exists, stamp the same enterprise key; where truly farm-shared (generator standby), record under a published `'farm-shared'` bucket rather than silently omitting allocation. `useAutomationAsset` wear attribution follows the executing rule's `assetId`→enterprise binding in `runNightAutomations`.
- **Proposed regression (+):** dairy+greenhouse+apiary fixture, distinct enterpriseIds, one shared generator + one machine: run a Night with work orders for all three; assert (a) each order's fuel/wear lands in its enterprise bucket, (b) bucket sum equals ledger fuel+repairs debits for the tick, (c) farm cash debited once per order (no triple charge), (d) generator wear = −1 condition total.
- **Proposed regression (−):** order without enterpriseId: falls back to fieldId bucket, totals still reconcile; unknown/empty enterpriseId rejected at creation; subledger absent seam ⇒ neutral zero in NAV (no crash on legacy states).

## Resolved — not re-reported

Scheduler arbitration/pause/resume wiring (stage 3), state-derived `capacityResourcesForState` (stage 2), live ancillary caps, land-enterprise NAV double-count removal, once-per-night asset wear — all re-verified in stages 1–5.
