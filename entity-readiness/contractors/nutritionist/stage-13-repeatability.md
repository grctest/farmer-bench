# Stage 13 — Profit, invariants and repeatability

**Verdict: partially functional.** The booked-consult state machine is repeatable within its caps and survives tick/year boundaries with valid invariants. Economically, the specialist is a one-way 12000¢ NAV drain with no benefit path, and a late-horizon booking can pay without an in-run reply. A fixed-seed 365-day reconciliation was **not** probed (no dispatcher authorization).

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Caps and conflict flag persist across repeated cycles | 24 total / 6 per-specialist caps (`consultation.ts:76-78,213-222`); invariant rechecks caps (`invariants-extra.ts:1009-1043`); flag stored at `:244` | source-verified | Repeatable+economical | Pass |
| Guard paths fail safely (out-of-scope, exhausted budget, short brief, unsafe copper, 0% cash) | Consult guards `consultation.ts:190-226`; copper gate `livestock-nutrition.ts:612-633` + `livestock-followups.ts:620-680` (independent); cash gate `consultation.ts:224-226` | source-verified | Repeatable+economical | Pass for consult guards; copper guard not advice-linked |
| Fee, reply, ration change and NAV reconcile through a fixed-seed season | Fee → cash (`consultation.ts:246-262`; `scoring.ts:508`); reply → record/notice only (`consultation.ts:331-344`); no advice-driven ration change exists | source-verified | Settled+durable | Partial / Fail economically |
| Second cycle works / no free omniscience | Per-specialist cap 6 enforced both in engine and invariant (`consultation.ts:217-222`; `invariants-extra.ts:1041-1043`) | source-verified | Repeatable | Pass |
| Harness fault-free for nutritionist calls | No throw in request/resolve paths; `uniform` total (`core/rng.ts:97-105`); validation before handler (`runner/dispatcher.ts:1169-1179`) | source-verified | Executed | Pass |
| Fixed-seed 365-day run reaches terminal state without harness faults | Proven only for committed scripted driver (`README.md:3-5`, committed-artifact), not for a nutritionist-focused run | committed-artifact | Repeatable | Not verifiable here |
| Technical support and economic viability reported separately | README verdict table | source-verified | — | Pass |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'request'|'status'`; generated closed schema (`tools/registry.ts:243-256,392-413`) admits all handler aliases; no economics or date key is caller-controlled.
- **Registration / availability predicate.** One M/A/E entry (`tools/registry.ts:130`), no state prerequisite (`tools/registry.ts:498-517`), cash gate engine-side (`consultation.ts:224-226`).
- **Handler.** `tools/registry/consultation.ts:27-86`; dispatcher validates (`runner/dispatcher.ts:1169-1179`) and normalizes (`:1385-1389`) before invoke; idempotency key content-addressed (`:774-820`).
- **Engine mutation.** Book: record + posting + cash sync (`consultation.ts:263-274`). Night: confidence/suggestion + notice (`:331-344`). Invariant hub runs after every tick (`tick.ts:102-104`).
- **Scheduler / Night caller.** `finance-system.ts:139`; finance unconditional (`systems.ts:136-154,206-215`); canonical order `tick.ts:26-43`.
- **Persisted state + invariants.** `assertConsultationState` (`invariants-extra.ts:1006-1044`) via `invariants.ts:133`; consultation seam canonically omitted when absent (`consultation.ts:143-148`), so opening hashes stay stable (`lat.md/remediation-state.md:13-15`, committed-artifact).
- **Observation / alert.** Pending alerts (`consultation.ts:348-369` → `observe-views.ts:2147`); reply notice (`consultation.ts:340`); no enabling tool (stage 11).
- **Ledger / NAV settlement.** Single 12000¢ fee reduces cash NAV (`scoring.ts:508`); no return path. A season of 6 consults costs 72000¢ with no modeled benefit.
- **Exact source symbols / evidence class.** Source-verified for all engine facts; profitability frames from `README.md:3-5` and `lat.md/agent-readiness.md:83` are `committed-artifact` and not used to assert this specialist's profitability.
- **Runtime status.** Not re-probed. No seed-42 dispatcher run was performed.

## Gaps

- NUT-002 (Critical), NUT-001 (Critical): no actionable or consequential outcome; fee is a pure loss.
- NUT-006 (Medium): day-364/365 booking charges with no in-run reply.
- NUT-007 (Low): invariant caps duplicated as literals; no catalog cross-check for cost/conflict/briefQuality.
