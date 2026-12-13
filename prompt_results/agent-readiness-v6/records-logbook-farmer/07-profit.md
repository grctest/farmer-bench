# Stage 7 - Profit

**Verdict: Recordkeeping support is source-supported; persona economics are not verifiable without an authorized run.**

The recordkeeping edge is priced in both directions: missed filings and MMP updates post fines and reputation hits, missing records price rework, residue results touch a small NAV bucket, and a clean audit posts a capped credit. The reconciliation below is structural, not a run.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Effective | avoided penalties are real money | `sweepComplianceFilings` posts fines/cash (`compliance.ts:399-415`), `sweepMmpDeadlines` (`:662-678`) | source-verified |
| Effective | clean-audit credit | `verification.ts:796-827` (5,000 cents, once) | source-verified |
| Effective | rework is priced into the outcome record | `reworkHours` in `VerificationRecord` (`verification.ts:770-783`) | source-verified |
| Effective | filing fees | MMP provisional/annual fee via `fileManureManagementPlan`; vet/constr review fees elsewhere | source-verified (MMP fee), others not traced |
| Settled | cash and NAV | `postLedgerEntry` (`ledger.ts`), `scoreFarmRun` (`scoring.ts`), `traceabilityCreditCents` component (`scoring.ts:573-576`) | source-verified |
| Durable | invariants across tick/year | `assertStateInvariants` (`invariants.ts`), `assertOperationsLogState` (`invariants-extra.ts:1977`), `assertVerificationState` (`:2004`) | source-verified (existence) |
| Repeatable | annual markers reset with `yearIndex` | markers embed the year (`compliance.ts:341-342`, `:645`) | source-verified |
| Runtime | complete-record vs deliberate-gap seasons | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| A deliberate gap can be cheaper than a late filing | missing branch posts one day of penalty (`compliance.ts:363-368`) vs late-branch full lateness (`compliance-system.ts:203-208`) | source-verified |
| The audit credit is capped at 5,000 cents | `CLEAN_AUDIT_CREDIT_CENTS` (`verification.ts:691`) | source-verified |
| The credit is part of NAV through scoring state | `traceabilityCreditCents` seam (`scoring.ts:573-576`) | source-verified |
| One log entry can overstate coverage | `allDueRecords` (`operations-log.ts:270-275`) | source-verified |
| Actual seasonal P&L | no run | not re-probed |

## Gaps

- **R-38-01** and **R-38-02** distort the economics: coverage can be overstated, and skipping a filing can be cheaper than filing late.
- Economic result: **not verifiable**. No complete-record season and no deliberate-gap season were run; no profit claim is made, and neither seed 1 nor generic reference profitability would establish this persona.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
