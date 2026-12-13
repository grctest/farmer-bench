# Stage 2 - Mate selection

Persona ranks parents by selection index under an inbreeding ceiling. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `manage_livestock action=genetics|mating_plan` | `src/farmbench/tools/livestock/registry-livestock-depth.ts:243-266` -> `matingRecommendations` (`999-1025`) | M/A/E, livestock prerequisite |
| `get_genetics` | `advanced-systems.ts:2683-2694` -> `getGeneticsStatus` (`915-997`) | read-only advisory |
| Selection | `src/farmbench/engine/livestock-genetics.ts#selectMatings` (`298-356`), `#selectionIndex` (`238-253`) | pure |
| Pedigree | `#pedigreeInbreedingPct` (`467-478`), `#pedigreeAncestors` (`435-465`), `#inbreedingCoefficient` (`259-272`) | pure, depth cap 4 |
| Candidates | `#ledgerBreedingCandidates` (`554-610`) | ledger truth; caller candidates hypothetical only |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | the `genetics`/`mating_plan` actions are values of the open `action` string | pass | `manage_livestock` uses the generated schema (`livestock.ts:88-101`) | source-verified |
| Reachable | requires at least one sire and one dam record in the herd's genetics ledger, else `VALIDATION_ERROR` with a reason | pass but friction: before the first catalog-sire breeding / purchase there are no candidates | `registry-livestock-depth.ts:254-260`, `1014-1016` | source-verified |
| Authority | candidate EPDs come from ledger records; caller candidates are returned separately and never passed to `selectMatings` | pass | `1008-1016`, `ledgerBreedingCandidates:568-609` | source-verified |
| Index | weighted EPD average, weights normalized by absolute sum | pass | `selectionIndex` (`238-253`) | source-verified |
| Inbreeding | ceiling rejection at `>= maxInbreedingPct` (default 6.25) | pass in the normal path, but precedence bug: a parent's own coefficient (or a caller one on a hypothetical candidate) short-circuits the pair estimate | `selectMatings` (`322-332`), F-BG-01 | source-verified |
| Gates | dam age >= 365 d and condition >= 2.5; species must match; sire gets no age/condition gate | partial | `319,333-335` | source-verified |
| Mutates breeding state | no - recommendations are pure output | pass | `selectMatings` returns `MatingRecommendation[]` | source-verified |
| Observable | accepted flag plus reasons per pair; sorted accepted-first by index | pass | `336-355` | source-verified |

## Trace

1. **Handler.** `matingRecommendations` reads the herd's ledger through `geneticsStatusForHerd`, parses optional `sires`/`dams` arrays (`parseBreedingCandidates`, `1033-1073`) - mapping caller ids to catalog reference EPDs and discarding caller EPDs - then calls `ledgerBreedingCandidates` with those overrides.
2. **Ledger candidates.** Records with role `sire`, `dam` or `replacement` become candidates (replacement maps to dam); age is clock minus `bornYearIndex/bornDay` (default 730), condition is hardcoded 3, EPDs are the record's.
3. **Selection.** For every sire x dam of the same species, the expected progeny is the mid-parent EPD average (`expectedProgeny`, `275-295`), the index is the weighted EPD average, and the pair inbreeding is taken by `sire.inbreedingPct ?? dam.inbreedingPct ?? inbreedingForPair(...) ?? inbreedingCoefficient(...)`.
4. **Rejection.** Reasons: calving ease below the goal minimum, inbreeding at/above the ceiling, dam under 365 days or below condition 2.5. Recommendations are sorted accepted-first, then index desc, then ids, and sliced at `maxPairs` (default 5).
5. **Pedigree.** `pedigreeAncestors` walks sire/dam links up to four generations through the bounded ledger and de-duplicates; `pedigreeInbreedingPct` counts shared ancestors at `100/16` base.
6. **Persistence / ledger.** None - no cash, no state write, no scheduled item. The geneticist's decision is only as good as the next `breed` call, which does not read the recommendation.

## Notes

- The recommendation never feeds the breed action: `breedLivestock` reads `sireId` from the caller (`registry-livestock-husbandry.ts:383`), so the agent must copy the advisory manually.
- Dam condition is a constant 3 for ledger candidates, so the condition gate can never reject a ledger dam; only the age gate bites.
