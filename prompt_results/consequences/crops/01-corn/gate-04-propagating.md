# Gate 4 - Propagating

Failure must reach neighbouring fields, rotation crops, shared equipment/crew, bins,
buyers and liabilities through real callers.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Spray, fertilize, harvest, storage, sale |
| Registration/availability predicate | Shared field machines/crew/bins |
| Handler | `advanceWeedSeedbank`, `rotationPathogenPressure`, `crossFieldResistanceUplift`, `binMixingSpoilageShare`, `advancePestPressure` |
| Engine mutation | Weed seedbank persists on the field; rotation pathogen pressure reads field history; shared uncleaned sprayer carries resistance; mixed bin lots share spoilage; continuous corn penalty reads history |
| Scheduler/Night caller | `createAgronomySystem`; storage Night pass |
| Persisted state | `weedSeedbank`, `herbicideCarryover`, field history, bin lots, pest pressure |
| Observation/alert | Weed/resistance/carryover alerts; bin heating alerts |
| Recovery action | Mechanical/cultural weed control, rotation, bin cleaning/aeration |
| Buyer/disposal gate | Grade/mycotoxin gates downstream |
| Ledger/NAV settlement | Lot and soil state change value |
| Exact source symbol | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (:1299-1311); `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` (:1239) |
| Evidence class | source-verified |

## Assessment

**Partial.** Weed seedbank, rotation pathogen pressure, shared-sprayer resistance and bin mixing all propagate through live callers. The cross-year propagation from an **unharvested** stand is missing: no planting-history row is written, so the next season sees no marker (C-01) and the continuous-corn streak undercounts (C-04).
