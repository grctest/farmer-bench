# Stage 5 - No calving branch

Goal: `breedable` must not create a calving path for feedlot stock; a second batch holds invariants and NAV.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | breeding actions are species-gated inside `manage_livestock` |
| Reachable | pass | feedlot herd exists |
| Executed | pass | `breedable`/`breedingSpeciesForHerd` return null for `feedlot` |
| Effective | pass | breeding is refused with `FEEDLOT_NOT_BREEDABLE` (resolved F103-01) | committed-artifact |
| Observable / recoverable | pass | refusal code named | committed-artifact |
| Settled / durable | pass | no gestation state written; invariants hold | committed-artifact |
| Repeatable / economical | **not verifiable** | no fixed-seed finishing margin; a second batch is plausible but unmeasured | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/livestock-breeding.ts#breedable`, `#breedingSpeciesForHerd`.
- Committed artifact: `docs/reference/scripted-year-baseline.json`.

## Findings

- **FL-05 (High, economic)** finishing margin unproven.
