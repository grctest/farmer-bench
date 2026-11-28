# `pollinator_friendly` certification (Pollinator friendly) — current-source entity audit

**Overall verdict: Partially functional.** **Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

- **Technical support:** Enrolment, records, sale premium, audit, suspension and observation loops are live and source-verified; three medium gaps and one low disclosure gap remain.
- **Economic result:** Not verifiable end-to-end without runtime: catalog fee 1000¢/acre and 6% sale premium are source-derived, but a fixed-seed season was not run; no entity profitability claim is made.

## Stage index

- [Stage 1 — Identity and catalog](stage-1.md)
- [Stage 2 — Enrolment and eligibility](stage-2.md)
- [Stage 3 — Record and practice duties](stage-3.md)
- [Stage 4 — Sale or payment resolution](stage-4.md)
- [Stage 5 — Live path versus advisory](stage-5.md)
- [Stage 6 — Observation and alerts](stage-6.md)
- [Stage 7 — Failure modes and recovery](stage-7.md)
- [Stage 8 — Profit, invariants and repeatability](stage-8.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Current finding count: 4

- **Medium** `PF-N1` — pollinator enrolment gate is crop/habitat presence, not the documented spray-practice evidence
- **Medium** `PF-N2` — record corroboration is day-agnostic for field work
- **Medium** `PF-N3` — observation's `recordsComplete` uses a different rule from the engine authority
- **Low** `PF-N4` — enrolment success payload omits the record obligation it creates

## Now-fixed items (mark resolved, do not carry forward)

- **PF-01 (prior report) — RESOLVED.** The catalog row now has `transition_years: 0` (`certifications.json:115`), so `certificationUnreachableThisRun` (`:176-181`) is false at every reachable day and `createCertificationApplication` sets `status:'certified'` immediately (`:718-722`). The former Critical 2-year-unreachable finding is removed.
- **Prior PF-04 (hidden per-year requirement) — RESOLVED.** `get_certifications` now publishes `annualRecordRequirement` and `expectedRecords` (`tools/registry/certification.ts:356-405`), so the per-year duty is disclosed; only the enrolment payload gap remains (reissued as PF-N4/Low).
- **Prior PF-05 (no certification slice in compact observation) — RESOLVED.** `credentials.certifications` is now emitted with status, `recordsComplete`, crops and `enablingTool` (`observe.ts:1538-1572`, `observe-views.ts:918-1016`); no payment-day field exists because the premium is sale-time, not a dated payment.
- **Prior PF-06 (stale prior findings) — RESOLVED** by this rewrite; current findings cite only symbols present in the current tree.

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.
