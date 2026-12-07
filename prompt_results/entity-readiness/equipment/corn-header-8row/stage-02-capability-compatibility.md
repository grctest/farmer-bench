# Stage 02 - Capability and compatibility

**Stage question:** Does `checkMachineConfigure` accept a combine plus this header, does `headerCoversCrop` return true only for [corn, corn_early, sorghum, sunflower], and does `HEADER_SWITCH_HOURS` charge about one hour on exchange?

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
| Header mount: combine is a hard runtime rule | src/farmbench/engine/machinery.ts#checkMachineConfigure (832), headerMount branch | source-verified | Confirmed |
| Crop scope checked at activation | src/farmbench/engine/scheduler/machine-capability.ts#headerCompatibilityForCrop (907); machinery.ts#headerCoversCrop (967) | source-verified | Confirmed |
| One-hour header switch | src/farmbench/engine/machinery.ts#HEADER_SWITCH_HOURS (763); checkMachineConfigure switchHours | source-verified | Confirmed |
| 8 kph travel and width reach capacity | src/farmbench/catalog/data/equipment.json; machinery.ts#travelSpeedKphFor (790) | source-verified | Confirmed |
| A wrong header is not silently corrected | src/farmbench/tools/registry-work-order-harvest.ts#headerMismatchAtOrder (485); machine-capability.ts | source-verified | Confirmed |

## Trace

configure_machine -> checkMachineConfigure(header mount) -> harvest order -> headerCompatibilityForCrop -> headerCoversCrop -> switch hours -> binding. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The scope is exact: [corn, corn_early, sorghum, sunflower]. `corn_early` is an alias for crop logic only and does not widen cover to small grains.
- A header on a non-combine power unit is refused with IMPLEMENT_INCOMPATIBLE.
