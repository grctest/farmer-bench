# Stage 5 — Reachability

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `programsToolEntries` (`tools/registry/programs.ts:248`) exposes `enroll_ecosystem_market_season`; `advancedSystemsToolEntries` exposes verify/settle (source-verified) |
| Reachable | Pass | `enroll_ecosystem_market_season` checks `ecosystemFieldPracticeEligible` and the catalog program before writing a record (`programs.ts:800-890`) (source-verified) |
| Executed | Pass | Enrollment, verification and settlement handlers all mutate `state.ecosystemMarkets.records` synchronously (source-verified) |
| Effective | Pass | One-year contract via `ecosystemEnrollmentRecordForSeason` (`ecosystem-markets.ts:288`) makes in-season verification feasible (source-verified) |
| Observable/recoverable | Pass | `get_ecosystem_markets` and clawback disclosure (source-verified) |
| Settled/durable | Pass | `lastUpdateYearIndex`/`lastUpdateDay` stamped on every record write; payment gated by `note` (source-verified) |
| Repeatable/economical | Pass | `verifyEcosystemCreditsForYear` keys on `lastVerificationYearIndex`, so a second season re-verifies and re-settles without carrying the first payment forward (source-verified) |

## Trace

`enroll_ecosystem_market_season` (`tools/registry/programs.ts:776`) uses `ecosystemShortTermProgram(catalogProgram)` and `ecosystemEnrollmentRecordForSeason` so a 1-year contract fits inside 365 days, while `verify_ecosystem_credits` (`advanced-systems.ts:1557`) and `settle_ecosystem_credits` (`:1596`) complete the loop. Enabling tools and deadlines are published through `get_upcoming_obligations` / observation. No duplicate or shadow registration exists: one `enroll_ecosystem_market_season` in `programs.ts`, one `enroll_ecosystem_market`/`verify_ecosystem_credits`/`settle_ecosystem_credits` in `advanced-systems.ts`. No runtime probe was run.
