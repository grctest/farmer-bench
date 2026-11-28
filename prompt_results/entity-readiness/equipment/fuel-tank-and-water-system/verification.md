# Verification — `fuel_tank` / `water_system` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Tank 2000 L/80/300000¢; water 1 farmstead/70/500000¢ distinct | `scenario.ts#STRUCTURES:109-123`; `storage-state.ts#StructureState` | source-verified | PASS |
| Diesel quote tiers + premium | `fuel-pricing.ts:4-24` (2%@500, 5%@1000, 120¢/L, 15¢/L), `machinery.ts#dieselQuoteCentsPerL:1152`, `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L:1118` | source-verified | PASS |
| Dated delivery + reserve | `machinery-logistics.ts#scheduleFuelDelivery:888,762,1019`, `nextMorning:833`; `machinery.ts#FUEL_TANK_RESERVE_L:1121,1232` | source-verified | PASS (**fixed**) |
| Tank burn from persisted tank | `machinery.ts#machineFuelBurnL:1280`; `machinery-system.ts:352,745` | source-verified | PASS |
| Water status + freeze | `water-operations.ts#waterSystemStatus:201`; `livestock-reserves.ts#waterFreezeFraction:100`; `grazing.ts:382,408,471` | source-verified | PASS (FW-02/03) |
| Storm / flood | `infrastructure-assets.ts:751,1070`; `registry/infrastructure.ts:802` | source-verified | PASS |
| Repair / storage tools exposed | `machinery-repair.ts:41,561`; `registry.ts:168` | source-verified | PASS (FW-04 alias) |
| Resale / auction | `machinery.ts:400,477,1560` | source-verified | PASS (FW-05 basis) |
| Invariants / ledger / scoring / observation | `tick.ts:80,103`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified | PASS |

## Evidence classes
- **source-verified** — current `src/` during this audit.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no utility profitability claim; no runtime second-year price/freeze/condition memory measurement; no reference/seed inference.

## Now-fixed items (verified against current source)
1. **`scheduleFuelDelivery` symbol present** — `machinery-logistics.ts:888` with callers at `:762,1019`; stale "symbol not exists" finding removed.
2. **`dieselQuoteCentsPerL` live** — `machinery.ts:1152` with callers.
3. **5 L reserve enforced** — `machinery.ts:1121,1232` with scheduler gating.
4. **Flood protection reachable** — `infrastructure-assets.ts:1070` via `registry/infrastructure.ts:802`.

## Stale claims removed from active findings
FW-01 (`scheduleFuelDelivery` absent) resolved and removed; "absent `dieselQuoteCentsPerL`" and "absent 5 L reserve" resolved.
