# Stage 8 — Evidence and settlement

Persona step: decide whether a fixed-seed year shows fuel state changing decisions and cash, or is cosmetic.

## Runtime probe (label: runtime-probed)

Node 26 `--experimental-strip-types` with a `globalThis.Bun` catalog-I/O shim and `bun:sqlite` loader alias; no Bun binary, provider or persistence calls. Seed `1`.

- Baseline: `get_machinery_status` → `utility_tractor_75 tank 70/cap 70 usable 65 reserve 5`; `get_inventory` → `L-001 diesel 1000L`.
- Synthetic drawdown to 10 L then `refuel({machineId:'utility_tractor_75', litres:100, source:'pump'})` → `OK`, 60 L filled, `costCents:8400`, `effectiveCentsPerL:140`, `fuelTankL:70`, ledger `POST-000002` with `fuel_expense debit 8400 / cash credit 8400`; cash 10,000,000 → 9,991,600.
- `refuel` on an implement (`planter_8row`) → `POWER_UNIT_REQUIRED` with `enablingTool:'refuel'`; no state change.
- `get_action_capacity` and `get_machinery_status` agree on reserve/capacity fields.

Source-verified (not probed): `machineFuelBurnL` draw, `FUEL_TANK_RESERVE_L` clamp, `FUEL_EMPTY` gate, `postWorkOrderCosts` regime posting, `fuelDeliveryCostCents` delivery path and next-morning arrival.

## Settlement assessment

Fuel is **not cosmetic**: refuel posts balanced ledger entries and changes cash/tank, the reserve is enforced by burn and capability gates, and a dry order is paused. It is **partially incoherent**: pump pricing bypasses `fuelDeliveryCostCents`, and scheduler burn posting uses the base price rather than the delivered/bulk price, so the economy advice in `lat.md/machinery-labor.md#Fuel and logistics` is only partly realised.

## Fix priorities

1. Unify the pump quote with `fuelDeliveryCostCents` or label the pump premium explicitly (`tools/registry/machinery-logistics.ts:586-588`).
2. Store the paid diesel price on the machine at refuel and use it in `postWorkOrderCosts:1707-1713`.
3. Add burn forecast and reserve to `get_action_capacity`/`Observation`.
4. Enrich `get_work_order_resume` for dry-tank pauses.
