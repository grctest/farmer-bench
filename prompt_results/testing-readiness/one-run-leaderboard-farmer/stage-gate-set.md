# Stage: gate set evaluation

Whether the validity gates are evaluated as one consistent set.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Gate evaluation | evidence JSON | n/a | `evaluateValidityGates` | none (read-only) | none | none | `ValidityGateResult[]` | none | `src/farmbench/validity/gates.ts:439-553` | source-verified |
| Release decision | evidence JSON | n/a | `validityReleaseReport` | none | none | none | `publishable` | none | `gates.ts:559-568` | source-verified |
| Mandatory ids | n/a | n/a | `missingMandatoryGateIds` | none | none | none | V1-V9,V13 | none | `gates.ts:287-298,432-436` | source-verified |
| Evidence completeness | evidence JSON | n/a | `validityEvidenceComplete` | none | none | none | bool | none | `src/farmbench/validity/evidence.ts:374-383` | source-verified |

## Trace

- `evaluateValidityGates` always evaluates V1-V9 and V13; V10, V11 and V12 are
  appended only when their evidence is present (`gates.ts:534-551`).
- A missing section becomes `missing()` = `pass:false` for the always-on gates
  (`gates.ts:1000-1002`), so V1-V9/V13 fail closed.
- `validityReleaseReport.publishable = results.every(pass)` (`gates.ts:563-567`).
  It does **not** consult `missingMandatoryGateIds`, so an entirely absent V10
  is not a failure of this function.
- `validityEvidenceComplete` (used by the CLI path) does call
  `missingMandatoryGateIds` (`evidence.ts:382`), but that list excludes V10/V11/V12
  (`gates.ts:287-298`).

## Conclusion

Fully functional for the mandatory gates; the conditional gates are only
enforced when supplied (see F48-1).
