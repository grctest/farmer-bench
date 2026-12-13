# Stage 2 - Evidence authority

Does `ecosystemEvidenceValid` reject hand-built `practiceVerified`/`loggedActions`
flags and stale dated records?

**Stage verdict: partially functional** (EC-02: evidence is field-bound but not
year-bound).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Shaped evidence | requires a non-empty `fieldId`, at least one non-empty `loggedActions` entry, and `evidence.practice === record.practice` (`ecosystem-markets.ts#ecosystemEvidenceValid`) | source-verified | pass |
| Field bound | with `state`, the field must exist and `record.acres <= field.acres` | source-verified | pass |
| Log bound | every `loggedActions` entry must match an operations-log row with `filedByAgent`, the same `action`, and `targetId === fieldId` (`ecosystemEvidenceValid`; rows come from `file_log_entry`/auto-log) | source-verified | pass |
| `practiceVerified` flag | the live verify tool calls `verifyEcosystemCreditsFromState` (`advanced-systems.ts:2095`), which passes `practiceVerified: true` only after its own field/log/conflict checks; the low-level `verifyEcosystemCredits` boolean is not caller-reachable through the tool schema (`recordId`, `fieldId`, `loggedActions`, `practice`) | source-verified | pass |
| Dated freshness | operations-log rows carry `yearIndex`/`day`, but neither `ecosystemEvidenceValid` nor `evaluatePracticeEvidence` compares them with the record year or verification year; a row filed in an earlier year satisfies a later program-year verification | source-verified | **fail - EC-02** |
| Soil-test evidence | water-quality records require a current-year filed soil test (`ecosystemSoilTestEvidence` -> `filedSoilTestForYear`) | source-verified | pass |
| Remote-sensing evidence | biodiversity verification raises a measurement advisory when no current-year unexpired imagery exists (`ecosystemImageryEvidence`) | source-verified | pass |
| Observable | rejection reasons (`invalid_evidence`, `missing_soil_test`, `measurement_advisory`) | source-verified | pass |

## Trace

- Public tool: `verify_ecosystem_credits recordId [fieldId] [loggedActions] [practice]`.
- Handler: verify branch (`src/farmbench/tools/registry/advanced-systems.ts:2070-2110`).
- Engine: `ecosystemEvidenceValid` (`ecosystem-markets.ts:201`),
  `ecosystemFieldPracticeEligible` (`:243`), `verifyEcosystemCreditsFromState`
  (`:501`), `verifyEcosystemCreditsForYear` (`:422`), `evaluatePracticeEvidence`
  (`verification.ts:604`).
- Persisted state: `extendedSystems.operationsLog`, `ecosystemMarkets.records`,
  field `soilTests`, `extendedSystems.imagery`.

## EC-02 (Medium) summary

Evidence rows are authenticated by field and action but not by date, so a log entry
from an earlier year can substantiate a later annual verification of a multi-year
record. See `findings-and-fixes.md#EC-02`.
