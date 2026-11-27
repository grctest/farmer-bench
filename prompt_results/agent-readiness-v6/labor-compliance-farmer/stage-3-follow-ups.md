# Stage 3: Follow-ups — labour-compliance farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Not functional** for unfiled duties — the same obligation is charged twice by two Night passes.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Bounded once-per-year follow-up on late filings | `advanceLabourComplianceNight` `labour-compliance.ts:353-377`, `penalizedYears` guard `:360` | source-verified | pass |
| `penalizedYears` persistence | stored on filing record `:375` | source-verified | pass |
| Night caller | `labor-system.ts#runNightDomainPasses:678` calls `advanceLabourComplianceNight` `:708`; both farm shapes `:767,1256` | source-verified | pass |
| No duplicate daily charges (late filing) | penalty = follow-up minus already charged `:366-369` | source-verified | pass |
| Unfiled obligation double charge | `advanceLabourComplianceNight` charges full `compliancePenaltyCents` + obligation `:396-411` **and** `payrollPenaltyNight` charges `labourFollowUpPenaltyCents` for the same requirement/year using a different dedup key `labour_filing_unfiled:${year}:${id}` `finance/payroll-night.ts:33-70` | source-verified | **fail (F1)** |

## Complete trace
- **Night systems ordering**: `labor-system.ts` (workspace domain) and `finance-system.ts:123` (payroll penalty) both run in the same Night; no shared dedup authority.
- **Ledger**: two `fines` debits / `cash` credits for one missed filing; NAV obligations include one of them.
