# Verification — labour-compliance farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Overall verdict
- Technical support: **Partially functional** (orientation, filings, PPE mechanics, scope limits pass; follow-ups fail on duplication; payroll partial).
- Economic viability: **Not verifiable** — no fixed-seed penalty/injury comparison.

## Gate summary
| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `complianceToolEntries` `compliance.ts:446`, `laborPayrollToolEntries` `labor-payroll.ts:15`, spreads `registry.ts:170,183` |
| Reachable | pass | filing ids validated; `pay_payroll` requires wages payable `labor-payroll.ts:27-34` |
| Executed | pass | filings → ledger; Night callers `labor-system.ts:708` and `finance-system.ts:123` verified |
| Effective | partial | penalty capped once per authority but duplicated across authorities (F1); PPE factor live |
| Observable/recoverable | pass | status/liability previews, alerts with enabling tools, non-destructive rejections |
| Settled/durable | partial | `penalizedYears` persisted; double fine hits cash; NAV `complianceLiabilityNavValueCents` `scoring.ts:603` |
| Repeatable/economical | not verifiable | annual re-filing works in source; no run |

## Symbol-location audit
All prompt-cited symbols resolved in current source. Prompt warnings confirmed: `settleWorkerPay`/`failedReviewWithholdingCents` live in `engine/labor.ts:169,249` (not `labour-management.ts`); `rollInjury` `labor-system.ts:184`; `safetyIncidentRate` `safety-system.ts:7` (live caller `labor-system.ts:219`); `payrollPenaltyNight` `finance/payroll-night.ts:19` called `finance-system.ts:123`. No absent symbols.

## Probe limitations
No runtime/test/provider probe; seed/ruleset/opening/horizon not re-probed (365-day horizon is design context). Line numbers from 2026-11-27 reads; parallel edits may shift them.
