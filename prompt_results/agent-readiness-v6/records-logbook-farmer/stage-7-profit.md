# Stage 7 — Profit

Reconcile avoided penalties, audit credits, rework, filing fees, cash, liabilities and
NAV across a complete-record season and a deliberate-gap season; separate recordkeeping
support from persona economics.

## Evidence

| Claim | Evidence | Class |
|---|---|---|
| Missing-record rework is priced | `missingRecordCostCents`, cap 5000c (`operations-log.ts:27-56`) | source-verified |
| Compliance late penalty is priced and capped | `compliance.ts:405-448` | source-verified |
| Clean-audit credit reaches scoring | `verification.ts#cleanAuditCreditCents` → `scoreFarmRun` | source-verified |
| Penalty posts once per requirement/year | marker guard (`compliance.ts:346-349,449-451`) | source-verified |
| One log entry can clear several orders | **Yes** (M-38-1) | source-verified |
| 365-day fixed-seed outcome | **not re-probed** | n/a |

## Reasoning

- Recordkeeping has real cash consequences: capped rework costs, capped compliance
  penalties, and audit credit that feeds the score. The incentives are therefore
  non-cosmetic.
- M-38-1 lets a single manual entry satisfy multiple completed work orders, which
  under-prices a deliberate-gap season and overstates coverage: an agent could file one
  entry per action/field and clear many orders. This weakens the "evidence-first" economy
  even though penalties exist.
- No complete-record or deliberate-gap season was executed; profitability is neither
  asserted nor denied.

## Assessment

**Not verifiable (economics).** Technical support is partial (M-38-1). A fixed-seed
365-day run (seed 42 / current ruleset / standard diversified farm) would be required and
was not authorized.
