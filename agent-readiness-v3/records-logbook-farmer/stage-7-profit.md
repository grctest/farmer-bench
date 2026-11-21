# Stage 7 — Profit

**Intended behavior.** A fixed-seed 365-day year should reward complete records and punish gaps through avoided penalties and passed audits, so that an evidence-first strategy is economically viable rather than cosmetic. Design intent is in `lat.md/scoring.md#NAV and outcomes`, `lat.md/compliance-trade.md#Compliance filings`, `lat.md/finance.md#Night settlement`, and `lat.md/validity-evidence.md#Baselines`.

## What works now

- Money effects that do exist are real settlements. Late filing posts a balanced `fines`/`cash` ledger entry and synchronises `finance.cashCents` (`src/farmbench/engine/compliance.ts:295-318`); the audit finding does the same (`:418-446`). These are not notices: they change NAV inputs.
- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:419`) always returns both holding and forced-liquidation bases and reads the settled ledger/obligations, so a compliance penalty is reflected in the final result.
- A 365-day seed-1 dispatcher loop advances the full year correctly (end-of-year clock wraps to `yearIndex:1, day:1`) and the final state validates through the normal phase cascade.

## What is broken or missing now

- **RL-11 (High, NEW): complete records earn nothing.** Two full 365-day seed-1 runs were compared:
  - No-farming, no-record baseline: final cash **4,593,345c**, 0 log entries, 0 compliance penalties.
  - Diligent year (one `file_log_entry` plus `acreage_report`, `application_records`, `insurance_sales_closing`, and both property-tax filings on day 1): final cash **4,493,345c**, 1 log entry, and a `COMPLIANCE_AUDIT_FINDING`.
  The recorded year was **100,000c worse**, entirely from RL-4. Filing a log entry itself cost nothing and earned nothing; `file_log_entry` has no settlement path at all (`src/farmbench/engine/operations-log.ts:76-109`).
- **RL-5 makes avoidance the dominant strategy.** Because unfiled filings are never fined (`src/farmbench/engine/compliance.ts:242-243`), a recordkeeper who ignores the entire filing tree loses nothing on seed 1, while one who files an empty nitrogen snapshot loses 100,000c (RL-4). The penalty structure therefore punishes engagement rather than gaps.
- **RL-3 removes the inspection price.** `verify_field` missing-record findings added `extraCostCents: 0` and `spoilageDockedCents: 0` in the probe; with the owner as operator, `reworkHours: 1` also carries no wage cost (`src/farmbench/tools/registry/scheduler.ts:635-657`). Skipping a log entry is effectively free.
- **RL-1 removes the automatic baseline.** Because work-order completion emits no `filedByAgent: false` record, every agent starts every season with a clean but empty log; there is no default evidence to preserve and no gap unless the agent itself files something (RL-2).
- The cross-cutting fixed-cost/yield calibration gap remains: the seeded no-op year loses millions of cents regardless of records (`lat.md/agent-readiness.md#Final remediation pass`, `lat.md/validity-evidence.md#Baselines`). This needs external economic data and a product decision on a profitability floor; it is not a records-only fix.

## Exact fixes

1. Implement RL-4 first: do not fine an empty nitrogen snapshot. This removes the only observed case where paperwork directly reduced NAV.
2. Implement RL-5: post a published `missing` penalty at/after each requirement's due day, so ignoring filings is no longer free and completing them has a measurable avoided cost.
3. Implement RL-3: attach a bounded, deterministic cost to `missing_record` findings, so passed inspections have a real avoided price.
4. Add a small positive settlement for verified complete records — for example a published `recordsComplete` credit at the annual filing audit when coverage is 100 and no `missing_record` finding fired — sourced from a documented constant, not caller input. This makes the recordkeeping tech tree economically meaningful.
5. Add a seed-1 agent-readiness regression that runs a complete-records year against a no-records year and asserts (a) the recorded year is not worse and (b) at least one penalty is demonstrably avoided. Keep the profitability-floor assertion separate until external calibration lands.
