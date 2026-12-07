# Stage 01 - Identity, catalog and acquisition

**Stage question:** Does `grain_header_20ft` resolve once as a combine-mounted 6.1 m harvest header with 2,800,000 c new / 1,470,000 c used / 63,000 c lease and a 7-day lead; are the starting condition 60 and 800,000 c resale persisted; and does acquisition debit cash once and add a unique header?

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
| Catalog row: 2,800,000 c / 1,470,000 c / 63,000 c, lead 7, mount combine, 6.1 m, speed 8 kph, scope [soybean, winter_wheat, oats, barley, canola, dry_bean] | src/farmbench/catalog/data/equipment.json (grain_header_20ft, line 776) | source-verified | Confirmed |
| Starting fleet condition 60 with 800,000 c resale | src/farmbench/catalog/data/equipment.json starting_fleet (grain_header_20ft) | source-verified | Confirmed |
| Distinct from the other header; no alias collapse | src/farmbench/catalog/equipment.ts#parseEquipmentCatalog; catalog ids | source-verified | Confirmed |
| Buy debits once and issues a persisted unique machine id | src/farmbench/tools/registry/machinery.ts buy_machine (820-1300), #nextMachineId (288) | source-verified | Confirmed |
| Lead is stamped and delivery gated | src/farmbench/engine/machinery.ts#machineDelivered (694) | source-verified | Confirmed |

## Trace

buy_machine -> catalog header row -> used/lead -> applyEffects -> buyMachine -> delivered header; starting fleet header seeded at condition 60 with the published resale basis. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The three price figures are labelled distinctly in the catalog schema (`purchase_price_cents`, `used_price_cents`, `lease_cents_per_month`), not three aliases.
- The two header ids are distinct catalog rows; a second purchase is refused as a duplicate for a non-starting unit.
