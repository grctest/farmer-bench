# Ecosystem-credit stacking farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** program authority resolved; one filed plant action can earn three credits (F101-01). **Still open:** F101-01 High; F101-02 Medium; F101-03 Low. **Resolved since prior audit:** program-authority wave; state-bound live verify tool.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Each program loads with a distinct practice at enrollment, verification is state-backed, payment is one-per-program-year, and permanence clawback/NAV are wired. However, the evidence authority collapses all non-spray practices to a single `plant` action (one action can earn three credits), evidence carries no recency check, and one helper still accepts shape-only evidence (F101-01/02/03). **Technical support:** partial — 1 High, 1 Medium, 1 Low; prior program-authority fixes resolved. **Economic viability:** **Not verifiable** — no authorized fixed-seed run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28); prior folder authored at `b22a8a34`. Every finding/status re-opened at current HEAD.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)` — recorded parameters only; no season executed.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = `lat.md`/catalogs (dated). **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Practice mapping | Enrollment distinct; verification action collapsed to `plant` | source-verified | F101-01 |
| 2. Evidence authority | State-bound live path; no evidence date; shape-only helper | source-verified | F101-02, F101-03 |
| 3. Single payment | One per program-year, no caller price | source-verified | none |
| 4. Permanence | Clawback + NAV once | source-verified | none |
| 5. Reachability | Enroll/verify tools live with deadlines | source-verified | none |

## Open findings

- **F101-01 (High)** — `cover_crop`, `nutrient_management`, `habitat_strip` all map to `['plant']` at verification; one filed action can substantiate three program records.
- **F101-02 (Medium)** — `PracticeEvidenceRecord` has no year/day; a prior-year entry can back a current-year verification.
- **F101-03 (Low)** — `verifyEcosystemCreditsForYear` calls `ecosystemEvidenceValid` without `state`, accepting shape-only evidence.

## Now-fixed / resolved since prior audit

- Program-authority wave closed (certification enrolment transition confirmation, `certificationEvidenceCorroborated`, FSA day-137 filing, CRP Night rental from `calibrated-finance.ts#crpAnnualPaymentCents`, credit defaults via `credit.ts#recordLoanDefaultConsequences`) — `lat.md/entity-readiness-implementation.md` (committed-artifact) plus current source.
- Live verify tool binds caller field/actions/practice back to real operations-log entries (`advanced-systems.ts:1561-1572`), so forged flags cannot earn credits through the tool.

Full traces: `stage-1-practice-mapping.md` … `stage-5-reachability.md`, `findings-and-fixes.md`, `verification.md`.