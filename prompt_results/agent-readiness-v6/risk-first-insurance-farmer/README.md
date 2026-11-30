# Risk-first / insurance-and-survival farmer — agent readiness v6 (re-run)
**Overall verdict: Partially functional. Claim documents and indemnities are state-derived; unreported incidents accrue one charge only. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28 21:23 UTC). Prior v6 text (`265dcc16`, re-run `b22a8a34`) retained only as **historical** leads. Every claimed gap was re-verified by direct reads; no open gap was resolved by intervening commits. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Overall verdict: Partially functional

- **Technical support:** Coverage, prevention, incident response, claims/aid, settlement and solvency gates reach real handlers with state-derived evidence and typed result codes. One verified defect remains: **F16-02 (Low)** an unanswered incident stops accruing unmitigated loss after one missed deadline.
- **Economic viability:** **Not verifiable from source alone.** No fixed-seed 365-day defensive run was measured.

## Persona parameters and evidence policy

- Seed: `--seed 1` (recorded only; **not executed**).
- Ruleset: `standard`; opening scenario: default/base opening; horizon: 365 days (1460 ticks).
- Evidence labels: **source-verified**, **committed-artifact**, **historical**.
- **Runtime not re-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live provider.

## Scope

Defensive risk loop — insurance, filings, upkeep, payables, incidents, claims/aid, solvency. Owner illness/retirement/succession narratives out of scope; no deep crop/livestock physics except insurable loss triggers.

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 0 | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Coverage | Fully functional by source | [stage-2-coverage.md](stage-2-coverage.md) |
| 3 | Prevention and obligations | Fully functional by source | [stage-3-prevention-and-obligations.md](stage-3-prevention-and-obligations.md) |
| 4 | Incident response | Partially functional | [stage-4-incident-response.md](stage-4-incident-response.md) |
| 5 | Claims and aid | Fully functional by source | [stage-5-claims-and-aid.md](stage-5-claims-and-aid.md) |
| 6 | Settlement and solvency | Fully functional by source | [stage-6-settlement-and-solvency.md](stage-6-settlement-and-solvency.md) |
| 7 | Outcome and repeatability | Not verifiable | [stage-7-outcome-and-repeatability.md](stage-7-outcome-and-repeatability.md) |

## Top open issue

1. **F16-02 (Low)** — `advanceIncidentsNight` posts one unmitigated loss and flips status to `escalated` (`emergency-response.ts:464-495`); subsequent nights skip it because the guard requires `status === 'open'`. An unmitigated event stops accruing loss after one missed deadline. **source-verified.**

## Now-fixed / re-verified items

- F16-01 (state-derived claim documents; caller `documentsComplete` echoed in `ignoredArgs`) — **re-verified fixed**. **source-verified.**
- Current `emergency-response.ts` adds event linkage/severity/deadline fields but does not change the single-charge escalation behavior; F16-02 remains open. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F16-02 Low. F16-01 resolved; `advanceIncidentsNight` still flips to escalated after one charge.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
