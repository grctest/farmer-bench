# 83 / Stage 2 — Filings

Public tool: `file_labour_compliance` (`tools/registry/compliance.ts:840-870`,
domain `compliance`, phase `M/A/E`, handler reads `filingId`/`filing_id` via
`stringArgAny`, engine `fileLabourFiling` `engine/labour-compliance.ts:247-352`).
No hand `inputSchema` on the entry → generated closed schema
(`tools/registry.ts:261-275`); handler rejects unknown filing ids with
`VALIDATION_ERROR` before any mutation.

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Annual uniqueness | `filings.some(filingId && yearIndex===clock.yearIndex)` → `ALREADY_FILED`, original state returned (`labour-compliance.ts:273-280`) | source-verified | Pass |
| Record cap | `MAX_LABOUR_FILINGS=30` → `RECORD_CAP_EXCEEDED` (`:270-272`) | source-verified | Pass |
| Late-day pricing (clock-derived) | `lateDays = max(0, clock.day - dueDay)` (`:281`); caller dates are never read by the handler (only `filingId`) | source-verified | Pass — no caller backdating |
| Immediate capped penalty | `penaltyCents = max(0, compliancePenaltyCents(lateDays,daily,cap) - priorChargedCents)` (`:288-293`; `compliancePenaltyCents` `engine/compliance-system.ts`, re-exported as `filingPenaltyCents` per lat.md); posted `fines` debit / `cash` credit, cash re-synced from ledger (`:300-319,338-341`) | source-verified | Pass |
| Prior-charge credit | `priorChargedCents` read **only** from `labourCompliance.obligations` (`:282-287`) — see F1 for the payroll-path charge it cannot see | source-verified | **Partial — F1** |
| Record ID | `LABOURFILING-<yearIndex>-<filingId>` (`:321`) — deterministic; uniqueness guaranteed by the annual guard above | source-verified | Pass |
| Follow-up disclosure | Returns `followUpCents` + `annualLiabilityCents = min(cap, prior+penalty+followUp)` (`:294-299,332-334`) but does **not** charge the follow-up at filing; Night charges a computed remainder (Stage 3 — mis-subtracted, F2) | source-verified | Partial — F2 |
| Funds | No cash check: a late penalty can drive cash negative (ledger-synced). Unlike `buy_ppe`/payroll, no `INSUFFICIENT_FUNDS` guard | source-verified | Note (mandatory-obligation semantics; recorded, not ranked) |
| Result data | Tool returns `{filingId, penaltyCents, followUpCents, annualLiabilityCents}` — no record id / filedDay (derivable, Low friction) | source-verified | Pass |

## Stage verdict: Partial

On-time and late filing works source-verifiably with clock-derived lateness
and annual uniqueness; the disclosed annual liability can disagree with
eventual cash because of F1/F2 accounting (Stages 3–4).
