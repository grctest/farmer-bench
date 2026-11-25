# Conservation-lease farmer — agent readiness v6

## Overall verdict

**Partially functional.** Enrollment, duty acknowledgement, nightly breach clawback and early termination are live and settle real cash; status and opportunity discovery are incomplete, and partial-acre enrollment takes the whole field out of production. Economic viability is **Not verifiable** in a source-only audit.

- **Technical support:** Partially functional. All four public tools exist with correct phase/domain; `advanceLandEnterpriseNight` is wired in `events.ts`; NAV counts the payment once through cash.
- **Economic viability:** Not verifiable. No fixed-seed persona run compares enrollment payments against foregone crop contribution; published reference profitability belongs to a different strategy.

## Scope

Annual hunting leases and conservation easements: enroll, honour duties, terminate or expire, collect payments and accept clawbacks. Out of scope: crop production on enrolled acres, land purchase/sale, energy conversion, trading, home life and succession.

## Method and evidence

Source-only trace of prompt 78 through non-test `lat.md/` docs (`land-water.md`, `crops.md`, `enterprise-economics.md`, `finance.md`, `finance-night.md`, `scoring.md`, `community-welfare.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md`/`CHANGELOG.md`, and current `src/` from `TOOL_REGISTRY` through dispatcher, handlers, engine, Night caller, observation and scoring. Prior v4 material was read only after current-source analysis as a lead. No tests, check chain, CLI, scripts, probes or providers were run. Evidence labels: **source-verified** and **historical** lead only; no runtime-probed claim.

## Severity counts

Critical 0 · High 1 · Medium 3 · Low 1.

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Enrollment | Functional | [stage-2-enrollment.md](stage-2-enrollment.md) |
| 3 | Cropping stop | Partially functional | [stage-3-cropping-stop.md](stage-3-cropping-stop.md) |
| 4 | Notices and duties | Functional | [stage-4-notices-and-duties.md](stage-4-notices-and-duties.md) |
| 5 | Termination and expiry | Functional | [stage-5-termination-and-expiry.md](stage-5-termination-and-expiry.md) |
| 6 | Opportunity cost | Partially functional | [stage-6-opportunity-cost.md](stage-6-opportunity-cost.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- CL-78-1 (High): `get_land_enterprise_status` returns only enrollments plus an alert count; published bands, valid kinds and clawback previews sit in the unwired `landEnterpriseStatusView`.
- CL-78-2 (Medium): any positive-acre enrollment sets whole-field `enterpriseUse`, so partial acres remove the entire field from crop development.
- CL-78-3 (Medium): `landEnterpriseOpportunityRelevance` is dead; the live profit lever returns 0 before an enrollment exists.
- CL-78-4 (Medium): no persona-specific profitability evidence; the proof burden remains external.
- CL-78-5 (Low): a single opening field limits simultaneous easement and hunting-lease holdings.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
