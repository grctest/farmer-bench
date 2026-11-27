# Certified-organic + ecosystem-services farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial: certification applications, record filing, certified-sale premium gating, ecosystem enrollment/verification/settlement, and program filings all reach real handlers and post ledger entries, but the nightly certification-audit hook has no live caller and automatic operations-log entries only materialize through the verification tool. Economic viability is not verifiable from source alone: a reachable 9% `organic_transitional` premium exists, while the multi-year organic premium is unreachable inside 365 days by catalog arithmetic; no fixed-seed season was run.

## Scope

One narrow strategy over a 365-day horizon: certify a crop enterprise, keep practice records and a logbook, pass audits, sell a certified crop at a premium, enroll and settle ecosystem credits, apply for compatible government programs, and track deadlines and clawbacks. Livestock depth, value-added processing, and aggressive land expansion are out of scope except where a practice requires them.

## Method and evidence

- Source-only audit. Read the prompt in full, non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`, then traced current `src/` implementation from `src/farmbench/tools/registry.ts#TOOL_REGISTRY` through validation, dispatch, handlers, engine mutation, Night, observation, ledger/NAV, and invariants.
- No `bun test`, full check chain, CLI commands, scripts, runtime probes, or live providers were run. Runtime success is not claimed.
- Evidence labels used: **source-verified** (traced in current source) and **committed-artifact** (current design docs / README / CHANGELOG). No claim is **runtime-probed**. Prior audit folders were not consulted as authority.
- A parallel remediation stream may have edited source after this snapshot; findings mapped to A-actions must be re-checked against live source.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Certification | Partially functional | [stage-2-certification.md](stage-2-certification.md) |
| 3 | Records | Partially functional | [stage-3-records.md](stage-3-records.md) |
| 4 | Certified sale | Fully supported by source | [stage-4-certified-sale.md](stage-4-certified-sale.md) |
| 5 | Ecosystem credits | Fully supported by source | [stage-5-ecosystem-credits.md](stage-5-ecosystem-credits.md) |
| 6 | Programs and filings | Fully supported by source | [stage-6-programs-and-filings.md](stage-6-programs-and-filings.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

"Fully supported by source" means every gate was traced in source; it is not a runtime-success claim.

## Top open issues

1. **F09-01 (High)** — `src/farmbench/engine/certifications.ts#auditCertificationsNight` has no live Night caller; nightly fraud suspension never fires.
2. **F09-02 (Medium)** — `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders` is invoked only by the verification tool, so ordinary completed work orders do not self-record.
3. **F09-03 (Medium)** — the multi-year organic premium is unreachable within 365 days; only the reduced `organic_transitional` premium is reachable.
4. **F09-04 (Low)** — `src/farmbench/engine/commands.ts#executeCommand` has no live caller; its command-emission path is dead.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
