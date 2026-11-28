# Ecosystem-credit stacking farmer — agent-readiness v6 audit (re-run)

## Verdict

**Partially functional.** Each program loads with a distinct practice at enrollment, verification is state-backed, payment is one-per-program-year, and permanence clawback/NAV are wired. However, the evidence authority collapses all non-spray practices to a single `plant` action, evidence has no recency check, and one verification helper still accepts shape-only evidence (F101-01/02/03). **Technical support:** partial (1 High, 1 Medium, 1 Low). **Economic viability:** **Not verifiable** — no authorized fixed-seed run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b22a8a34`.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)`.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads (all findings). **committed-artifact** = `lat.md`/catalogs, dated. **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Practice mapping | Enrollment distinctness live; verification action mapping collapsed | source-verified | F101-01 |
| 2. Evidence authority | State-bound live path; no evidence date; shape-only helper | source-verified | F101-02, F101-03 |
| 3. Single payment | One per program-year, no caller price | source-verified | none |
| 4. Permanence | Clawback + NAV once | source-verified | none |
| 5. Reachability | Enroll/verify tools live with deadlines | source-verified | none |

## Now-fixed / resolved since prior audit

- Program-authority fixes recorded in `lat.md/entity-readiness-implementation.md#Finance, certification and program authority fixes` and confirmed in source: certification enrolment refuses unreachable transitions, `certificationEvidenceCorroborated` rejects dated records without work, FSA day-137 check persists, CRP Night rental derives from `calibrated-finance.ts#crpAnnualPaymentCents`, and credit defaults persist rating/standing through `credit.ts#recordLoanDefaultConsequences` (source-verified + committed-artifact).

Full traces: `stage-1-practice-mapping.md` … `stage-5-reachability.md`, `findings-and-fixes.md`, `verification.md`.
