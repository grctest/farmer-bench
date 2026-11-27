# Stage 2: Filings — labour-compliance farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — three filings, engine-stamped lateness, immediate capped penalty and annual uniqueness.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Requirements/due days/caps | `LABOUR_FILING_REQUIREMENTS` `labour-compliance.ts:51-73` (day 60/120/90; caps 45k/50k/60k) | source-verified | pass |
| Annual uniqueness | `ALREADY_FILED` `:260-267` | source-verified | pass |
| Lateness from engine clock | `lateDays = max(0, clock.day - requirement.dueDay)` `:268`; handler passes `state.clock` `compliance.ts:823` | source-verified | pass |
| Immediate capped penalty | `compliancePenaltyCents` `:275-279` (owner `compliance-system.ts:5`), `postLedgerEntry` fines/cash `:287-300` | source-verified | pass |
| Record cap & rollback | `MAX_LABOUR_FILINGS` `:257-259`; rejections return original state | source-verified | pass |
| Filing aliases | `filingId/filing_id` `compliance.ts:819` | source-verified | pass |
| Focused two filings | persona uses minimum_wage_report + guest_worker_plan; third is pesticide record (out of narrow scope but live) | source-verified | pass |

## Complete trace
- **Tool**: `file_labour_compliance` (compliance, M/A/E), `VALIDATION_ERROR` on unknown id.
- **Engine**: writing filings and annual liability preview; cash from ledger `:431`.
