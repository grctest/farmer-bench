# Stage 1 - Batch identity

Do `TRANSPLANT_CROPS` and `raiseTransplants` create bounded batches with unique ids
and cell/batch caps, so a forged id cannot mint capacity?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `raise_transplants` registered once (`src/farmbench/tools/registry/crop-animal-expansion.ts:845`) | source-verified | pass |
| Catalog | `TRANSPLANT_CROPS` publishes pumpkin, dry bean, potato, sugar beet, cut flowers and sunflower flowers with `daysToReady`, `windowDays`, `costPerCellCents`, `establishmentBonusPct` (`transplants.ts:18`) | source-verified | pass |
| Crop gate | unknown crop returns `UNKNOWN_CROP` (`isTransplantCrop`) | source-verified | pass |
| Structure gate | nursery or greenhouse structure required, else `TRANSPLANT_REQUIRES_NURSERY` with `enablingTool` | source-verified | pass |
| Cell bounds | safe integer `1..MAX_TRANSPLANT_CELLS` (20,000), else `INVALID_QUANTITY` | source-verified | pass |
| Batch cap | active batches plus batches reserved by open planting orders `< MAX_TRANSPLANT_BATCHES` (12), else `RECORD_CAP_EXCEEDED` | source-verified | pass |
| Unique id | `TRANS-<year>-<sequence>` via `nextSequenceAfter` over all existing batches and the persisted sequence high-water, so a consumed id is not reused | source-verified | pass |
| Cash | `INSUFFICIENT_FUNDS` when cash < cells x cost; fee posts `seed`/`cash` | source-verified | pass |
| Forged id | the batch id is engine-generated; the tool schema has no id argument | source-verified | pass |
| Invariants | batch count/ids/cells bounded in state invariants | source-verified | pass |

## Trace

- Public tool: `raise_transplants fieldId cropId cells`.
- Handler: `raiseTransplants` (`transplants.ts:223`), invoked from
  `cropAnimalExpansionToolEntries` (`crop-animal-expansion.ts:845`).
- Engine mutation: `extendedSystems.transplants.batches`, `sequence`, ledger
  (`seed` debit / `cash` credit).
- Night: `advanceTransplantNight` updates health (`labor-system.ts` Night pass).
- Observation: `manage_greenhouse status` batches and `transplantAlerts`.
- Ledger/NAV: raising cost is an expense; no NAV asset is minted.
