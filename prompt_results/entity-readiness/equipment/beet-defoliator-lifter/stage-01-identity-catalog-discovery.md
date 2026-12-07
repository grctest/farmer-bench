# Stage 01 - Identity, catalog and discovery

**Stage question:** Does `beet_defoliator_lifter` resolve once as a specialist T3 `harvest` implement with 8,500,000 c / 4,462,500 c / 191,250 c, a 42-day lead, 200 hp, 3 m and 2.5 ac/h, scoped to [sugar_beet]; is it provider-visible; and is the price triplet consumed as price/residual/lease?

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
| Single catalog row: 8,500,000 c purchase / 4,462,500 c used / 191,250 c lease, lead 42, 200 hp, 3 m, 2.5 ac/h, capability `harvest`, scope [sugar_beet] | src/farmbench/catalog/data/equipment.json (beet_defoliator_lifter, line 891) | source-verified | Confirmed |
| Catalog loader validates the machine row against the closed operation union | src/farmbench/catalog/equipment.ts#parseEquipmentCatalog | source-verified | Confirmed |
| `harvest` is a member of the closed operation union | src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS | source-verified | Confirmed |
| Machinery domain entries are registered and provider-visible (no placeholder) | src/farmbench/tools/registry/machinery.ts#machineryToolEntries; src/farmbench/tools/registry.ts#providerVisibleTools | source-verified | Confirmed |
| Lead time is read from the catalog row with a kind/tier fallback | src/farmbench/engine/machinery.ts#equipmentLeadTimeDays (652) | source-verified | Confirmed |
| Travel speed: catalog `working_speed_kph` is null, so 8 kph is the named fallback, not a published rating | src/farmbench/catalog/data/equipment.json; src/farmbench/engine/machinery.ts#travelSpeedKphFor (790), #FALLBACK_TRAVEL_SPEED_KMH (782) | source-verified | Gap (Low) |

## Trace

TOOL_REGISTRY -> machineryToolEntries -> get_machinery_status catalog view -> beet_defoliator_lifter row -> equipmentLeadTimeDays / travelSpeedKphFor -> work-order binding. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- All catalog literals match the prompt (8,500,000 c, 4,462,500 c, 191,250 c, 42-day lead, 200 hp, 3 m, 2.5 ac/h, [sugar_beet]) - source-verified.
- No duplicate id or alias to another implement row was found in the catalog.
- `working_speed_kph` is null for this tractor-fed implement; the 8 kph travel figure the prompt cites is `FALLBACK_TRAVEL_SPEED_KMH`, so it is a default rather than the machine's published rating (Low).
