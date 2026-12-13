# Stage 1 - Orientation

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `get_elevator_matrix` |
| Schema | `logistics` entry, no declared `inputSchema` -> generated fallback closed schema (`src/farmbench/tools/registry.ts:800-840`); args `lotId/lot_id`, `cropId/crop`, `bushels/quantityBu`, `dest/destination`, `moisturePct` |
| Registration | `src/farmbench/tools/registry/logistics.ts:801` (`logisticsToolEntries`, order 54.25) |
| Availability | phase `*`, `readOnly: true`; no prerequisite (`registry.ts:955-982`) |
| Handler | `getElevatorMatrix.invoke` (`logistics.ts:815-935`) |
| Engine reads | `rankHaulDestinations` (`logistics.ts:443`), `destinationRealizedPriceCents` (`elevator.ts:1276`), `unifiedReceivingQueue` (`logistics.ts:556`), `buildSettlementTicket` (`elevator.ts:929`) |
| Mutation | none (read-only) |
| Observation | ranking, per-buyer capacity, queue wait/idle cost, ticket lines |

## Orientation reads

| Tool | Phase | Registration | Notes |
|---|---|---|---|
| `get_storage_status` | `*` | `src/farmbench/tools/registry/observability.ts:239` | bin/silo lots, moisture, wet-holding |
| `get_field_status` | `*` | `observability.ts:500` | field/zone summary, harvest moisture prediction, field history |
| `get_inventory` | `*` | `src/farmbench/tools/registry/observe.ts:417` | lot ids, quantities, units, moisture/grade, storage location |
| `get_profit_levers` | `*` | `src/farmbench/tools/registry/profit-levers.ts:21` | relevant levers with prerequisites |

The matrix accepts a real lot id or a crop/quantity pair
(`logistics.ts:817-840`), so the agent can price a prospective lot before it
exists, and can also inspect a stored lot's own moisture.

## What is visible before hauling

- Buyer alternatives and net revenue per buyer (`logistics.ts:905-930`).
- Queue wait hours, idle cost and farm/NPC/queued bushels
  (`logistics.ts:896-902`, `elevator.ts:563-618`).
- Per-buyer remaining receiving capacity (`logistics.ts:949-955`).
- Realized price and settlement dockage lines for the chosen buyer
  (`logistics.ts:870-893`).

## Stage verdict

**Fully functional (source-verified).** The orientation reads are registered,
phase-free, and expose lot state, buyer alternatives, queue state and freight
before a truck is booked. The one caveat - remaining capacity on the matrix does
not subtract NPC bookings - is recorded in stage 3 (E30-R1).
