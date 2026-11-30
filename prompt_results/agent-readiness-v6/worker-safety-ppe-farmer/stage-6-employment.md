# Stage 6 — Employment — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Night caller | Observation / recovery | Evidence class |
|---|---|---|---|---|---|
| `file_labour_compliance`, `pay_payroll`, `get_labour_compliance_status` | `tools/registry/compliance.ts`, `tools/registry/labor.ts` | `engine/labour-compliance.ts#fileLabourFiling/#advanceLabourComplianceNight` | Night advance in `engine/labor-system.ts` | deadlines, enabling tools | source-verified |
| workers comp | engine | `engine/labour-management.ts#workersCompPremiumCents/#workersCompClaimCents` | Night settlement | coverage in status | source-verified |

## Complete trace

Filing IDs/deadlines, lateness and follow-up penalties, payroll deadlines, workers-comp premiums/claims, coverage and once-only postings are state-derived and balanced through `engine/ledger.ts#postLedgerEntry`. No stage-6 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
