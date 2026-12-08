# Stage 2 — Mate selection

Goal: `manage_livestock action=genetics|mating_plan` and `get_genetics`; verify
ledger-derived versus caller-supplied candidates, selection-index weights, pedigree
coefficient, ceiling rejection, species/age/condition gates and whether recommendations
mutate breeding state.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_livestock` `genetics`/`mating_plan` actions in `manageLivestockDepth` |
| Reachable | Pass | livestock domain; no cash cost for a plan |
| Executed | Pass (source) | `selectMatings` ranks pairs (`src/farmbench/engine/livestock-genetics.ts:298-356`) |
| Effective | Pass (source) for the live path; BG-01 latent in the exported helper | `matingRecommendations` always supplies `inbreedingForPair` and ledger candidates carry no individual coefficient (`registry-livestock-depth.ts:995-1002`); the calving/ET path is affected by BG-01 |
| Observable | Pass | recommendations include `selectionIndex`, `expectedProgeny`, `inbreedingPct`, `accepted`, `reasons` |
| Settled/durable | Pass (source) | read-only; does not mutate breeding state |
| Repeatable | Pass | deterministic sort by accepted, index, ids |

## Trace

- **Tool/schema:** `action: genetics|mating_plan`, optional species/herd scope.
- **Handler:** `manageLivestockDepth`.
- **Engine mutation:** none; recommendations are advisory (`lat.md/livestock-systems.md#Genetics and breeding`).
- **Candidate source:** `ledgerBreedingCandidates` returns ledger sires/dams and keeps
  caller candidates in `hypotheticalSires`/`hypotheticalDams` only
  (`livestock-genetics.ts:554-610`), so a caller cannot shift the recommendation.
- **Selection index:** `selectionIndex` normalises weights to sum to one
  (`livestock-genetics.ts:238-253`).
- **Gates:** dam age < 365 days or condition < 2.5 rejected; calving-ease floor;
  inbreeding ceiling `DEFAULT_MAX_INBREEDING_PCT` = 6.25 (`livestock-genetics.ts:327-335`).
- **Source symbols:** `selectMatings`, `selectionIndex`, `inbreedingCoefficient`,
  `pedigreeInbreedingPct`, `ledgerBreedingCandidates`.
- **Evidence class:** source-verified.

## Defect

`sire.inbreedingPct ?? dam.inbreedingPct ?? inbreedingForPair?.(...) ??
inbreedingCoefficient(...)` uses an **individual's** coefficient as the **pair's**
offspring estimate, and `??` treats a recorded `0` as present, so a 0% sire forces the
pair estimate to 0 even when the dam or the pedigree says otherwise (BG-01).

Enhancement-pass re-verification: the live `mating_plan` path is protected because the
handler passes `inbreedingForPair: pedigreeInbreedingPct(...)` and the candidates built
from the ledger carry no `inbreedingPct` (`registry-livestock-depth.ts:995-1002`,
`livestock-genetics.ts:591-601`). The defect remains live in the calving/embryo-transfer
path via `resolveCalvingGenetics` (`livestock-genetics.ts:538-550`,
`advanced-reproduction.ts:352`), so BG-01 stays open at Medium with corrected scope.

Verdict: **partially functional**. Runtime: not re-probed.
