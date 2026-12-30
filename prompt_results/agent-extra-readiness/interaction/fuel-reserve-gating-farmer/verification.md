# Verification

Re-derived against the current `src/` and `lat.md/` tree on 2026-12-29 for
`prompts/extra-prompts/interaction/12-fuel-reserve-gating-farmer.md`.

## Evidence classes

- `source-verified` — file, symbol, exports and live-caller occurrences checked
  in `src/`.
- `runtime-probed` — fixed-seed (`--seed 1`) public-dispatcher probes run with
  `createRun({seed:'1'})` → `createSession` → `invokeTool`; source and `.out`
  live under `probes/`.
- `reference-artifact` — committed `docs/reference/scripted-year-baseline.json`.

No live model provider was invoked.

## Limitation (year scale)

A full 365-day live dispatcher year is impractical here (≈10 s+ per simulated
day → >1 h per year, as noted in the task brief). Year-scale evidence is
therefore limited to:

- the committed `docs/reference/scripted-year-baseline.json` (seed 1, 2 and 3
  attempts), which records only final NAV/lots/hashes and **mentions fuel zero
  times** (checked in `probe-06`), and
- fixed-seed day-scale probes (`probes/`).

This does **not** replace a 365-day replay. Year-scale fuel spend, annual
delivery timing and multi-season reserve behaviour remain unprobed; every
finding here is day-scale runtime-probed or source-verified.

## Prompt anchor resolution

| Anchor | File | Exported | Live caller chain |
|---|---|---|---|
| `engine/machinery.ts#machineFuelBurnL` | yes | yes | `machinery-system.ts:412` (tick draw), `machinery-system.ts:989` (`workOrderFuelBurnL`), `tools/registry/inputs.ts:960` (TMR mix) |
| `engine/machinery.ts#refuelTank` | yes | yes | `tools/registry/machinery-logistics.ts:929`, `:1073`; `public/engine.ts:807`, `public/engine-operations.ts:110` |
| `engine/machinery.ts#FUEL_TANK_RESERVE_L` | yes | yes | `fuelBurnAgainstReserve` (machinery.ts:1579), `lowFuelReserveObservation` (:1551), `machine-capability.ts:314`, `registry-work-order-activation.ts:1080`, `machinery-logistics.ts:1160/1166`, `observe.ts:376` |
| `engine/fuel-pricing.ts#fuelDeliveryCostCents` | yes | yes | `machinery-logistics.ts:1272`, `:1373` (`orderYardFuel`), `drying.ts:1138`, `power-system.ts:441`, `automation-effects.ts:876`, `infrastructure.ts:842`, `storage.ts:630` |
| `engine/scheduler/index.ts#runScheduler` | yes | yes | `createSchedulerSystem` tick at `scheduler/index.ts:2545` |
| `engine/scheduler/index.ts#postWorkOrderCosts` | yes | yes | `scheduler/index.ts:2587` |
| `tools/registry/machinery.ts#get_machinery_status` | tool | — | tool registry |
| `engine/observe.ts#buildObservation` | yes | yes | `tools/registry/observe.ts:328` (`get_observation`) |
| `tools/registry/scheduler.ts#get_work_order_resume` | tool | — | tool registry |

Doc anchors resolved: `lat.md/machinery-labor.md#Fuel and logistics`,
`lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/scheduler.md#Scheduling loop`.
No `lat.md` claim about burn, reserve or delivery pricing was found to
contradict the implementation; the docs do not claim a burn forecast.

## Live-caller audit of helpers the docs name

| Helper | Live caller | Verdict |
|---|---|---|
| `machineFuelBurnL` | machinery tick, `workOrderFuelBurnL`, TMR mix | live |
| `refuelTank` | yard/pump `refuel` (clamp), not duplicated inline | live |
| `FUEL_TANK_RESERVE_L` | burn floor, observation, pre-flight gate, `FUEL_EMPTY` | live (not dead) |
| `fuelDeliveryCostCents` | yard refuel, yard order, drying, power, automation, storage | live |
| `fuelBulkDiscountRate` | `fuelDeliveryCostCents`, `deliveredFuelPriceCentsPerL`, refuel data | live |
| `deliveredFuelPriceCentsPerL` | `postWorkOrderCosts`, `fuelConsumptionPosting` | live |
| `fuelBurnAgainstReserve` | machinery tick, TMR mix | live |
| `lowFuelReserveObservation` | observation, status, pre-flight gate, tick | live |
| `dieselQuoteCentsPerL` | refuel, `postWorkOrderCosts`, observation, drying | live |

No doc-named fuel helper was found to be declaration-only.

## Probe index

| Probe | Runtime | Output |
|---|---|---|
| `probes/probe-01-orientation.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-02-quote-delivery.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-03-burn-reserve-gating.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-04-cost-posting.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-05-economy.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-06-settlement-evidence.seed1.ts` | yes | `…seed1.out` |

Probe determinism and injection notes:

- Every probe fixes `seed = '1'` and boots `createRun({ seed, catalog })` once.
- Entry-path scenarios set machine tank litres / condition directly on the
  cloned base state to reach a gate inside one phase; the injections are stated
  in each probe header. Everything read afterwards comes from a public tool call
  or the returned state.
- The day-1 Night lay-up is a separate known defect (see the
  `wear-breakdown-capacity-farmer` audit): probe-04 either avoids the Night pass
  or calls `unlay_machine` and records the result. That interference is reported
  here only where it changes a fuel probe's path.

## Test cross-check

Existing focused tests were run and pass (20 tests, 0 fail):

- `tests/fuel-pricing.test.ts` — delivery price floor, tank overfill, reserve
  floor on the burn path.
- `tests/unit/w3-fuel.test.ts` — shared diesel quote, delivered cost, reserve
  burn floor, pump premium, machinery-system burn floor.

These cover the helper contract but not the resume gate (F1) or the 0-litre
`refuel` OK envelope (F2).
