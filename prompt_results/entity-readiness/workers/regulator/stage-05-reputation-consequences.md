# Stage 5: Reputation consequences

## Claim under audit

Verify regulator writes use the correct key and a later priced sale reads the updated standing.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Writers: `compliance.ts:369-373` (late filings), `compliance.ts:489` (application-records audit), `finance/compliance-night.ts:119` (inspection lottery); all call `recordViolationReputation` → `COUNTERPARTY.regulator`. | source-verified | Single key with multiple live callers. |
| Reader: `buyer-standing.ts:64-65` reads `COUNTERPARTY.regulator` on every `getBuyerStanding` call. | source-verified | Later sales consume persisted regulator standing. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Write→read | compliance tool / Night pass | finance Night composer | `recordViolationReputation` writes score and marks | finance Night (`finance-system.ts:123-148`) | persisted across tick; `assertReputation` | notice with violation kind | penalty ledger; no NAV bucket | `compliance.ts#recordViolationReputation`, `buyer-standing.ts#regulatorComplianceFactor` | source-verified |

## Verdict

**Fully functional (consequences).** Write→read chain is source-verified across all priced outlets. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: one late filing lowers regulator score and lowers the next spot quote. Negative: reset state to neutral and confirm the effect disappears exactly.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
