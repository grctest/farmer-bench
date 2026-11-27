# Stage 2 — Mate selection (breeding and genetics farmer)

**Stage verdict: Fully functional (technical).** The recommendation set is ledger-derived; caller-supplied candidates are explicitly hypothetical and cannot shift it. Selection index, EPD units, inbreeding coefficient and ceiling rejection are live. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=genetics\|mating_plan` | action aliases via `MANAGE_LIVESTOCK_ACTIONS` | `livestockToolEntries`; depth layer `manageLivestockDepth` `src/farmbench/tools/livestock/registry-livestock-depth.ts` | `selectMatings` `src/farmbench/engine/livestock-genetics.ts:297`; `selectionIndex` :237, `inbreedingCoefficient` :258, `pedigreeInbreedingPct` :466 | none at call; recommendations stored if caller persists a plan | ceiling rejection code | source-verified |
| `get_genetics` | read | advanced-systems | same ledger authority | — | EPDs, inbreeding, replacement pressure | source-verified |

## Complete trace

`ledgerBreedingCandidates` (`livestock-genetics.ts:553`) builds `sires`/`dams` only from records whose `role` is sire/dam/replacement and whose `bornYearIndex` yields a valid age; caller overrides are returned separately as `hypotheticalSires`/`hypotheticalDams` with `source:'ledger'`. This closes BG-15: a fabricated high-EPD candidate cannot enter `selectMatings` through the recommendation path. `selectionIndex` applies published weights to EPD values with unit handling (`epdValue`/`numericEpd`), and `inbreedingCoefficient`/`pedigreeInbreedingPct` enforce the ceiling before a mating is recommended. `manageLivestockDepth` is the current owner of the action; the dated aggregate path still exists as a router but does not own the genetics handler.

## Findings raised in this stage

- None. BG-15 closed.
