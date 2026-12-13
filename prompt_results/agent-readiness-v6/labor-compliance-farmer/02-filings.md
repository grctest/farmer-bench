# Stage 2 - Filings

Source-only: no probe. Claims **source-verified**.

Tool: `file_labour_compliance` (`src/farmbench/tools/registry/compliance.ts:924`, compliance domain, `M/A/E`) -> `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`.

| Check | Source-verified behaviour |
| --- | --- |
| Filing ids | `minimum_wage_report`, `guest_worker_plan`, `pesticide_applicator_filing` (`LABOUR_FILING_IDS`); an unknown id is `VALIDATION_ERROR` at the tool and `UNKNOWN_PROGRAM` in the engine. |
| Annual uniqueness | One record per filing per crop year -> `ALREADY_FILED`. |
| Record cap | `MAX_LABOUR_FILINGS` 30 -> `RECORD_CAP_EXCEEDED`. |
| Caller date/amount | Not accepted: the filing uses `state.clock`, the penalty is engine-priced from `lateDays = max(0, day - dueDay)` and `compliancePenaltyCents`. |
| Penalty posting | Immediate `fines` debit / `cash` credit for `max(0, fullPenalty - priorCharged)`; cash re-derived from the ledger. |
| Record ids | `LABOURFILING-<year>-<filingId>` (unique by the annual guard). |
| Non-destructive rejection | Every failure returns the original state. |
| Capped | `compliancePenaltyCents` caps at the requirement's `penaltyCapCents`. |
| Liability disclosure | Returns `penaltyCents`, `followUpCents`, `annualLiabilityCents` (capped). |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled pass, Repeatable pass.

Stage verdict: **fully functional** for the filing call itself. The penalty gaps live in the Night accrual (Stage 3, LC-1/LC-2).
