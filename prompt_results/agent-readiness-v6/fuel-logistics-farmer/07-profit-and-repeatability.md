# Stage 7 — Profit and repeatability

Verify multiple refill/delivery/burn cycles, dry-tank recovery within 365 days,
fuel expense/inventory/prepaid/machinery accounting, and separate technical
support from economic viability.

## Evidence matrix

| Gate | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | All loop tools are single registry entries: `refuel`, `refuel`-driven `fuel_delivery`, work-order fuel draw, `postWorkOrderCosts`, `get_observation`, `get_machinery_status`, `get_action_capacity`. | Registry and tool entries cited in Stages 1–5 | source-verified |
| Reachable | Multiple cycles are possible within one year: the opening yard holds 1,000 L at 120c/L (`OPENING_DIESEL_LOT`), `refuel` yard can add up to 2,000 L per order, `deliverDueFuel` arrives next Morning, and the 5 L per-machine reserve never blocks refuel (refuel does not check at-reserve). | `src/farmbench/engine/scenario.ts#OPENING_DIESEL_LOT`; `orderYardFuel`; `deliverDueFuel` | source-verified |
| Executed | Dry-tank recovery: `fuelBurnAgainstReserve` sets `dry`, `applyFuelReserveNotices` publishes `FUEL_RESERVE_LOW`; the machinery system pauses the order; the alert names `refuel` then `activate_work_order`; `activateOperationWorkOrder` re-checks `FUEL_EMPTY` in `machineCapabilityVerdict`. | `machinery-system.ts`; `observe-views.ts` (~7488); `machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Effective | Fuel expense is recognised once: at `refuel` (on-board tank) or at `postWorkOrderCosts` (tankless). Inventory value moves with yard draws (FIFO `consumeDiesel`). Prepaid expenses move to inventory on delivery. | `refuelToolEntry`; `#consumeDiesel`; `deliverDueFuel`; `postWorkOrderCosts` | source-verified |
| Observable | `get_observation.fuel` and `get_financial_report`/ledger expose fuel expense and inventory; `observation.finance` carries cash. | `observe.ts#buildObservation`; `src/farmbench/engine/financial-report.ts` | source-verified |
| Settled / durable | NAV includes: `inventory` (sum of lot `valueCents`), `machinery` (sum of `resaleValueCents`), and `prepaidExpenses` (`accountBalance('prepaid_expenses') + 'prepaid_taxes'`); `cash` from `finance.cashCents`; debts/obligations subtracted. `assertSummaryInvariants` enforces `ledger cash === finance.cashCents`. | `src/farmbench/engine/scoring.ts#collectRawSums` (~846–960); `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` (~282) | source-verified |
| Repeatable | `scheduleFuelDelivery` ids are per-tick unique; `deliverDueFuel` is idempotent by `inventoryLotId`; a second year can repeat the same cycle (scheduled items are removed on delivery; no per-year lock). | `#scheduleFuelDelivery`; `deliverDueFuel` | source-verified |

## Technical support vs economic viability

- **Technical support (source-verified):** the `refuel` → next-morning delivery
  → Morning lot → work-order burn → dry-tank pause → refuel/resume loop has live
  callers at every hop, and its costs land in `fuel_expense`, `prepaid_expenses`,
  `inventory`, `cash` and `NAV`. It is structurally repeatable.
- **Economic viability:** **not established.** No fixed-seed dispatcher run was
  executed, and source arithmetic cannot prove seasonal profitability (fuel price
  shocks, work-window weather and crop income change the outcome). Seed 1
  reference profitability is not this persona.

## Source-verified economic/accounting risks

1. **F3:** yard-delivery scheduling and pump refuel set
   `finance.cashCents = state.finance.cashCents - costCents` directly rather
   than `accountBalanceCents(ledger, 'cash')`. With invariant-clean state the
   numbers agree, but this is a second cash authority; any prior drift or a
   ledger posting mismatch would surface as an invariant throw rather than a
   corrected balance. (`refuelToolEntry` pump branch;
   `scheduleFuelDelivery`.)
2. **`fuelDeliveryCostCents` floors the base at 120 c/L**
   (`Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)`) while
   `deliveredFuelPriceCentsPerL` (used by `postWorkOrderCosts`) does not. Under
   a negative macro move the delivered purchase and the burn quote can diverge
   slightly.
3. **F-02 (`order_input` diesel ungraded)** means the cheaper, rationed route is
   stranded, so an economic plan built on it will never reach burn.
4. **`observation.logistics.pendingInputs` kind literal** (`'input_order'`) means
   that summary count is always 0 for input/prepaid deliveries (the top-level
   `pendingInputs` list is correct).

## Verdict for this stage

**Partially functional** (source-verified). The technical cycle is repeatable
and NAV accounts for fuel inventory, prepaid expenses and machinery value;
economic viability is unproven (no runtime probe) and the accounting risks above
remain.

### Post-remediation status (2026-12-31)

**Fully functional (technical support); economic viability still unproven.**
Cash now derives from the ledger balance on all refuel paths (F-03), the
delivered-price floor is removed so purchase and burn share one base (F-10),
`order_input` diesel is burnable (F-02), and the `pendingInputs` literal is
fixed (F-08). No fixed-seed 365-day dispatcher probe was run.
