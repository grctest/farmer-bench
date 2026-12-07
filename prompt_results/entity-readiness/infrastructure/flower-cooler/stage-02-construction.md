# Stage 2 - Construction: cash, lead and placement

**Verdict: Fully functional** for cash/duplicate/state creation. NAV accounting after
construction is wrong (Stage 11, F-C1).

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Cash debit, once | `postLedgerEntry` debits `structures` 400,000c and credits `cash` - `infrastructure-assets.ts:570-594` (source-verified) |
| Insufficient cash | Pre-checked in handler returning `INSUFFICIENT_CASH` - `structures.ts:339-342` (source-verified) |
| Duplicate build | Handler returns `DUPLICATE_STRUCTURE` (`structures.ts:332-338`); engine also throws `RangeError` (`infrastructure-assets.ts:562-569`) (source-verified) |
| Created state | `StructureState` condition 100, resale 500,000c, full resale basis, bunch capacity and setpoints - `infrastructure-assets.ts:601-619` (source-verified) |
| Asset record | `addInfrastructureAsset` with kind `flower_cooler`, condition 100, repair cost 60,000c - `infrastructure-assets.ts:595-600` (source-verified) |
| Lead time | No calendar lead; 24 owner hours charged to `wellbeing.workedHoursToday` - `structures.ts:347-362` (source-verified) |
| Placement | Farmstead structure; no field placement, so `infrastructureBlocksField` is not involved (source-verified by absence of field binding) |

## Trace

Handler `build_structure` -> `buildFlowerCoolerStructure` -> `postLedgerEntry` ->
`addInfrastructureAsset` -> appended `structures[]`. No failure path exists between
the ledger post and the state append, so no partial build can mint a free asset.
