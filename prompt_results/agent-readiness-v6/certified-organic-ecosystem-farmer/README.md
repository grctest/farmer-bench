# Certified-organic + ecosystem-services farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is now broadly wired: certification applications, automatic operations-log entries, nightly certification audit, certified-sale premium gating across all outlets, ecosystem enrollment/verification/settlement with clawback, and FSA/program filings all reach live handlers and Night callers in current source. Two current defects remain: the headline 18% organic premium is unreachable in a 365-day run by catalog arithmetic, and `executeCommand` remains unwired. Economic viability is not verifiable from source alone; no fixed-seed season was run.

## Scope

Certify a crop enterprise, keep records and a logbook, pass audits, sell a certified crop at a premium, enroll/verify/settle ecosystem credits, apply for compatible government programs, and track deadlines and clawbacks over one 365-day horizon. Livestock depth, processing and aggressive land expansion are out of scope.

## Method and evidence

- Source-only audit of current `src/farmbench`, non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/NAV → invariants.
- No seed/ruleset/opening/horizon committed; no `bun test`, check chain, CLI, dispatcher probe or live model. Runtime behaviour is **not re-probed**.
- Evidence labels: **source-verified** (current source), **committed-artifact** (design docs), **historical** (prior audits, used only as leads). No runtime-probed claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully supported by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Certification | Partially functional | [stage-2-certification.md](stage-2-certification.md) |
| 3 | Records | Fully supported by source | [stage-3-records.md](stage-3-records.md) |
| 4 | Certified sale | Fully supported by source | [stage-4-certified-sale.md](stage-4-certified-sale.md) |
| 5 | Ecosystem credits | Fully supported by source | [stage-5-ecosystem-credits.md](stage-5-ecosystem-credits.md) |
| 6 | Programs and filings | Fully supported by source | [stage-6-programs-and-filings.md](stage-6-programs-and-filings.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **F09-01 (Medium)** — catalog `organic` has `transition_years: 3`; `certificationUnreachableThisRun` computes `1095 > 365 - day`, so the 18% premium cannot be paid in one 365-day run. Reachable in-season alternatives are the 9% `organic_transitional` and 12% `local_csa` on channels declaring `requires_certification`.
2. **F09-02 (Low)** — `src/farmbench/engine/commands.ts#executeCommand` still has no live caller, so the command-driven operations-log entry path is dead.
3. **F09-03 (Low)** — `lat.md/agent-readiness.md#Certified and ecosystem-services farmer` and `lat.md/remediation-state.md` still describe the nightly audit and automatic work-order logging as unwired; current source wires both (`finance/lending-night.ts:132`, `scheduler/index.ts:2077`) — stale documentation.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
