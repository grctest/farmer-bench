# Stage 01 - Identity, catalog and discovery

**Stage question:** Does `potato_planter_4row` resolve once as a planter T2 `plant` implement with 2,600,000 c / 1,365,000 c / 58,500 c, a 28-day lead, 150 hp, 3 m and 3 ac/h, scoped to [potato]; is it provider-visible; and is the price triplet consumed as price/residual/lease?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Single catalog row: 2,600,000 c purchase / 1,365,000 c used / 58,500 c lease, lead 28, 150 hp, 3 m, 3 ac/h, capability `plant`, scope [potato] | src/farmbench/catalog/data/equipment.json (potato_planter_4row, line 837) | source-verified | Confirmed |
| Catalog loader validates the machine row against the closed operation union | src/farmbench/catalog/equipment.ts#parseEquipmentCatalog | source-verified | Confirmed |
| `plant` is a member of the closed operation union | src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS | source-verified | Confirmed |
| Machinery domain entries are registered and provider-visible (no placeholder) | src/farmbench/tools/registry/machinery.ts#machineryToolEntries; src/farmbench/tools/registry.ts#providerVisibleTools | source-verified | Confirmed |
| Lead time is read from the catalog row with a kind/tier fallback | src/farmbench/engine/machinery.ts#equipmentLeadTimeDays (652) | source-verified | Confirmed |
| Travel speed: catalog `working_speed_kph` is null, so 8 kph is the named fallback, not a published rating | src/farmbench/catalog/data/equipment.json; src/farmbench/engine/machinery.ts#travelSpeedKphFor (790), #FALLBACK_TRAVEL_SPEED_KMH (782) | source-verified | Gap (Low) |

## Trace

TOOL_REGISTRY -> machineryToolEntries -> get_machinery_status catalog view -> potato_planter_4row row -> equipmentLeadTimeDays / travelSpeedKphFor -> work-order binding. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- All catalog literals match the prompt (2,600,000 c, 1,365,000 c, 58,500 c, 28-day lead, 150 hp, 3 m, 3 ac/h, [potato]) - source-verified.
- No duplicate id or alias to another implement row was found in the catalog.
- `working_speed_kph` is null for this tractor-fed implement; the 8 kph travel figure the prompt cites is `FALLBACK_TRAVEL_SPEED_KMH`, so it is a default rather than the machine's published rating (Low).
