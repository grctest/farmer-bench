# Stage 6 — Cost control

Persona action: reconcile soil-test, lime purchase, spreader/machine/operator, fuel/wear and queued-order costs against `get_field_budget` (`*`) and actual yield. Caller-authored budget figures are assumptions, not proof of return.

Evidence basis: source-only; seed not probed; `realism_v1`; canonical opening; 365-day horizon. All claims **source-verified** unless stated.

## Evidence matrix

| Cost line | Source symbol | Posting / derivation | Class | Gate |
| --- | --- | --- | --- | --- |
| Soil test | `field-work.ts#soil_test` handler | `professional_fees` debit / `cash` credit, `finance.cashCents` decremented; 1,500¢ × `soilTestCompositeCount` | source-verified | pass |
| Lime purchase | `inputs.ts#order_input` → `input-market.ts#placeInputOrder` | catalog 3,500¢/t; cash paid at order, inventory arrives next morning (`dueDay`/`etaTick`) | source-verified | pass |
| Lime book-value movement | `crop-operations.ts#applyLimeWorkOrder` | `fertilizer` debit / `inventory` credit for consumed tons' book value at completion | source-verified | pass |
| Spreader capital | `equipment.json#lime_capable_spreader` 2,400,000¢; `machinery.ts#FACTORY_OPTIONS.lime_spreader_kit` 60,000¢ | `buy_machine`/`configure_machine` post capital and option price to ledger | source-verified | pass |
| Fuel / wear | `scheduler/index.ts#createSchedulerSystem` (fuel/wear ledger), `machinery.ts#dieselQuoteCentsPerL`, `machinePhysicsForOrder` in `crop-operations.ts` | catalog-aware diesel quote, implement geometry → hours/distance/fuel/wear, posted once per order | source-verified | pass |
| Queued order | `registry-work-orders.ts#maybeActivateCropWorkOrder`, `#queueWorkOrder` | `QUEUED` orders are not charged until bound and completed; `activate_work_order` recovery | source-verified | pass |
| Budget read | `field-work.ts#get_field_budget` → `crop-plan.ts#latestCropPlan`, `#cropPlanBudget`, `#cropPlanLedgerVariance` | returns most recent agent-authored plan + `cropPlanBudget(plan)` and `ledgerVariance`; all figures caller-supplied (`record_crop_plan`) | source-verified | advisory |
| Actual yield / revenue | `crop-completion-harvest.ts#applyHarvestCompletion`, `harvest-summary.ts#upsertHarvestSummary` | `HarvestSummaryRecord` carries `revenueCents`, `costCents`, `netCents = revenue - cost`; sale path is the cash authority | source-verified | pass |
| NAV | `scoring.ts#computeNav`, `#scoreFarmRun` | cash/inventory/standing-crop buckets from posted entries; profit = terminal − opening | source-verified | pass |

## Complete trace (stage 6)

- **Exposed.** `get_field_budget` is a phase-`*` read in `field-work.ts`; `record_crop_plan` (order 24.7, `M/A/E`) authors the budget. `get_nav_breakdown` (observability, order 6.6) exposes scoring buckets. All are single registrations.
- **Reachable.** Budget tools require an existing field; no other gate. `record_crop_plan` accepts caller figures only and explicitly states "no hidden yields or prices are revealed" — the persona must supply its own assumptions.
- **Executed.** Soil-test and order-input cash movements post immediately; lime book value and scheduler fuel/wear post at work-order completion. `get_field_budget` merely projects the plan and compares it to ledger postings via `cropPlanLedgerVariance(plan, state)` — it does not validate the plan's assumptions against engine truth.
- **Effective.** Every real cost reduces `finance.cashCents` and the corresponding ledger account; `accountBalanceCents` recomputes cash from the ledger in read/settlement paths. No caller-authored budget figure changes cash or NAV. `harvest-summary.ts` records actual revenue/cost/net per crop-year, so actual yield can be compared with the assumed budget.
- **Observable / recoverable.** `get_field_budget` returns `plan: null` when none recorded; `get_nav_breakdown` returns basis-tagged buckets; `get_upcoming_obligations`/`project_cash_flow` expose the payable wall. Rejections (`INSUFFICIENT_FUNDS`, `INSUFFICIENT_INVENTORY`, `LIME_SPREADER_REQUIRED`) name enabling tools (`borrow_operating_line`, `order_input`, `buy_machine`/`configure_machine`).
- **Settled / durable.** `postLedgerEntry` enforces balanced debits/credits and a monotonic `POST-` sequence; `assertLedgerBalanced` and `assertStateInvariants` guard every validated tick/read. Costs survive tick, phase and year boundaries through persisted ledger and `finance.cashCents`.
- **Repeatable / economic.** Cost lines are idempotent per order id / test id / once-key. Repeating a soil test or lime order charges again legitimately. At the canonical opening, the minimum viable pH path costs: spreader 2,400,000¢ + kit 60,000¢ + lime (e.g. 2 t/ac × 40 ac = 80 t × 3,500¢ = 280,000¢) + soil test (2 composites × 1,500¢ = 3,000¢ standard, or 16 × 1,500¢ = 24,000¢ grid) ≈ **2,743,000¢** (standard) before fuel/wear — against zero pH-sufficiency gain (LP-06). `get_field_budget` cannot correct this because its numbers are caller-authored.

## Findings touching this stage

- LP-06 (High, economic): the cost floor is large and the benefit is zero at the canonical opening, so the persona cannot break even by pH correction alone.
- LP-02 (Medium): a variable-rate plan cannot be applied as one prescription; the agent must fall back to per-zone `apply_lime` work orders, which changes how it attributes per-zone cost.
- LP-09 / LP-03 (Low/Medium): advisory schema/precondition drift affects what the agent can express and when it is told to test.

**Stage verdict: Partially functional** — costs are real and reconciled; the budget tool is advisory-only and the return is absent at the opening.
