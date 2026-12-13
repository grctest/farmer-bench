# Findings and fixes - fuel reserve gating

Ranked Critical / High / Medium / Low. Every finding is source-verified by
`file:symbol` with its live-caller chain. No dispatcher probe was run in this
batch (runtime not re-probed); the fixed-seed probe design is in
`08-evidence-and-settlement.md`. Fixed setup for any future probe: `--seed 1`,
standard realism ruleset, 365 days.

Counts: 0 Critical, 1 High, 2 Medium, 0 Low.

---

## FR-01 - Fuel is expensed twice: at refuel and again at work

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** yard refuel `src/farmbench/tools/registry/machinery-logistics.ts:1069-1070`,
  `1122-1145` (fuel_expense debit / inventory credit); pump refuel `985-1035`;
  work burn `src/farmbench/engine/scheduler/index.ts:2472-2500` ->
  `postWorkOrderCosts` `2053-2130` -> `fuelConsumptionPosting`
  `src/farmbench/engine/machinery.ts:1406-1436` (fuel debit / inventory credit);
  account chart `engine/ledger.ts:94-95` (`fuel` and `fuel_expense` are both
  expense accounts). Tests pinning each half:
  `tests/unit/engine/p1-fuel-refuel.test.ts:39-52`,
  `tests/unit/w3-fuel.test.ts:87-107`.
- **Why:** the diesel lot value is expensed when it is drawn into the machine
  tank, then the same litres are expensed again when the machine works. The
  machine tank is not a ledger asset, so the first debit has no carry. The
  inventory account is credited twice for one lot removal. The pump path
  additionally credits inventory for fuel bought for cash.
- **Exact fix:** settle once. Preferred: add a `fuel_in_tanks` asset account;
  refuel debits it (crediting inventory or cash, plus the delivery fee to
  cash), and work debits `fuel` / credits `fuel_in_tanks` for the applied
  burn. Minimal alternative: drop the `fuel`/`inventory` entry from
  `postWorkOrderCosts` (`scheduler/index.ts:2072-2115`) and keep fuel charging
  at refuel only.
- **Positive regression:** after one refuel and one work phase, total fuel
  expense equals the delivered value of the litres burned, and the inventory
  account changes exactly by the yard lot value removed.
- **Negative regression:** refuel still clamps to tank capacity and still
  charges the shortfall delivery; work still posts wear and still refuses a dry
  machine.

---

## FR-02 - A nearly dry tank still works one full phase; the charge exceeds the draw

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** gate `src/farmbench/engine/scheduler/machine-capability.ts:293-305`
  (`<= FUEL_TANK_RESERVE_L`); draw cap
  `src/farmbench/engine/machinery-system.ts:416-430` via
  `engine/machinery.ts:1562-1582`; charge
  `engine/scheduler/index.ts:2477-2495`; pause after the fact
  `machinery-system.ts:598-606`; correct pattern
  `tools/registry/inputs.ts:986-1025`.
- **Why:** a tank at 5.1 L passes dispatch, the order progresses a full phase,
  the scheduler posts the full theoretical burn, and the machinery pass then
  caps the physical draw at 0.1 L and pauses. The ledger is charged litres that
  were never burned, and the reserve floor does not actually gate the work.
- **Exact fix:** gate progress on
  `fuelTankL - requiredBurn > FUEL_TANK_RESERVE_L`, posting the refused order
  with `FUEL_RESERVE_LOW`/`FUEL_EMPTY` and `enablingTool: 'refuel'`, and post
  only the applied draw (mirror `inputs.ts:1002-1025`).
- **Positive regression:** at 5.1 L with a 10 L requirement the order does not
  progress and no fuel is charged; the agent gets a refuel refusal.
- **Negative regression:** with a full tank the drawn and charged litres are
  identical and the order progresses as today.

---

## FR-03 - Resume paths and `get_work_order_resume` are fuel-blind

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/scheduler.ts:1530-1549`
  (`resumeContextFor`), `1161-1225` (`get_work_order_resume`), `1297-1440`
  (`resume_work_order`); scheduler resume loops
  `src/farmbench/engine/scheduler/index.ts:1710-1740`, `1796-1810`.
- **Why:** the resume decision re-validates window, operator, field
  trafficability and machine grounding but never the fuel tank, and the resume
  readout has no fuel field. An order paused on `machine refuel - tank dry` can
  be reported as resumable and resumed, then works another phase before the
  machinery pass pauses it again (FR-02).
- **Exact fix:** call `machineCapabilityVerdict` (which already returns
  `FUEL_EMPTY` with `enablingTool: 'refuel'`) from `resumeContextFor` and from
  both resume loops, and add `fuelTankL`, `reserveL`, `usableL`, `dry` and
  `enablingTool` to the `get_work_order_resume` data.
- **Positive regression:** a dry-tank pause reports `allowed: false` with `FUEL_EMPTY` and `refuel`.
- **Negative regression:** a fuelled order's resume decision and telemetry are unchanged.

---

## Non-findings / verified sound

- All named helpers have live callers: `machineFuelBurnL`
  (`machinery-system.ts:416`, `941`; `scheduler/index.ts:2477`),
  `refuelTank` (`machinery-logistics.ts:988`, `1103`),
  `fuelDeliveryCostCents` (`machinery-logistics.ts:1052`, `1310`, `1411`;
  `drying.ts:1053`; `power-system.ts:377`; `automation-effects.ts:677`;
  `storage.ts:672`; `infrastructure.ts:761`),
  `FUEL_TANK_RESERVE_L` (five consumers, stage 4).
- The tank clamp is the shared `refuelTank` helper, not an inline duplicate.
- Yard delivery prices come from state (`dieselQuoteCentsPerL`) and never from
  caller arguments; winter grade comes from the drawn lots.
- The fuel tank leak cost helper `postFuelTankLeakCostOnce`
  (`fuel-pricing.ts:271`) is live at `machinery-system.ts:2226`.
