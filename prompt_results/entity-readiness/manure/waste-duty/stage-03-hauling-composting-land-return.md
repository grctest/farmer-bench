# Stage 3 - Hauling, composting and land return

Hauling and composting must move mass from facility to field and debit inventory/cash once under the published compost constants.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Haul moves mass | Pass | source-verified | `src/farmbench/engine/manure-storage.ts#haulManure:746-...` |
| Compost build/turn | Pass | source-verified | `#buildCompostPile:861-...`, `#turnCompost:935-...` |
| Three turns | Pass | source-verified | `#COMPOST_TURNS_REQUIRED = 3` (`:102`) |
| 60-day cure | Pass | source-verified | `#COMPOST_CURE_DAYS = 60` (`:103`), applied at `:645-650` |
| 55% finished share | Pass | source-verified | `#COMPOST_FINISHED_SHARE = 0.55` (`:104`), `:920-921` |
| Finished compost uses the shared amendment gate | Pass | source-verified | `#applyFinishedCompost:984-...` -> `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` |
| Cash posts once | Pass | source-verified | Cure labour once-keyed by `curedOnYearIndex` (`:656-667`) |

## Full trace

- **Public tool/action:** `manage_manure` haul/compost/turn/apply-finished.
- **Handler:** `src/farmbench/tools/registry/manure-storage.ts`.
- **Mutation:** facility and windrow mass (`manure-storage.ts:746-1010`).
- **Night caller:** cure transition in `advanceManureStorageNight` (`:625-676`).
- **Observation:** cured/turn-due alerts (`:1245-1266`).
- **Ledger effect:** turn/cure labour.
- **Source symbols:** `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`.
- **Evidence class:** source-verified.

## Analysis

Same chain as the MMP audit: the compost constants are live, mass splits once, and the cured product returns through the shared soil-amendment gates.

## Stage findings

None.
