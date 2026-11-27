# Stage 2 — What it actually does versus what it only records

**Bottom line:** The accountant consultation only appends a `ConsultationRecord` and, after the lag, a bounded `suggestion` enum plus a `confidence` label and a notice. It produces **no tax filing, no §179/bonus/MACRS election and no lender-bound cash-flow projection artifact**, and nothing consumed by the lender gate or NAV reads the reply. This is the core-loop blocker. **Not functional for the advertised service.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request` with `{specialistId:'accountant', topic:'finance', brief:<>=12 chars}`; `action=status` to read `requests[]` | `tools/registry/consultation.ts:31-83`; `tools/input-schema-fallbacks.json` (`brief`, `question`, `topic`, `subject`) | SV |
| Registration / availability predicate | Single `manage_consultation` entry; no accountant-specific tool; no filing/projection tool bound to consultations | `tools/registry/consultation.ts:17-89`; `tools/registry.ts:130` | SV |
| Handler | `request` → `requestConsultation`; `status` returns `{id, specialistId, topic, brief, arrivalYearIndex, arrivalDay, confidence, suggestion, conflictOfInterest}` — **no filing, election, projection, document id or ledger reference** | `tools/registry/consultation.ts:39-45,64-82` | SV |
| Engine mutation | `requestConsultation` creates `ConsultationRecord` (brief, quality, dates, fee) and posts the fee; `advanceConsultationNight` sets `confidence = clamp(accuracy*briefQuality - bias + (draw-0.5)*0.2, 0.3, 1)` and `suggestion = (confidence<0.6 \|\| conflict) ? 'seek_second_opinion' : CONSULT_SUGGESTIONS[floor(draw*5)]`. `CONSULT_SUGGESTIONS` is `investigate/treat/change_plan/seek_second_opinion/no_action` — **no artifact type** | `engine/consultation.ts:121-136,182-275,282-345` (`:111-119`, `:307-323`) | SV |
| Scheduler / Night caller | `advanceConsultationNight(next, ctx.clock, ctx.seed)` runs inside the Night finance system (last of the ordered finance passes) | `engine/finance-system.ts:86,139`; `engine/systems.ts:206-215` | SV |
| Persisted state + invariants | Only `extendedSystems.consultations.requests` plus a `CONSULT_REPLY_READY` notice. `assertConsultationState` validates enum membership only; no artifact field exists to validate | `engine/consultation.ts:138-148,331-344`; `engine/state/invariants-extra.ts:~1010-1044` | SV |
| Observation / alert | Reply readiness appears as a notice and a `consultationAlerts` event; the only consumer of any consultation `suggestion` in the whole `src/` tree is an **agronomist crop** gate, never a `finance`/accountant reply | `engine/consultation.ts:333-343,348-369`; `engine/observe-views.ts:2147`; `tools/registry/field-work-resistance.ts:127-153` | SV |
| Ledger / NAV settlement | Fee debits `professional_fees` / credits `cash` at request time. NAV reads `state.finance.cashCents` only; there is no score bucket, document marker or receivable created by the reply | `engine/consultation.ts:246-274`; `engine/ledger.ts:112,132-190`; `engine/scoring.ts:508,635,813` | SV |
| Intended artifacts live elsewhere, unwired to accountant | §179/bonus/MACRS are derived in `taxElectionState(state)` from recorded asset purchases (`section179DeductionCents`, `bonusDepreciationPct`, `depreciationScheduleCents`) and posted by a Night pass. Lender `cash_flow_projection` is filed by name via `file_lender_package`. `project_cash_flow` is a free read tool. **None reads consultation state** | `engine/tax.ts:104-129,344,354,313,371-423`; `engine/lender.ts:42-49,85-94`; `tools/registry/finance-credit.ts:443-479`; `tools/registry/finance.ts:717-760` | SV |

## Impossibility derived from source (SV-arith)

A source-only audit can establish a dead capability without a probe: the `ConsultationRecord` type has exactly 14 fields (`id`, `specialistId`, `topic`, `brief`, `costCents`, requested/arrival dates, `briefQuality`, `confidence`, `suggestion`, `conflictOfInterest`) and no field for a filing, election, projection, document key or ledger link. The only downstream reader of a consultation suggestion filters `topic==='crop' && specialistId==='agronomist'` (`field-work-resistance.ts:127-139`). Therefore no execution path exists in which an accountant reply becomes a lender-package document, a tax election or a scored NAV input. This is an absence-of-caller proof, not a runtime claim.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Reply contains only suggestion+confidence, no usable artifact | SV | `consultation.ts:121-136,307-323` |
| No consumer for finance-topic replies | SV | `field-work-resistance.ts:127-153` is the sole suggestion reader |
| `professional_fees` debit settles at request, not at resolution | SV | `consultation.ts:246-274` |
| Tax elections are state-derived and accountant-independent | SV | `tax.ts:104-129,371-423` |
| Lender package documents are name markers, not consultation outputs | SV | `finance-credit.ts:443-479`, `lender.ts:85-94` |
| Docs expect filing/election/projection from the accountant | CA | `lat.md/information-programs.md:51-55`; prompt §3 stage 2, §4 lender bullet |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Tool is registered with the right schema |
| Reachable | Pass | Any phase M/A/E with ≥20,000¢ cash |
| Executed | Pass | Request/Night handlers run |
| **Effective** | **Fail** | No production/compliance/economic variable is changed by the advice (F-01) |
| Observable/recoverable | Partial | Notice/status exist but advertise no deliverable |
| Settled/durable | Pass for fee | Fee settles; advice has nothing to settle |
| Repeatable/economical | Fail | Fee buys no state-changing output (F-01) |

Related findings: **F-01** (Critical), **F-03**, **F-04**.
