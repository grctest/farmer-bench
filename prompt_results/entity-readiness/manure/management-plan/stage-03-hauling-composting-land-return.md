# Stage 3 - Hauling, composting and land return

Hauling and composting must move mass from facility to field and debit inventory/cash once, under the published compost constants.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Haul moves mass from storage | Pass | source-verified | `src/farmbench/engine/manure-storage.ts#haulManure:746-...`; bounded by `MAX_MANURE_HAULS` per crop year (`lat.md/environmental-systems.md#Manure storage and valorization`) |
| Haul mints a settled zero-book lot | Pass | source-verified | `#haulManure`; the bulk-sale tool retires it without a second cash credit (`src/farmbench/tools/registry/manure.ts#sellBulkLot:930-...`) |
| Compost build | Pass | source-verified | `#buildCompostPile:861-...` |
| Three turns required | Pass | source-verified | `#COMPOST_TURNS_REQUIRED = 3` (`:102`); `#turnCompost:935-...` |
| 60-day cure | Pass | source-verified | `#COMPOST_CURE_DAYS = 60` (`:103`), read at `:645-650` |
| 55% finished share | Pass | source-verified | `#COMPOST_FINISHED_SHARE = 0.55` (`:104`), `finishedKg`/`lostKg` at `:920-921` |
| Finished compost applies through the shared gate | Pass | source-verified | `#applyFinishedCompost:984-...` delegates to `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` with the setback/winter gates |
| Mass and cash post once | Pass | source-verified | Windrow cure labour is once-keyed by `curedOnYearIndex` (`manure-storage.ts:656-667`); turn labour is charged per turn |

## Full trace

- **Public tool/action:** `manage_manure` actions haul/compost/turn/apply-finished; `sell_bulk_lot`.
- **Handler:** `src/farmbench/tools/registry/manure-storage.ts`; `src/farmbench/tools/registry/manure.ts`.
- **Mutation:** facility level, windrow feedstock/finished/lost mass, haul records (`manure-storage.ts:746-1010`).
- **Night caller:** cure transition in `advanceManureStorageNight` (`:625-676`).
- **Observation:** `manureAlerts` cured/turn-due rows (`:1245-1266`).
- **Ledger effect:** turn and cure labour; haul export value.
- **Source symbols:** `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`.
- **Evidence class:** source-verified.

## Analysis

The compost chain is complete and internally consistent: feedstock mass splits into finished and lost at 55%, three turns plus 60 days gate curing, and the cured product goes back through the same soil-amendment gates as any other amendment. Hauling is bounded and settled once.

## Stage findings

None.
