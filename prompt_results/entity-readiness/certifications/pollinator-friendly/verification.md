# Verification — `pollinator_friendly` certification

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.

## What was read (direct reads, current tree)

- `lat.md/compliance-trade.md`
- `lat.md/information-programs.md`
- `lat.md/tool-catalog.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `README.md`
- `CHANGELOG.md`
- `src/farmbench/catalog/data/certifications/certifications.json`
- `src/farmbench/engine/certifications.ts`
- `src/farmbench/tools/registry/certification.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `six sale callers: logistics.ts, markets.ts, markets-tool-sell-spot.ts, markets-specialty.ts, livestock/registry-livestock-sales.ts, market-channels.ts`

## What was verified

- `pollinator_friendly` loads with `transition_years: 0`, 6% premium, 1000¢/acre fee, one annual record and seven covered crops (catalog :112-131) (**source-verified**)
- `certificationUnreachableThisRun` is false at every reachable day and `createCertificationApplication` certifies at enrolment (**source-verified**)
- `resolveCertificationSale` applies a nonzero premium only when `requireRecords` passes and the audit draw misses (**source-verified**)
- all six sale handlers call `resolveCertificationSale` and consume `premiumPct` into the paid price (**source-verified**)
- Night audit suspension/fine and in-season reinstatement are live with persisted fields (**source-verified**)
- compact observation and `get_certifications` both expose status and next tool (**source-verified**)

## What was NOT verified

No dispatcher probe, no `bun test`, no check chain and no live model provider were run. No fixed-seed 365-day or second-season run was made, so economic viability and year-boundary behavior are not runtime-confirmed. Prior report content is dated (`committed-artifact`) and was not treated as current status.

## Resolved findings removed from the current finding set

- **PF-01 (prior report) — RESOLVED.** The catalog row now has `transition_years: 0` (`certifications.json:115`), so `certificationUnreachableThisRun` (`:176-181`) is false at every reachable day and `createCertificationApplication` sets `status:'certified'` immediately (`:718-722`). The former Critical 2-year-unreachable finding is removed.
- **Prior PF-04 (hidden per-year requirement) — RESOLVED.** `get_certifications` now publishes `annualRecordRequirement` and `expectedRecords` (`tools/registry/certification.ts:356-405`), so the per-year duty is disclosed; only the enrolment payload gap remains (reissued as PF-N4/Low).
- **Prior PF-05 (no certification slice in compact observation) — RESOLVED.** `credentials.certifications` is now emitted with status, `recordsComplete`, crops and `enablingTool` (`observe.ts:1538-1572`, `observe-views.ts:918-1016`); no payment-day field exists because the premium is sale-time, not a dated payment.
- **Prior PF-06 (stale prior findings) — RESOLVED** by this rewrite; current findings cite only symbols present in the current tree.
