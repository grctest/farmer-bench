# Stage 3 — Chore execution

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `perform_species_chore` with `herdId` and `choreId`/`chore` handle each chore with phase locks, species compatibility, cash checks, repeat-interval behaviour and direct labour/cash postings?

## Trace

| Element | Value |
|---|---|
| Public tool | `perform_species_chore` (`speciesHusbandryToolEntries`; `choreId`/`chore` alias) |
| Engine | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (line 279) |
| Species gate | `detailKindFor(herd.speciesId)`; `mortality_pickup` is species-agnostic, all others must match the profile's species group |
| Cash gate | `state.finance.cashCents < profile.costCents` → `INSUFFICIENT_FUNDS` |
| Repeat guard | same chore, same year/day/phase → `PRECONDITION_FAILED`; `mortality_pickup` also refuses a second call the same day |
| Interval | **not enforced** - the published `intervalDays` is advisory, so e.g. `hoof_check` (60 days) can be run every phase/day as long as cash allows, each time granting `healthDelta`
| Posting | `labor` debit / `cash` credit for `profile.costCents` after the branch, plus health delta and chore stamp
| Chore branches | brooder sets `brooderTempC`; litter +20 condition and bedding care; eggs books only accrued units into a graded lot; hoof/parasite/walk stamp and care; repair_yard sets siting; water_yard tops water; **mortality_pickup returns `undefined`**
| Persisted state | `speciesDetail`, `brooderTempC`, `productUnits`, care ledger, yard siting
| Ledger/NAV | cost posts once per call
| Invariant | `assertCropAnimalCareState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial**; Observable pass; Settled **partial**; Repeatable pass.

## Gaps
- SP-1: `mortality_pickup` (line 531, `.with('mortality_pickup', () => undefined)`) charges cash with no disposal effect.
- SP-2: interval not enforced; repeated calls stack health benefits (bounded by health 100).
