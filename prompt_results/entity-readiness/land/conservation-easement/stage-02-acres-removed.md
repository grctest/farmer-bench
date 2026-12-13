# Stage 2 - Acres removed

`croppingAcresForLandEnterprise` must exclude enrolled acres from every planting and harvest path, not just one report.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Croppable acres are reduced | Pass | source-verified | `src/farmbench/engine/land-enterprises.ts#croppingAcresForLandEnterprise:39-44` |
| Planting path consumes it | Pass | source-verified | `src/farmbench/tools/registry-work-order-planting.ts:624-631` refuses a field with `enterpriseUse` and names `terminate_land_enterprise` |
| Agronomy skips/limits development | Pass | source-verified | `src/farmbench/engine/agronomy.ts:1212` scales by cropping share; `#cropFullyCommittedForField:1217-1223`; guards at `:1303`, `:2048`, `:2061` |
| Zone work is bounded | Pass | source-verified | `src/farmbench/engine/zone-fanout.ts:45-67`; `#croppingAcresZoneIds` (`land-enterprises.ts:46-59`) |
| Other enterprises respect the flag | Pass | source-verified | `src/farmbench/engine/animal-enterprises.ts:321`; `src/farmbench/engine/perennial-blocks.ts:428`; `src/farmbench/tools/registry/machinery/hire-contractor.ts:286-294` |
| Full-field enrollment sets the committed flag | Pass | source-verified | `land-enterprises.ts:247-263` sets `enrolledAcres` and `enterpriseUse` only when croppable acres reach 0 |
| Partial enrollment reduces cropped acres | Pass | source-verified | `agronomy.ts:1212` ratio and zone filtering (`land-enterprises.ts:46-59`) |
| Existing crop/stand is refused or retired | **No** | source-verified | `enrollLandEnterprise:184-203` checks the field id, acre bounds, record cap, prior enrollment and `enterpriseUse` only; a field with a standing crop can enroll, and harvest continues |
| Harvest path is excluded | Partial | source-verified | Skip is for crop *development* (`agronomy.ts:1303`, `2048`); an existing stand still advances and harvests |

## Full trace

- **Public tool:** `enroll_land_enterprise`, `terminate_land_enterprise`.
- **Handler:** `registry/land-enterprises.ts:29-93`.
- **Mutation:** `field.enrolledAcres`/`enterpriseUse` (`land-enterprises.ts:247-263`, `323-331`, `402-413`).
- **Night caller:** the agronomy tick reads the field flags; `advanceLandEnterpriseNight` (`events.ts:1237`) expires them.
- **Observation:** status view `enrolledAcresByField` (`land-enterprises.ts:710-722`).
- **Ledger effect:** none for acre removal.
- **Source symbols:** `croppingAcresForLandEnterprise`, `croppingAcresZoneIds`, `cropFullyCommittedForField`.
- **Evidence class:** source-verified.

## Analysis

The acre exclusion is broadly wired - planting, agronomy, zones, contractors, perennials and animal enterprises all consult it - which is stronger than a single report. Two limits remain: a partially enrolled field keeps its `enterpriseUse` unset and relies on proportional scaling, and nothing stops enrolling a field that already has a crop. The latter means the easement payment and a harvest can be collected from the same acres for the rest of the season.

## Stage findings

- **CE-04 (Medium):** enrollment does not refuse or retire a standing crop.
