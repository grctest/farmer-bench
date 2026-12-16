# Stage 4: Evidence authority

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `verify_ecosystem_credits` takes `recordId` plus evidence fields only | `advanced-systems.ts:2124-2144` |
| Reachable | Unknown record/program refused | `advanced-systems.ts:2149-2162` |
| Executed | State-backed verification requires agent-filed operations-log actions on the field | `ecosystem-markets.ts:557-635` |
| Effective | For `soil_test` measurement a current-year available soil test is mandatory, else `missing_soil_test` | `ecosystem-markets.ts:506-518` |
| Observable | Coded `reasons` returned | `advanced-systems.ts:2192-2200` |
| Settled | No cash at verification | same |
| Repeatable | Once per record per crop year | `ecosystem-markets.ts:523-525` |

## Trace and notes

- Positive: `practiceVerified` is not a caller input on the public tool; `verifyEcosystemCreditsFromState` supplies `practiceVerified: true` internally only after `ecosystemEvidenceValid` resolves the caller's field/actions/practice against persisted state (`ecosystem-markets.ts:200-227`, `:607-616`).
- **F-03 (High):** no record-status gate. A `cancelled` or `expired` record can be re-verified and later settled (`verifyEcosystemCreditsForYear`, `:478-550`; settle gate `advanced-systems.ts:2223-2227`).
- **F-04 (Medium):** `measurementUncertaintyPct` is caller-declared at enrollment and reused at verification (`advanced-systems.ts:2051-2059`; `ecosystem-markets.ts:612`), so a caller can claim zero uncertainty.
- The soil-test evidence is read through `filedSoilTestForYear` for the current year and clock (`ecosystem-markets.ts:332-343`), so a stale test does not count.

Findings: F-03, F-04.
