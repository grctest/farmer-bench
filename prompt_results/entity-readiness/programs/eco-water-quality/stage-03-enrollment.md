# Stage 3 — Enrollment (`eco-water-quality`)

**Bottom line: PARTIAL (EW-02, EW-04).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `enroll_ecosystem_market_season` (`programs.ts:773-903`) accepts `programId`, `fieldId`, `cropId`, `practice`, `acres`, optional `recordId`; full-term variant at `advanced-systems.ts:1538-1663`. |
| Reachable | PASS | Needs a real field, catalog row, positive acres and cash for the 250¢/acre fee (`programs.ts:810-821,849-858`). |
| Executed | PARTIAL | Record appended to `state.ecosystemMarkets.records` and fee posted to `professional_fees`/`cash` (`:860-893`); no dedupe (EW-02). |
| Effective | PARTIAL | One record per call; season variant sets `contractYears = 1` (`ecosystem-markets.ts:287-294`) while `permanenceYears` stays 3 (EW-04). |
| Observable | PASS | `record`, `feeCents` and `contractYears` returned (`:894-901`). |
| Settled | PARTIAL | Fee posts once per call; duplicate calls double-charge (EW-02). |
| Repeatable | FAIL for dedupe | No `ALREADY_ENROLLED` path for ecosystem records. |

**Fix and regressions** for EW-02/EW-04 in `findings-and-fixes.md`. Runtime **not re-probed**.
