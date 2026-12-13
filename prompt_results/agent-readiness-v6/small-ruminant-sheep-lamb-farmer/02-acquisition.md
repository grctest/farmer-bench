# Stage 2 - Acquisition

Sheep and guardian dogs can be bought, fed and pastured through registered tools with cash, capacity and species gates.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Buy livestock | `buy_livestock` | `livestock` registry entry (`src/farmbench/tools/livestock/livestock.ts:106`) | Purchase handler | Adds a herd with unique id, species, head, reserves; charges cash | - | Herd invariants (`assertLivestock`) | Purchase result | Cash / livestock asset | `src/farmbench/tools/livestock/livestock.ts:106` | source-verified |
| Feed / minerals | `order_input` | `inputToolEntries` | Input order handler | Schedules delivery, posts cash | input delivery tick | `scheduled` items | ETA and shortage alerts | Prepaid expense | `src/farmbench/tools/registry/inputs.ts:158` | source-verified |
| Pasture assign / cut | `manage_pasture` (`assign`, `status`, `cut`) | `fieldWorkToolEntries` | Pasture handler | Assigns a field, caps forage at the published ceiling, releases at acres=0 | Night regrowth | Paddock/field state | Pasture status | Forage inventory | `src/farmbench/tools/registry/field-work.ts:1506` | source-verified |
| Lease pasture | `lease_pasture` | `leaseToolEntries` | Lease handler | Creates a bounded lease, posts rent | rent installments | Duplicate lease id and second active lease rejected | Lease status | Cash / obligation | `src/farmbench/tools/registry/leases.ts:1331` | source-verified |
| Housing capacity | herd housing tools | `housing` registry | Housing handler | `checkHousingCapacity` returns `HOUSING_FULL` | - | Capacity headroom | Enabling tool | - | `src/farmbench/engine/housing.ts#checkHousingCapacity` | source-verified |

## Walk decision

- Species catalogs, age/weight defaults, starter reserves, pasture/fence gates,
  cash and unique herd ids are enforced by the purchase and pasture handlers
  (source-verified wiring). No caller-forged price path was found in the
  acquisition tools named here.
- Fully functional: **yes**.
