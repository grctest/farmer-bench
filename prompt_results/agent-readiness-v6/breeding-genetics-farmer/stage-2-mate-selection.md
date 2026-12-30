# Stage 2 — Mate selection

`manage_livestock action=genetics|mating_plan` and `get_genetics`; ledger-derived
versus caller-supplied candidates, selection-index weights, pedigree coefficient,
ceiling rejection, species/age/condition gates, and whether recommendations
mutate breeding state.

## Verdict

**Partially functional** (source-verified; not runtime-probed).

- Selection math is real and ledger-based: `selectionIndex`, `expectedProgeny`,
  `pedigreeInbreedingPct` and `selectMatings` implement weighted EPD ranking,
  pair inbreeding and ceiling rejection.
- Caller-supplied EPDs are discarded; only catalog reference animals named by id
  supply hypothetical EPDs. Pair inbreeding always comes from
  `pedigreeInbreedingPct` over the ledger (caller `inbreedingPct` cannot win
  when a pair computation exists).
- Recommendations are read-only and do not change breeding state.
- Gaps: `get_genetics` cannot page or accept candidate arrays (F-BG-01); no
  purchase path creates a `sire` ledger role, so sire candidates are only ever
  the catalog fallback unless `breed` has already banked a catalog sire
  (F-BG-12); `action=genetics|mating_plan` is not advertised (F-BG-05).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — action accepted | Partial | `manageLivestock` falls through to `manageLivestockDepth`; `manageLivestockDepth` handles `genetics`/`mating_plan` (`registry-livestock-depth.ts:245`). The action is not listed in `MANAGE_LIVESTOCK_ACTIONS` or the tool description | source-verified |
| Exposed — schema admits args | Partial | `manage_livestock` generated schema does admit `sires`/`dams` (array of object), `maxPairs`, `epds`, `ancestors`; `get_genetics` admits only `sires:number`/`dams:number` and no `cursor` | source-verified |
| Reachable — prerequisites | Pass | herd must exist (`manageLivestock` returns `UNKNOWN_ID` otherwise); a breedable species is needed for meaningful recommendations | source-verified |
| Executed — ledger candidate authority | Pass | `ledgerBreedingCandidates` marks caller candidates `hypothetical*`; `matingRecommendations` prefers ledger candidates and uses hypotheticals only when that side is empty | source-verified |
| Executed — EPD from caller rejected | Pass | `parseBreedingCandidates` ignores supplied `epds` and resolves only catalog reference animals by id | source-verified |
| Effective — selection-index weights | Pass | `DEFAULT_SELECTION_GOALS` per species; `selectionIndex` normalises weights to sum 1 and returns mid-parent weighted EPD | source-verified |
| Effective — pair pedigree / ceiling | Pass | `inbreedingForPair: pedigreeInbreedingPct(records, sireId, damId)`; `inbreeding >= maxInbreeding` rejects; ceiling default `DEFAULT_MAX_INBREEDING_PCT = 6.25` | source-verified |
| Effective — species/age/condition gates | Pass | `selectMatings` skips cross-species pairs; rejects dam `ageDays < 365` or `conditionScore < 2.5`; `calving_ease < goal.minimumCalvingEase` | source-verified |
| Effective — recommendations do not mutate | Pass | handler returns `{state, code:'OK', data}` unchanged | source-verified |
| Observable | Pass | result carries `goal`, ranked `recommendations[]` with `accepted`, `reasons`, `selectionIndex`, `inbreedingPct`, `expectedProgeny` | source-verified |
| Repeatable/consistent | Partial | ledger candidate table only filters roles `sire|dam|replacement`; `buy_livestock` always writes role `replacement` (no buy-a-sire path) | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool/action | `manage_livestock` `action=genetics` or `mating_plan`; `get_genetics` (same helper) |
| Exact schema | `manage_livestock` generated schema includes `sires`/`dams` arrays, `maxPairs`, `epds`, `ancestors`, `herd_id` (178 properties, closed at provider layer; domain migration schema at validation) |
| Registration/availability | `livestock.ts#livestockToolEntries` → `manage_livestock` (phase M/A/E, `available: livestock.length > 0`); `get_genetics` phase `*` |
| Handler | `registry-livestock-depth.ts#manageLivestockDepth` → `matingRecommendations` → `parseBreedingCandidates` / `ledgerBreedingCandidates` / `selectMatings` |
| Engine | `livestock-genetics.ts#selectionIndex`, `#expectedProgeny`, `#pedigreeInbreedingPct`, `#selectMatings`, `#inbreedingCoefficient` |
| Night/scheduler | none |
| Persisted state | read-only over `state.genetics.records` and `state.livestock`; no write |
| Invariants | `assertGenetics` ensures ledger validity; recommendations never enter state |
| Observation | returned in tool `data`; `get_genetics` summary exposes replacement pressure and goal |
| Ledger/NAV | none |
| Source symbols | `manageLivestockDepth`, `matingRecommendations`, `parseBreedingCandidates`, `ledgerBreedingCandidates`, `selectMatings`, `selectionIndex`, `inbreedingCoefficient`, `pedigreeInbreedingPct` |

## Notes and gaps

- Ledger-authority boundary (BG-15) holds: caller-declared candidates cannot
  shift recommendations away from ledger truth; caller `inbreedingPct` is only a
  fallback when no pair function exists, and `matingRecommendations` always
  supplies one.
- There is no way to register a purchased breeding male as a `sire`; the only
  `sire` writer is `breedLivestock`, which appends a catalog reference sire to
  the breeding herd's ledger when `sireId` matches a catalog sire. Until then
  mating recommendations fall back to the catalog reference candidates
  (F-BG-12).
- `get_genetics` cannot accept candidate lists at all because of its `number`
  schema (F-BG-01).
- No runtime probe was run; see [verification.md](verification.md).
