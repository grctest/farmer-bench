# Stage 2 - Agritourism

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tool: `offer_agritourism`
(`src/farmbench/tools/registry/diversification.ts:140-220`).
Engine: `#hostAgritourism` (`src/farmbench/engine/diversified-enterprises.ts:502-636`),
`AGRITOURISM_OFFERINGS` (35-76), `nonCropCoverageForAgritourism`
(`src/farmbench/engine/programs.ts`).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry, domain `markets`, phase `M/A/E` | `diversification.ts:140-220` | source-verified |
| Reachable | Pass | known offering required (`UNKNOWN_PROGRAM`); integer heads 1..offering cap (`CAPACITY_EXCEEDED`); in-season days (`OUT_OF_SEASON`) | `diversified-enterprises.ts:508-522` | source-verified |
| Reachable | Pass | active non-crop liability cover required above the published threshold (`INSURANCE_REQUIRED` names `enroll_non_crop_policy`); a crop policy does not satisfy it | `diversified-enterprises.ts:523-530`; `programs.ts#nonCropCoverageForAgritourism` | source-verified |
| Reachable | Pass | daily farm-wide cap 80 heads and 8 owner hours across all events that day, plus per-record cap 40 | `diversified-enterprises.ts:264-266,531-567` | source-verified |
| Executed | Pass | revenue posted cash/other-income; labour posted custom-work debit/cash credit; cash must cover labour | `diversified-enterprises.ts:573-604` | source-verified |
| Effective | Pass | gross = price/head x heads x standing factor (0.8..1.2 from neighbour standing); event recorded with revenue and labour | `diversified-enterprises.ts:568-572,611-619` | source-verified |
| Effective | Pass | neighbour standing moves by the offering delta through `adjustNeighbourStanding` | `diversified-enterprises.ts:605-610` | source-verified |
| Effective | Partial | owner hours are capped only inside agritourism (8/day); they are never added to `extendedSystems.wellbeing.workedHoursToday`, so agritourism plus field work can exceed the shared 12-hour band (DI-02) | `diversified-enterprises.ts:539-551`; compare `tools/registry/perennial-blocks.ts:70-90` | source-verified |
| Duplicate guard | Pass | event ids are sequential over a never-pruned bounded list, so an id cannot repeat while the cap holds | `diversified-enterprises.ts:258,565-566,611-612` | source-verified |
| Recoverable | Pass | all refusals return before mutation and name caps; insurance refusal names the tool | `diversified-enterprises.ts:508-578` | source-verified |
| Observable | Pass | event record and revenue/labour returned; offerings published by status | `diversified-enterprises.ts:620-635` | source-verified |

## Notes

- Revenue is real and balanced, and the policy gate is genuine rather than a label.
- The one gap is owner-hour accounting, shared with stage 5 (DI-02).
- Nothing was executed.
