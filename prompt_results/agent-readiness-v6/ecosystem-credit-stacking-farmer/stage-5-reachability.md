# Stage 5 - Reachability

Goal: `programsToolEntries` exposes enrollment and verification with enabling tools and deadlines; a second season re-enrolls without carrying payment forward.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `enroll_ecosystem_market_season` in `programsToolEntries`; `enroll_ecosystem_market` in `advancedSystemsToolEntries` | source-verified |
| Reachable | pass | needs catalog program, field, practice and registry fee | committed-artifact |
| Executed | pass | season path persists a typed year/day record and checks duplicates | source-verified (`src/farmbench/tools/registry/programs.ts:1512-1575`) |
| Effective | **partial** | the annual path filters eligibility reasons to only field errors, performs no duplicate id/enrollment/stacking check and allocates ids from `records.length + 1`; a cancelled record can be reused and a duplicate field-year claim admitted (`src/farmbench/tools/registry/advanced-systems.ts:1995-2065`) | source-verified |
| Observable / recoverable | pass | enabling tools and deadlines published | committed-artifact |
| Settled / durable | pass | payment markers are per year, so a second season re-enrolls without carrying payment forward | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/tools/registry/programs.ts#programsToolEntries`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentDuplicate`.

## Findings

- **ECO-03 (Medium)** annual enrollment skips the duplicate/stacking guards the season path enforces. See `findings-and-fixes.md`.
