# Stage 4: Evidence authority

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `verify_ecosystem_credits` (recordId, fieldId, loggedActions, practice) | `advanced-systems.ts:2124-2144` |
| Reachable | Unknown record/program refused | `advanced-systems.ts:2149-2162` |
| Executed | Requires agent-filed operations-log actions bound to the field | `ecosystem-markets.ts:200-227`, `:557-635` |
| Effective | Remote-sensing imagery is **not** required: a missing order only raises uncertainty by 5 points and sets `measurementAdvisory` | `ecosystem-markets.ts:519-533` |
| Observable | Reasons include `measurement_advisory` | `ecosystem-markets.ts:624-629` |
| Settled | No cash at verification | same |
| Repeatable | Once per record per crop year | `ecosystem-markets.ts:523-525` |

## Trace and notes

- **F-03 (High):** the catalog declares `measurement: remote_sensing`, but `ecosystemImageryEvidence` (`:346-357`) is advisory only; verification succeeds on operations-log evidence alone. A caller can verify a biodiversity claim with no imagery at all.
- **F-04 (High):** no record-status gate; a cancelled/expired record can be re-verified and settled (`:478-550`; `advanced-systems.ts:2223-2227`).
- **F-05 (Medium):** caller-declared uncertainty at enrollment (`advanced-systems.ts:2051-2059`) is reused at verification (`ecosystem-markets.ts:612`).
- Positive: `practiceVerified` is not a caller input; the caller's `loggedActions` only select which persisted agent-filed rows are checked.

Findings: F-03, F-04, F-05.
