# Owner-injury hired-cover farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** injury/payroll seams resolved; coverage obligation helper has no caller (F107-01). **Still open:** F107-01 High. **Resolved since prior audit:** wellbeing/injury Night pass, owner-death terminal, payroll Night order.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Seeded injury risk reduces owner hours through a live wellbeing night pass; hired workers execute queued work and payroll/solvency are wired; owner death terminates cleanly. The documented coverage bridge is broken: `requiredHiredCoverageShare` is a dead helper with no live caller, so missing owner hours never become a visible hiring obligation with an enabling tool (F107-01). **Technical support:** partial (1 open High). **Economic viability:** **Not verifiable** — no authorized fixed-seed 365-day runway probe.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b170effbbb0f7473ba89e2949e8633039fece41e`.
- Seed `7`; ruleset `standard`; opening `default crop farm with owner operator and hired hands available`; horizon `365 days (yearIndex 0)`.
- Household life and post-death succession out of scope; owner death is in scope only as a terminal run condition.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = dated `lat.md`/CHANGELOG. **runtime-probed** = none. **historical** = earlier audit folders, leads only.

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Risk accrual | Injury probability and wellbeing seeded, nightly | source-verified | none |
| 2. Coverage requirement | `requiredHiredCoverageShare` has no caller; no obligation surfaced | source-verified | F107-01 |
| 3. Hired capacity | Hired workers arrive at bounded cost and bind work orders | source-verified | none |
| 4. Payroll | Wages accrue Night; distress path wired | source-verified | none |
| 5. Boundary | Recovery restores hours; death ends run without crash | source-verified | none |

## Now-fixed / resolved since prior audit

- Owner wellbeing/injury night pass is wired (`labor-system.ts#advanceOwnerWellbeingTick`, `#rollOwnerInjury`, source-verified).
- Owner-death terminal condition is consumed by the facade and operations tool (`facade.ts:312`, `operations.ts:837`, source-verified).

Full traces: `stage-1-risk-accrual.md` … `stage-5-boundary.md`, `findings-and-fixes.md`, `verification.md`.