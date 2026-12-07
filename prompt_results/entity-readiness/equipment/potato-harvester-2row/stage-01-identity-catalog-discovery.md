# Stage 01 - Identity, catalog and discovery

**Stage question:** Does `potato_harvester_2row` resolve once as a specialist T2 `harvest` implement with 6,800,000 c / 3,570,000 c / 153,000 c, a 35-day lead, 150 hp, 1.8 m and 2 ac/h, scoped to [potato]; is it provider-visible; and is the price triplet consumed as price/residual/lease?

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
| Single catalog row: 6,800,000 c purchase / 3,570,000 c used / 153,000 c lease, lead 35, 150 hp, 1.8 m, 2 ac/h, capability `harvest`, scope [potato] | src/farmbench/catalog/data/equipment.json (potato_harvester_2row, line 864) | source-verified | Confirmed |
| Catalog loader validates the machine row against the closed operation union | src/farmbench/catalog/equipment.ts#parseEquipmentCatalog | source-verified | Confirmed |
| `harvest` is a member of the closed operation union | src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS | source-verified | Confirmed |
| Machinery domain entries are registered and provider-visible (no placeholder) | src/farmbench/tools/registry/machinery.ts#machineryToolEntries; src/farmbench/tools/registry.ts#providerVisibleTools | source-verified | Confirmed |
| Lead time is read from the catalog row with a kind/tier fallback | src/farmbench/engine/machinery.ts#equipmentLeadTimeDays (652) | source-verified | Confirmed |
| Travel speed: catalog `working_speed_kph` is null, so 8 kph is the named fallback, not a published rating | src/farmbench/catalog/data/equipment.json; src/farmbench/engine/machinery.ts#travelSpeedKphFor (790), #FALLBACK_TRAVEL_SPEED_KMH (782) | source-verified | Gap (Low) |

## Trace

TOOL_REGISTRY -> machineryToolEntries -> get_machinery_status catalog view -> potato_harvester_2row row -> equipmentLeadTimeDays / travelSpeedKphFor -> work-order binding. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- All catalog literals match the prompt (6,800,000 c, 3,570,000 c, 153,000 c, 35-day lead, 150 hp, 1.8 m, 2 ac/h, [potato]) - source-verified.
- No duplicate id or alias to another implement row was found in the catalog.
- `working_speed_kph` is null for this tractor-fed implement; the 8 kph travel figure the prompt cites is `FALLBACK_TRAVEL_SPEED_KMH`, so it is a default rather than the machine's published rating (Low).
