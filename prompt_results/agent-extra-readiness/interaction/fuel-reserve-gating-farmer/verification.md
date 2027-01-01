# Verification

Re-derived against the current `src/` and `lat.md/` tree on 2026-12-29 for
`prompts/extra-prompts/interaction/12-fuel-reserve-gating-farmer.md`; fix
verification refreshed on 2026-12-31.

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
The audit found no contradicting `lat.md` claim at the time; the fix pass
updated those docs to describe the shared fuel resume hold, tillage burn
multiplier, advisory burn projection, top-level fuel alias, delivery-scheduled
refuel envelope, fuel expense roll-up, and TMR tankless cash purchase.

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

Fix verification (2026-12-31), run only on touched/focused targets:

| Command | Result |
|---|---|
| `bun test tests/unit/fuel-reserve-gating-farmer.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/w3-fuel.test.ts tests/unit/engine/p1-fuel-refuel.test.ts tests/unit/engine/p1-integration-fixes.test.ts tests/unit/entity-readiness/equipment-tmr-mixer.test.ts tests/unit/agent-readiness-v6-fuel-logistics-farmer.test.ts tests/unit/fuel-reserve-gating-farmer.test.ts` | 69 pass, 2 fail |
| `bunx biome check src/farmbench/tools/registry/inputs.ts src/farmbench/tools/registry/scheduler.ts src/farmbench/tools/input-schema-fallbacks.ts tests/unit/fuel-reserve-gating-farmer.test.ts` | 0 errors, 3 warnings (pre-existing `noShadow` in `scheduler.ts`) |
| `lat check` (run because `lat.md` changed) | 278 pre-existing errors, none introduced by this change |

The two failures are unrelated pre-existing lien-guard tests in
`tests/unit/engine/p1-integration-fixes.test.ts` (`sell_bulk_lot refuses a
pledged lot` and `sell_fish refuses pledged fish`: expected
`SALE_REQUIRES_LIEN_RELEASE`, received `OK`). No file in the fuel-reserve
changes touches those sale paths.

The focused tests cover:

- `tests/fuel-pricing.test.ts` — delivery price floor, tank overfill, reserve
  floor on the burn path.
- `tests/unit/w3-fuel.test.ts` — shared diesel quote, delivered cost, reserve
  burn floor, pump premium, machinery-system burn floor.
- `tests/unit/fuel-reserve-gating-farmer.test.ts` — F1 dry-tank resume gate,
  F2 `FUEL_DELIVERY_SCHEDULED`, F3 fuel roll-up, F4 tillage tank draw, F5/F6/F8
  observation projection/top-level alias/catalog base, F7 TMR cash fuel,
  F10 no-tank `fuelReserveL: null`.
- `tests/unit/entity-readiness/equipment-tmr-mixer.test.ts` — mixer fuel/wear
  and reserve paths.

## Fix-verification probe rerun (2026-12-31)

All six fixed-seed probes were re-run in single-seed form and their `.out`
artifacts regenerated:

| Probe | Result |
|---|---|
| `probes/probe-01-orientation.seed1.ts` | OK; `burnForecastKeys: ['projection']`, top-level `fuel` present |
| `probes/probe-02-quote-delivery.seed1.ts` | OK; empty-yard refuel returns `FUEL_DELIVERY_SCHEDULED`, `pendingDeliveryL: 100`, `enablingTool: refuel` |
| `probes/probe-03-burn-reserve-gating.seed1.ts` | OK; `resumeView.allowed: false` / `decisionCode: FUEL_EMPTY`; `resume_work_order` code `FUEL_EMPTY`; order stays `paused_operator` |
| `probes/probe-04-cost-posting.seed1.ts` | OK; burn posts wear only, prepaid→inventory→fuel_expense chain intact |
| `probes/probe-05-economy.seed1.ts` | OK |
| `probes/probe-06-settlement-evidence.seed1.ts` | OK |
