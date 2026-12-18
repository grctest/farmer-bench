# Findings and fixes — fuel reserve gating and cost posting

**Verdict: READY-WITH-GAPS.** Burn, reserve, gating, quote/delivery and
volume-derived posting are live and observable; the fuel book double-expenses and
double-credits inventory across the refuel and burn seams.

**Evidence: source-verified; runtime-probed: none.** No tests and no fixed-seed
dispatcher probe were run (operator constraint). Every finding cites a current
file/symbol pair with its live-caller chain. Line numbers are from this checkout.
The prior report in this folder was used only as a historical lead.

| ID | Severity | Title |
|---|---|---|
| H1 | High | Same litres expensed twice and `inventory` credited twice (refuel + burn) |
| M1 | Medium | Work-order burn charges requested litres, not applied litres |
| M2 | Medium | Bulk tier re-derived at consumption; acquired lot price not conserved |
| M3 | Medium | Dry-fuel pause not surfaced by `get_work_order_resume`; `resume_work_order` does not re-check fuel |
| M4 | Medium | Contamination/quality-uplift chain has no producer or stamper; `refuel` skips the burn lot gate |
| M5 | Medium | Fractional shortfall throws `RangeError` in `refuel` instead of scheduling delivery |
| L1 | Low | No burn forecast in orientation tools/observation |
| L2 | Low | Fixed 5 L reserve for every tank size |
| L3 | Low | Blocked-on-fuel state not persisted on the work order |
| L4 | Low | Delivery quote floors diesel at 120c, burn price does not |

---

## High

### H1 — Same litres expensed twice and `inventory` credited twice

**Evidence (source-verified, live-caller chains).**

1. Delivery creates the asset: `engine/machinery-system.ts#deliverDueFuel`
   (:1156–1172) posts `inventory` **debit** / `prepaid_expenses` **credit** for
   `order.amountCents` and mints a diesel lot with that value (:1176–1190).
2. Yard refuel consumes the lot and credits inventory:
   `tools/registry/machinery-logistics.ts#refuelToolEntry` → `#consumeDiesel`
   (:1430–1480) reduces physical lots and returns `consumedValueCents`; the handler
   posts `fuel_expense` **debit** / `inventory` **credit** for that value
   (:1079–1097). Pump refuel posts `fuel_expense` debit / `cash` credit (:932–948)
   with no inventory debit.
3. Burn credits inventory again:
   `engine/scheduler/index.ts#postWorkOrderCosts` (caller
   `createSchedulerSystem` :2570) posts `fuel` **debit** / `inventory` **credit**
   via `engine/machinery.ts#fuelConsumptionPosting` (:1345–1375, entries at
   :1370–1373), applied in `postWorkOrderCosts` at :2166–2197.
4. There is no machine-tank asset in `engine/ledger.ts#CHART_OF_ACCOUNTS`
   (:80–119); `fuel` (:96) and `fuel_expense` (:97) are **both** expense accounts.

**Impact.** For one litre of yard fuel, `inventory` is credited at refuel and
again at burn while the physical lot is reduced once; pump fuel creates no
inventory debit yet burn credits inventory. Two expense accounts carry the same
cost. Each posting balances individually, so `assertLedgerBalanced` (lat.md/finance.md#Ledger)
passes; the error is deterministic, so hashes never flag it. `get_financial_report`
(`registry/observe.ts#financialReportTool`, :194–303) lets the agent query either
account but not the reconciled sum, so real fuel cost is roughly doubled in NAV.

**Exact fix.** Pick one book. In `engine/machinery.ts#fuelConsumptionPosting`
and `engine/scheduler/index.ts#postWorkOrderCosts`, replace the `inventory` credit
with a per-machine tank asset credit (add `machine_fuel_tank` as an asset account
in `engine/ledger.ts#CHART_OF_ACCOUNTS`), and change
`tools/registry/machinery-logistics.ts#refuelToolEntry` to post
`inventory` credit / `machine_fuel_tank` **debit** instead of `fuel_expense`. For
pump fuel, debit `machine_fuel_tank` against `cash`. Burn then debits `fuel` and
credits `machine_fuel_tank`, with no `inventory` leg. Do not post `fuel_expense`
and `fuel` for the same litres.

---

## Medium

### M1 — Work-order burn charges requested litres, not applied litres

**Evidence.** Physical draw: `engine/machinery.ts#fuelBurnAgainstReserve` (:1493–1513)
returns `appliedBurnL` capped by `usable = before − FUEL_TANK_RESERVE_L`; live caller
`engine/machinery-system.ts:413–416` writes `fuelDraw.tankAfterL` at :506/:515/:526.
Charge: `engine/scheduler/index.ts#postWorkOrderCosts` (:2127, :2150–2158) is called
at :2570 with `burnLitres` from a fresh `workOrderFuelBurnL` computation at :2556–2567.
The correct pattern already exists in `tools/registry/inputs.ts:1005–1008`, where
`fuelConsumptionPosting` receives `fuelDraw.appliedBurnL`.

**Impact.** Near the reserve a partially dry burn draws only usable litres, pauses
the order, but the ledger charges the full requested litres — cash and expense
drift from physical fuel.

**Exact fix.** In `engine/machinery-system.ts#createMachinerySystem`, persist
`appliedBurnL` and `dry` on the progressed order (e.g. `lastBurnAppliedL`), and in
`engine/scheduler/index.ts` pass that value (with zero when `dry`) to
`postWorkOrderCosts` instead of recomputing `workOrderFuelBurnL`.

### M2 — Bulk tier re-derived at consumption; acquired lot price not conserved

**Evidence.** Acquisition: `engine/fuel-pricing.ts#fuelDeliveryCostCents`
(:42–55, tiers :16–19) called from `tools/registry/machinery-logistics.ts:1013`,
`:1263`, `:1364`; lot value stored as `valueCents = amountCents`
(`machinery-system.ts#deliverDueFuel`, :1183). Consumption:
`engine/machinery.ts#deliveredFuelPriceCentsPerL` (:1378–1389) called from
`#fuelConsumptionPosting` (:1365) and `engine/scheduler/index.ts:2155`, with the
tier chosen from burn litres.

**Impact.** Two 600 L purchases get 2% each; burning 1,200 L gets 5%. No single
delivered price is carried through FIFO consumption, so bulk strategy cannot be
settled correctly from the books (compounded by H1).

**Exact fix.** Persist `deliveredCentsPerL` on the diesel lot at delivery and make
`engine/machinery.ts#consumeDiesel` equivalent (`tools/registry/machinery-logistics.ts#consumeDiesel`,
:1430–1480) return it; have `fuelConsumptionPosting` / `postWorkOrderCosts` price
burn from the FIFO lot value instead of calling `deliveredFuelPriceCentsPerL` on
burn quantity. Keep the helper for quoting only.

### M3 — Dry-fuel pause not surfaced by `get_work_order_resume`; resume does not re-check fuel

**Evidence.** Pause: `engine/machinery-system.ts:588–600` pauses a dry-tank order
as `paused_operator` with reason `'machine refuel — tank dry'`. Read:
`tools/registry/scheduler.ts#get_work_order_resume` (:1176–1245) calls
`engine/scheduler/carry-over.ts#autoResumeDecision` (:638–729), whose closed
`ResumeDecision` code set (:578–599) has no fuel member, so it returns
`WORK_ORDER_PAUSED` with a generic operator reason. Resume:
`tools/registry/scheduler.ts#resumeContextFor` (:1545–1568) sets
`allowOperatorResume: true`; `#resumableMachineFor` (:1580–1622) checks condition,
out-of-service, claims and capability but not `fuelTankL`; the preflight gate in
`tools/registry-work-order-activation.ts:961–996` is likewise not invoked. The dry
order reactivates and is only re-paused at the next tick by
`engine/scheduler/index.ts:1044–1069` (`FUEL_EMPTY`).

**Impact.** The agent asking "why is this order stuck / can I resume it?" is told
only "operator pauses are never resumed automatically"; it is not directed to
`refuel`, and a manual resume can put the order back on a dry tank.

**Exact fix.** Add a `FUEL_EMPTY`/`FUEL_RESERVE_INSUFFICIENT` hold branch to
`engine/scheduler/carry-over.ts#autoResumeDecision` carrying `fuelTankL`,
`reserveL`, `enablingTool:'refuel'` and the bound machine id, sourced from a new
optional fuel field on `ResumeDecisionContext`; thread it from
`tools/registry/scheduler.ts#resumeContextFor`. In `#resumableMachineFor`, call
`engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (or the same
`fuelTankL <= FUEL_TANK_RESERVE_L` predicate) before returning true.

### M4 — Contamination/quality-uplift chain has no producer or stamper; `refuel` skips the burn lot gate

**Evidence.** `lat.md/machinery-labor.md#Fuel and logistics` claims "All exits pass
the lot gate" and contamination raises burn via
`engine/machinery.ts#stampMachineFuelQuality` (:2238–2252) /
`#fuelQualityUpliftPct` (:2221–2224). Current source:
`stampMachineFuelQuality` has **no caller** anywhere in `src/farmbench` (grep:
definition only); `fuelQualityUpliftPct` is read in `machinery-system.ts:440` and
`:1010`, but no code writes `fuelContaminationPct` on a machine.
`engine/fuel-pricing.ts#fuelLotExitGate`/`#fuelLotOutletGate` (:101–121, :163–186)
have live callers only in `tools/registry/insurance.ts:102`,
`tools/registry/market-channels.ts:685`, `engine/lender.ts:216`;
`tools/registry/machinery-logistics.ts#consumeDiesel` (:1430–1480) checks only a
null grade (:1029–1044). The only stamp writers are clean/0 in
`engine/scenario.ts#OPENING_DIESEL_LOT` (:70–80) and `summer` on delivered lots
(`machinery-system.ts:1184–1188`), so no contaminated lot can arise in a season.

**Impact.** The advertised "cheap bad fuel raises burn" trade-off is inert:
`fuelQualityUpliftPct` is permanently 0, and a contaminated lot (if injected)
would be burnable through `refuel` while still refused at sale/collateral/insurance.

**Exact fix.** In `tools/registry/machinery-logistics.ts#consumeDiesel`, call
`fuelLotOutletGate(lot, 'burn')` (with `requireWinter` in a freezing window) per
drawn lot and refuse with its `code`/`disposal` before mutating inventory/cash;
weight drawn contamination by litres and call `stampMachineFuelQuality` on the
refuelled machine (export it from `src/farmbench/public/engine-operations.ts` if
needed). Add at least one engine/tool path that stamps a lot contaminated so the
uplift has a producer.

### M5 — Fractional shortfall throws `RangeError` in `refuel`

**Evidence.** `tools/registry/machinery-logistics.ts#refuelToolEntry` validates
`litres` as a safe integer (:809), but `space = capacity − tankBefore` (:903) uses
a tank written with hundredth-litre rounding (`machinery.ts#fuelBurnAgainstReserve:1506`,
`machinery-system.ts:515/526`), so `fill = Math.min(litres, space)` (:917) may be
fractional. When yard stock is below `fill`, `shortfall = fill − fromYard` (:995)
is fractional and `fuelDeliveryCostCents(shortfall, …)` (:1013) throws
`engine/fuel-pricing.ts:46` (`Number.isSafeInteger` required).

**Impact.** A next-morning delivery cannot be scheduled when a partially burned
tank is refilled from a depleted yard — the public tool throws instead of
returning a code the agent can act on.

**Exact fix.** Round `fill` to whole litres at :917 (e.g. `Math.floor` to avoid
overfills) or relax `fuelDeliveryCostCents` to fractional-litre pricing in
integer cents and round the scheduled `quantity` at :1303; keep `costCents` as the
single quoted/posted amount.

---

## Low

### L1 — No burn forecast in orientation

**Evidence.** `engine/observe.ts` fuel view (:266–302) and
`tools/registry/machinery.ts` status rows (:727–747) publish tank, capacity,
reserve, usable litres, diesel stock and price ladder but no burn forecast; no
fuel runaway/forecast symbol exists in `src/farmbench`. **Fix:** add a bounded
`phasesOfFuelRemaining` derived from `usableL` and
`engine/machinery-system.ts#workOrderFuelBurnL` (:873–923), labelled as an
engine-derived estimate.

### L2 — Fixed 5 L reserve for every tank size

**Evidence.** `engine/machinery.ts#FUEL_TANK_RESERVE_L` (:1400) is consumed by
`machine-capability.ts:292`, `#fuelBurnAgainstReserve:1504` and the readouts, but
tank sizes range 70–500 L (`#defaultFuelCapacityL`, :1534–1549). **Fix:** use
`max(5, capacity × reservePct)` and pass capacity into the gate/burn/readout, or
document the flat floor in `lat.md/machinery-labor.md#Fuel and logistics`.

### L3 — Blocked-on-fuel state not persisted on the order

**Evidence.** `engine/scheduler/index.ts#runScheduler` emits `FUEL_EMPTY`
(:1064–1068) and `machineCapabilityVerdict` fails at :1044/:1221, but
`pauseWorkOrder` stores only a reason string; no `lastGateCode`/`lastGateTick`
exists on `WorkOrderState`. **Fix:** stamp `lastGateCode`, `lastGateTick` and
`enablingTool:'refuel'` on refused dispatch and surface them in `get_work_orders`.

### L4 — Delivery quote floors diesel at 120c, burn price does not

**Evidence.** `engine/fuel-pricing.ts#fuelDeliveryCostCents:52` uses
`Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)`;
`engine/machinery.ts#deliveredFuelPriceCentsPerL:1385–1388` uses
`dieselCentsPerL` directly. `dieselQuoteCentsPerL` can return a positive catalog
price below 120. **Fix:** apply one shared floor helper in both or remove both
floors so quote and burn use the same base.

---

## Verified working (not findings)

- `engine/machinery.ts#machineFuelBurnL` (:1552) is live via
  `engine/machinery-system.ts:404` (→ `#workOrderFuelBurnL`, :873/:922) and
  `tools/registry/inputs.ts:960`; it mutates the real tank through
  `fuelBurnAgainstReserve` at `machinery-system.ts:413–416`, :506/:515/:526.
- `engine/machinery.ts#refuelTank` (:613) is a live clamp called inline at
  `machinery-logistics.ts:954`/`:1064`; not dead, though fill logic is at the caller.
- `FUEL_TANK_RESERVE_L` is consumed by gate, burn clamp, readouts, notices and
  the `fuel-buffer` governing constraint (`machine-capability.ts:290–305`;
  `machinery.ts:1504`; `capacity.ts:883–900`).
- `engine/fuel-pricing.ts#fuelDeliveryCostCents` quotes the same cents that
  `machinery-logistics.ts#scheduleFuelDelivery` posts (:1263 vs :1273–1285) and
  `deliverDueFuel` lands it next morning with a matching inventory lot
  (`machinery-system.ts:1124–1207`).
- `engine/scheduler/index.ts#postWorkOrderCosts` posts a volume-derived price
  (`burnLitres × deliveredFuelPriceCentsPerL`, :2150–2158), not a flat hourly
  charge; a zero-litre pass posts nothing (:2145–2149, :2198).
- Dry tank is refused at dispatch (`FUEL_EMPTY`, `machine-capability.ts:290–305`)
  and at activation (`FUEL_RESERVE_INSUFFICIENT`,
  `registry-work-order-activation.ts:961–996`); wear/hours are not accrued on a dry
  pass (`machinery-system.ts:511–517`).
- `get_machinery_status`, `get_inventory`, `buildObservation.fuel` and
  `get_financial_report(category='fuel'|'fuel_expense')` expose the fuel state and
  ledger legs (`registry/machinery.ts:727–747`; `registry/observe.ts:421`, :194–303;
  `observe.ts:266–302`).
- Leak settlement is once-keyed and balanced (`fuel-pricing.ts#postFuelTankLeakCostOnce`,
  :262–308; caller `machinery-system.ts:2192`).

## Resolved since prior audit

**No prior finding is resolved in this checkout.** Re-deriving every prior item
from current source:

| Prior finding | Current status |
|---|---|
| F1 double expense / double inventory credit | **Open** — H1; legs unchanged at `machinery-logistics.ts:1079–1097` and `machinery.ts:1370–1373` via `scheduler/index.ts:2166–2197`. |
| F2 requested vs applied burn litres | **Open** — M1; `scheduler/index.ts:2556–2577` still recomputes requested burn. |
| F3 bulk tier re-derived per event | **Open** — M2; `deliveredFuelPriceCentsPerL` still picks a tier from burn litres. |
| F4 blocked-on-fuel state not persisted | **Open** — L3; no `lastGateCode` on `WorkOrderState`. |
| F5 fixed 5 L reserve | **Open** — L2; `FUEL_TANK_RESERVE_L = 5` still flat. |
| F6 no burn forecast in observation | **Open** — L1; no forecast field in `observe.ts:266–302` / `registry/machinery.ts:727–747`. |

Additions verified live since the prior report (they do **not** close any finding):
the preflight `FUEL_RESERVE_INSUFFICIENT` activation gate
(`registry-work-order-activation.ts:961–996`); the `fuel-buffer` governing
constraint in `capacity.ts:883–900`; the fuel-lot exit-gate family and priced leak
settlement (`fuel-pricing.ts:101–186, 221–308`) with the `machinery-system.ts:2192`
caller. The historical report's line numbers are stale; this audit cites current
lines only.

Runtime behaviour was not re-probed: the fixed-seed dispatcher probe was skipped
per operator instruction, so all statuses above are static source findings.
