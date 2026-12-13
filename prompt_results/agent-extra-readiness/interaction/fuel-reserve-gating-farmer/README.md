# Fuel-reserve-gating farmer - audit index

Prompt: `prompts/extra-prompts/interaction/12-fuel-reserve-gating-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: fuel burn, tank reserve and delivery costs gate field work and post to
the ledger rather than being display-only.
Audit mode: source-only (no dispatcher probe, no live provider, no full test suite).

## Verdict

**FAILS THE LEDGER LEG, PASSES THE GATING LEG - fuel is live, the reserve floor is a real gate,
but the same litre is expensed twice and a nearly dry tank can still work one phase.**

The named helpers all have live callers: `machineFuelBurnL` (scheduler cost and
the machinery tank draw), `refuelTank` (the `refuel` tool), `FUEL_TANK_RESERVE_L`
(dispatch gate, burn floor, refuel readout, notices) and `fuelDeliveryCostCents`
(`refuel`, drying, power, automation, storage). Capacity and dispatch really
refuse a tank at the reserve with `FUEL_EMPTY` and `refuel` as the enabling
tool, and the machinery pass really draws the tank down.

Two defects break "correctly charged": the yard refuel expenses the drawn diesel
(`fuel_expense`/`inventory`) and then work expenses the same litres again
(`fuel`/`inventory`), so fuel cost and the inventory credit are double-booked;
and dispatch only refuses at `<= 5 L`, so a tank just above the reserve can
work one full phase while the physical draw is capped at the reserve - the
ledger charges the full theoretical burn. The resume advisor is also fuel-blind.

Severity counts: 0 Critical, 1 High, 2 Medium, 0 Low.

## Economic result

Not a profitability audit. Fuel pricing, bulk discounts and delivery fees are
real and settled, but the double expense inflates the recorded fuel cost of every
refuel-and-work cycle. No model-provider run was made.

## Technical result (short form)

- Pricing: `src/farmbench/engine/fuel-pricing.ts:13-58`
  (`FUEL_BULK_DISCOUNT_TIERS`, `fuelDeliveryCostCents`), live callers
  `tools/registry/machinery-logistics.ts:1052`, `1310`, `1411`,
  `engine/drying.ts:1053`, `engine/power-system.ts:377`,
  `engine/automation-effects.ts:677`, `tools/registry/storage.ts:672`,
  `tools/registry/infrastructure.ts:761`.
- Burn: `engine/machinery.ts:1621-1650` (`machineFuelBurnL`), live from
  `engine/machinery-system.ts:416`, `941`, `tools/registry/inputs.ts:972`,
  `engine/scheduler/index.ts:2477-2495`.
- Reserve: `engine/machinery.ts:1461`, consumed by
  `fuelBurnAgainstReserve` (`1562-1582`),
  `scheduler/machine-capability.ts:293-305`,
  `tools/registry/machinery-logistics.ts:1018-1021`, `1194-1200`,
  `machinery-system.ts:2371`.
- Refuel: `engine/machinery.ts:651-681` (`refuelTank`), live at
  `tools/registry/machinery-logistics.ts:988`, `1103`.
- Cost posting: `engine/scheduler/index.ts:2477-2500` ->
  `postWorkOrderCosts` (`2053-2130`) -> `fuelConsumptionPosting`
  (`engine/machinery.ts:1406-1436`).

## Evidence basis

- source-verified: every finding cites `file:symbol` with its live-caller
  chain. That is the prompt's first evidence option.
- runtime-probed: none. Batch rules forbid the fixed-seed dispatcher probe the
  prompt describes, so runtime behaviour is marked "not re-probed". Probe
  design: `08-evidence-and-settlement.md`.
- historical: prior reports in this folder were not copied.

## Documents

| File | Covers | Prompt stage |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Tank, stock, burn forecast visible | 1 |
| [02-quote-and-delivery.md](02-quote-and-delivery.md) | `fuelDeliveryCostCents` and `refuel` | 2 |
| [03-burn.md](03-burn.md) | `machineFuelBurnL` -> real tank draw | 3 |
| [04-reserve-floor.md](04-reserve-floor.md) | `FUEL_TANK_RESERVE_L` consumed or dead | 4 |
| [05-work-gating.md](05-work-gating.md) | Empty tank dispatch and resume | 5 |
| [06-cost-posting.md](06-cost-posting.md) | `runScheduler` fuel cost formula | 6 |
| [07-economy.md](07-economy.md) | Bulk buying/reserve management changes cost | 7 |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Fixed-seed evidence or cosmetic | 8 |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, exact fixes | all |
| [verification.md](verification.md) | What was read, what was not run | - |
