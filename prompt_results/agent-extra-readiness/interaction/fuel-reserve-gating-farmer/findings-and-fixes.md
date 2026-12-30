# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/extra-prompts/interaction/12-fuel-reserve-gating-farmer.md`.

Method: `source-verified` live-caller chains plus fixed-seed (`--seed 1`)
dispatcher probes (`probes/probe-01..06`). Year-scale evidence is limited to
the committed reference artifact; see [verification.md](verification.md).

Severity scale: **high** = the agent is misled or the loop can stall in a way
it is told is safe; **medium** = real economic/accounting divergence; **low** =
clarity/observability seam.

| ID | Severity | Finding |
|---|---|---|
| F1 | high | `get_work_order_resume` + `resume_work_order` bypass the dry-tank gate |
| F2 | medium | `refuel` returns `OK` with 0 L delivered when the yard is empty |
| F3 | medium | Fuel cost split across `fuel` and `fuel_expense` accounts |
| F4 | medium | Tillage `fuelMultiplier` never reaches the physical tank draw |
| F5 | low | No burn forecast on any readout |
| F6 | low | Observation diesel quote omits the catalog base |
| F7 | low | TMR-mixer burn credits `inventory` without drawing a diesel lot |
| F8 | low | Observation fuel block nested under `v6` |

---

## F1 — High — the dry-fuel recovery surface disagrees with the gate

**Evidence (runtime-probed, `probe-03`):** after a 25 L tank ran to the 5 L
reserve and paused with `pausedReason: "machine refuel — tank dry"`:

- `get_work_order_resume` returned `{ allowed: true, action: "resume" }`;
- `resume_work_order` returned `OK` and set the order `status: "active"`
  with a 5 L tank;
- the next `end_phase` re-paused it with `pausedReason: "FUEL_EMPTY"`;
- `activate_work_order` on the same order correctly returned `FUEL_EMPTY`.

**Cause (source-verified):**

- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
  (line 658) never reads the machine's fuel.
- `src/farmbench/tools/registry/scheduler.ts:1550#resumeContextFor` hard-codes
  `operatorAvailable: true` and `allowOperatorResume: true`.
- `resume_work_order` (`tools/registry/scheduler.ts:1317`) calls
  `resumableMachineFor` (`:1585`), which checks condition, out-of-service,
  claim and capability but not `fuelTankL`. It never calls
  `machineCapabilityVerdict`.
- `get_work_order_resume` (`:1181`) only runs `autoResumeDecision`.

**Fix:**

1. In `resume_work_order`, after resolving `boundMachine` and before
   `resumeWorkOrder(...)`, run
   `machineCapabilityVerdict(state, order, machine, equipment)` and, when
   `!verdict.ok`, return `{ state, code: verdict.code, data: { workOrderId,
   machineId, ...verdict.data } }` — reusing the `FUEL_EMPTY` payload and
   `enablingTool: 'refuel'`.
2. Extend `autoResumeDecision`'s context (`ResumeDecisionContext`) with an
   optional `fuelVerdict` (or `usableFuelL` + `requiredL`) and return a `hold`
   with `code: 'FUEL_EMPTY'`, `enablingTool: 'refuel'` when the bound machine
   is at/below `FUEL_TANK_RESERVE_L`, or the first-session projection from
   `registry-work-order-activation.ts:1087` exceeds usable litres. That fixes
   both `get_work_order_resume` and `get_night_resume_plan` from one authority.

**Regression test:** extend
`tests/unit/entity-readiness/equipment-row-crop-tractor-150.test.ts` (or the
fuel suite) with a dry-tank paused order asserting both
`get_work_order_resume.allowed === false` and `resume_work_order` code
`FUEL_EMPTY`.

---

## F2 — Medium — `refuel` returns `OK` with 0 L delivered when the yard is empty

**Evidence (runtime-probed, `probe-02`):** with every diesel lot removed and
`row_crop_tractor_150` at 0 L, `refuel {machineId, litres: 100, source:'yard'}`
returned `code: 'OK'`, `litres: 0`, `fuelTankL: 0`, `usableL: 0`, and only
scheduled `FUEL-row_crop_tractor_150-0` for next morning in the yard. A
follow-up `activate_work_order` gets `FUEL_EMPTY`.

**Cause (source-verified):** `tools/registry/machinery-logistics.ts`, the
machine yard-refuel branch (~lines 1090-1180): when `fromYard === 0` and
`shortfall > 0`, the handler still returns `code: 'OK'` with
`litres: 0` and `delivery`. The engine is correct that the delivery lands in
the yard, but the envelope reads as success.

**Fix:**

- Add a `pendingDeliveryL` / `tankAfterL` note and return a distinct code such
  as `FUEL_DELIVERY_SCHEDULED` when `fromYard < litres` (or when
  `fromYard === 0`), with `enablingTool: 'refuel'` and a message telling the
  agent to wait for the morning arrival and refuel again.
- Alternatively, when a yard delivery is scheduled from the machine-refuel path,
  apply the delivered litres to the machine on arrival (if that is the intent),
  or document the two-step flow in `lat.md/machinery-labor.md#Fuel and logistics`.
- Register the new code in `tools/tool-codes.ts` and
  `src/_astro/src/game/language.ts`.

**Regression test:** a unit test asserting the machine-refuel envelope code
and `litres === 0` when inventory has no diesel.

---

## F3 — Medium — fuel cost is split across two expense accounts

**Evidence (runtime-probed, `probe-04`):** `get_financial_report
{category:'expense'}` reports one `fuel_expense` row (12000 c) and no `fuel`
row; the on-board tank path never debits `fuel`. `probe-04` shows
`fuel.debitsCents = 0`.

**Cause (source-verified):**

- `fuel_expense`: `machinery-logistics.ts:913` (pump refuel), `:1095`
  (yard refuel), `storage.ts:724` (drying), `infrastructure.ts:861/875`,
  `automation-effects.ts:952`.
- `fuel`: `scheduler/index.ts:2198` (`postWorkOrderCosts` tankless burn),
  `machinery.ts:1420` (`fuelConsumptionPosting` via `inputs.ts:1005`),
  `fuel-pricing.ts#postFuelTankLeakCostOnce` (cleanup leg).
- `CHART_OF_ACCOUNTS` in `src/farmbench/engine/ledger.ts:96-97` publishes both
  as separate expense rows.

**Fix (pick one):**

1. **Collapse** — change `accountId: 'fuel'` to `'fuel_expense'` in
   `scheduler/index.ts:2198`, `machinery.ts:1420`, and the tank-leak cleanup
   entry in `fuel-pricing.ts`, and remove/alias the chart entry. Or
2. **Roll up** — add a `fuel` + `fuel_expense` aggregate line to
   `financialReportTool` (`tools/registry/observe.ts:206`) and note it in
   `lat.md/finance.md#Ledger`.

**Regression test:** after a tankless burn or tank-leak cleanup, assert both
fuel accounts sum under one reported fuel line.

---

## F4 — Medium — tillage `fuelMultiplier` never reaches the physical tank draw

**Evidence (source-verified):**

- The only consumer of `tillagePolicyFor(field).fuelMultiplier` is
  `src/farmbench/engine/scheduler/index.ts:2565-2589`, which multiplies the
  scheduler's `burnLitres` (`workOrderFuelBurnL(...) * tillageFactor`).
- The physical draw in `src/farmbench/engine/machinery-system.ts:411-419` calls
  `machineFuelBurnL(hours, fuelRateLPerHour(...), fuelUplift)` where
  `fuelUplift` (`regimeFuelUplift`, `:1046`) covers calibration, weight, fuel
  quality and deep-till — not tillage policy.
- `postWorkOrderCosts` (`scheduler/index.ts:2152`) ignores `burnLitres` for
  on-board tank machines (`onBoardTank` → `fuelCents = 0`), so the scheduler's
  tillage-scaled number reaches no ledger either.
- `TILLAGE_POLICIES` publishes `no_till: 0.05`, `strip_till: 0.5`,
  `reduced: 0.7` (`src/farmbench/engine/tillage-policy.ts:18`).

**Fix:** multiply the physical burn by the field's tillage multiplier inside the
tick (in `machinery-system.ts` around line 411, resolve
`state.fields.find(f => f.id === operatingOrder.fieldId)` and pass
`regimeFuelUplift(...) + terrainUplift` plus a tillage term), or add
`tillageFuelMultiplier` to `regimeFuelUplift`. Ensure `workOrderFuelBurnL`
(pre-flight) uses the same single helper so the `FUEL_RESERVE_INSUFFICIENT`
projection and the tick agree.

**Regression test:** an on-board tank on a `no_till` field draws ~0.05× the
litres of a conventional field for the same pass.

---

## F5 — Low — no burn forecast on any readout

**Evidence (runtime-probed, `probe-01`):** `get_observation`'s `v6.fuel` has no
forecast/burn key (`burnForecastKeys: []`); `get_machinery_status` publishes
the rate (`pumpRateLPerHour`) but no per-order/field projection. The only
projection is the internal pre-flight value returned after a refusal
(`FUEL_RESERVE_INSUFFICIENT.requiredL`, `probe-03`).

**Fix:** publish an advisory projection in `v6.fuel`, e.g. per machine
`{ rateLPerHour, uplift, burnPerAcreL }` computed with `machineFuelBurnL`; and
in the `ACTIVATE_WORK_ORDER`/`get_work_order_resume`/pre-flight view round
trip. Mark it `settlementInput: false` like other advisory projections
(`observe.ts#advisoryProjection`).

**Regression test:** `get_observation` includes `v6.fuel.projection` with a
finite `burnPerAcreL` equal to the tick's computed burn per acre.

---

## F6 — Low — observation diesel quote omits the catalog base

**Evidence (source-verified):** `src/farmbench/engine/observe.ts:413` calls
`dieselQuoteCentsPerL({ yearIndex, day, supplyShocks, market })` with no
`catalogProduct`. The refuel path
(`tools/registry/machinery-logistics.ts:819`) passes the catalog diesel row, as
does `postWorkOrderCosts` (`scheduler/index.ts:2160`, via `dieselProduct`).
With the current catalog (`catalog/data/products/fuel.json` base 120 c/L) the
numbers agree, so this is invisible today; a catalog base change would desync
the published quote.

**Fix:** pass
`catalogProduct: <catalog diesel row>` into the `observe.ts` call. The
observation function needs the catalog (it already receives `options.catalog`
in `buildObservation`, `observe.ts:5509`).

---

## F7 — Low — TMR-mixer burn credits `inventory` without drawing a diesel lot

**Evidence (source-verified):** `tools/registry/inputs.ts:1005` calls
`fuelConsumptionPosting` (`machinery.ts:1420`), which emits
`fuel` debit / `inventory` credit. The mixed TMR path only reduces
ration-component lots (`inputs.ts:1071` onward); no diesel lot is drawn, so the
`inventory` account and the sum of lot `valueCents` diverge by the burn value.

**Fix:** in the TMR path, either draw the burn litres from the diesel lots via
the same FIFO helper as `consumeDiesel`, or post `fuel` debit / `cash` credit
(like pump refuel) rather than crediting `inventory`.

---

## F8 — Low — observation fuel block is nested under `v6`

**Evidence (runtime-probed, `probe-01`):** top-level `get_observation` keys do
not include `fuel`; the fuel view is at `data.v6.fuel` (`observe.ts:940`,
`:4270`). Tools like `get_machinery_status` and `get_inventory` are top-level
domain views, so an agent scanning top-level keys misses the yard stock,
reserve count and quote.

**Fix:** add a top-level `fuel` alias to `buildObservation`'s return (sharing
the same object as `v6.fuel`), or document the nesting in
`lat.md/machinery-labor.md#Fuel and logistics`.

---

## Verified negatives (the suspected dead/advisory seams)

The prompt's specific suspicions were checked and **do not** reproduce:

| Suspected defect | Result | Evidence |
|---|---|---|
| Same litres expensed twice (refuel + burn) | **No** — `postWorkOrderCosts` skips fuel when `onBoardTank`, posting wear only | `probe-04`, `scheduler/index.ts:2172-2186` |
| `machineFuelBurnL` has no live caller | **No** — tick (`machinery-system.ts:412`), pre-flight (`:989`), TMR (`inputs.ts:960`) | `probe-03`, source |
| `refuelTank` is dead / duplicated inline | **No** — `refuel` calls it for the clamp (`machinery-logistics.ts:929`, `:1073`) | `probe-05`, source |
| `FUEL_TANK_RESERVE_L` is a dead floor | **No** — burn floor, obs, `FUEL_EMPTY`, pre-flight, status | `probe-03`, `probe-06` |
| `fuelDeliveryCostCents` is not the charged price | **No** — quote = ledger debit on every path | `probe-02`, `probe-04` |
| `runScheduler` posts a flat hourly fuel charge | **No** — tankless posts litres × delivered price; tank regime posts no fuel at burn | `probe-04`, `scheduler/index.ts:2152` |
| Dry tank can bind and run a work order | **No** — `FUEL_EMPTY` at activation, `FUEL_RESERVE_INSUFFICIENT` for a thin tank, tick pause at the floor | `probe-03` |

## Notes

- Prior report contents were replaced; this pass re-derived everything from the
  current tree and added the `probes/` evidence.
- No `src/`, test, catalog, config or `lat.md/` files were modified.
- The day-1 winter lay-up that lays up the whole fleet (reported in the
  `wear-breakdown-capacity-farmer` audit) is not re-reported here; probe-04
  records it (`laidUpAfterNight`) and calls `unlay_machine` to continue.
