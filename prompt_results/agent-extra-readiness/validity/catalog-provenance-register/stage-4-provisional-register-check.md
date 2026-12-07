# Stage 4 - Provisional register check

Trace asserting provisional coverage; are provisional constants fully enumerated?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceSourceIds)` |
| Registration/availability | Only live caller is `scripts/calibration-report.ts:1264-1269` (release command `calibration-report`, `release.ts:129-139`). |
| Handler | Throws when a low-confidence source id has no provisional row (`provisional.ts:965-975`). |
| Engine mutation | None. |
| Scheduler/Night caller | Release calibration step only; not the run load path. |
| Persisted state/invariants | `untaggedProvisional` reports gaps (`provisional.ts:955`). |
| Observation/alert | Calibration report prints `provisional` gap and exits 1 when blockers exist (`calibration-report.ts:1343-1349`, `:1443-1446`). |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage`, `#untaggedProvisional` |
| Evidence class | source-verified |

## Trace

Coverage is asserted against the set of **source-register rows with `confidence: 'low'`**,
not against catalog constants. So the invariant proved is "every low-confidence *register*
row has a provisional row", which is weaker than "every provisional constant is enumerated".
A catalog constant that is in neither register is invisible here. The check is live on the
release calibration command, so it is not dead, but its domain is the register, not reality.

## Result

Partially functional. Finding CPR-02 (Medium).
