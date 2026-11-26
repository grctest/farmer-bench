# Stage 13 — Profit, invariants and repeatability

**Verdict: partially functional.** Booking caps, the conflict flag, invariants and the ledger/seam persist across ticks and the year boundary, and guard paths fail safely with no charge. But there is no economic benefit path from the advice: the only effect is a permanent spray lockout, and no fixed-seed 365-day profit attributable to this specialist was probed (and cannot be claimed source-only).

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| 15000¢ debit reconciles through ledger and NAV | `consultation.ts:246-262`; `scoring.ts:508` (`cash`) | source-verified | Settled | Pass |
| Consult record/reply/expense survive next tick and year | `extendedSystems.consultations` (`consultation.ts:138-148`); `assertConsultationState` `invariants-extra.ts:1006-1044` | source-verified | Durable | Pass |
| Caps/conflict flag persist; repeat respects 24/6 | `consultation.ts:213-222,244`; invariant `invariants-extra.ts:1009-1042` | source-verified | Repeatable | Pass |
| Guard paths fail safely (out-of-scope, exhausted budget, short brief, 0% cash) | `consultation.ts:190-226` all return original state, no charge | source-verified | Repeatable | Pass |
| PHI/label block still applies to real treatment | `work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS` (`tool-domains.md:29`) | source-verified | Repeatable | Pass |
| Conflict without second opinion fails safely | no second opinion exists; spray veto is permanent (`field-work-resistance.ts:140-154`) — safe from a *treatment* standpoint but a core-loop blocker | source-verified | Repeatable | Fail (AGRO-001) |
| 365-day fixed-seed run reaches terminal state without harness faults | not executed (no dispatcher probe authorized); no runtime claim | not re-probed | Repeatable | Not verified |
| Fixed-seed profit attributable to agronomist | no NAV-gain path from reply; fee is a pure cost; no probe | source-verified | Economic | Not established |
| Seed 1 / reference profitability does not prove this specialist | README.md:3-5 reference result is whole-farm scripted driver, not entity profit | committed-artifact | Economic | Not applicable |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'request'`/`'status'` (stage 1 schema); repeat uses the same tool. Real intervention via `spray_field`/`fertilise_field`/`record_crop_plan`.
- **Registration / availability predicate.** Single entry, phase `M/A/E`, no prereq (`tools/registry/consultation.ts:17-24`; `tools/registry.ts:498-517`).
- **Handler.** `tools/registry/consultation.ts:27-86`; idempotency handled by dispatcher content-hash key (`dispatcher.ts:775-792,804-806`), so a repeated `callId` with identical args replays safely and a changed-args reuse cannot.
- **Engine mutation.** Each successful `request` appends one record and posts one fee (`consultation.ts:246-274`); Night resolution writes reply+notice once (`:282-345`), guarded by `suggestion !== undefined` (`:293`).
- **Scheduler / Night caller.** `finance-system.ts:139` runs on every Night of the 365-day horizon; horizon guard exists for `end_phase` (`dispatcher.ts:1198-1223`) but not for late consult arrival (AGRO-010).
- **Persisted state + invariants.** `assertConsultationState` (`invariants-extra.ts:1006-1044`) via `assertStateInvariants` (`invariants.ts:133`); `stateHash`/snapshot persistence cover the seam (per `lat.md/remediation-state.md:13-15`, committed-artifact).
- **Observation / alert.** Pending alert + `CONSULT_REPLY_READY` notice (stage 11); no budget/quality disclosure (AGRO-005).
- **Ledger / NAV settlement.** Fee reduces `cash` (`scoring.ts:508`); `scoreFarmRun` reads the same state (`scoring.md:7-11`); no reply re-charge.
- **Exact source symbols / evidence class.** All `source-verified` except the explicitly `not re-probed` runtime items and the `committed-artifact` reference baseline (`README.md:3-5`).
- **Named cross-checks.** `assertConsultationState` `invariants-extra.ts:1006`, `scoreFarmRun` `scoring.ts`, `runTick` `tick.ts`, `MAX_CONSULTATIONS` `consultation.ts:76`, `COUNTERPARTY` `reputation.ts:18`.

## Verdict reconciliation

- **Technical support:** partially supported — the consult receipt loop is live and durable; the agronomist advice/effect loop is broken (AGRO-001/003/004).
- **Economic viability:** not established — the only source-verified money effect is a 15000¢ cost; no NAV-gain path from the reply exists, and no fixed-seed season was probed. The whole-farm reference profitability figures in `README.md` are `committed-artifact` and cannot establish this specialist's profitability.

## Gaps carried forward

- AGRO-001 (Critical), AGRO-002/003 (High), AGRO-004/005 (Medium), AGRO-006/007/008/009/010 (Low).
