# Stage 2 — Reply

**Persona intent.** A bounded, confidence-scored suggestion arrives on the specialist's due day,
is derived only from the isolated reliability stream and persisted state, and never reveals
hidden farm truth.

**Evidence basis.** chosen seed `farmer-bench-111-second-opinion` (not consumed); rulesetId
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Fully functional.** The reply is Night-resolved, bounded, confidence-scored,
disclosed on both the status read and the observation alert, and does not read any hidden truth
field. A reply due outside the single-year horizon is refused at booking.

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | `manage_consultation action=status` publishes `confidence`, `suggestion`, `arrivalDay`, `conflictNoted`, `contractReview`, `expiresDay`, `secondOpinion`, `enablingTool` (`consultation.ts:253-275`). |
| Reachable | Pass | Any booked request with `suggestion === undefined` and `now >= arrival` is resolved by the Night sweep. |
| Executed | Pass | `advanceConsultationNight` resolves on `consult.reliability`, sets confidence/suggestion and emits `CONSULT_REPLY_READY` notices (`consultation.ts:593-788`). |
| Effective | Pass | Suggestion is drawn from a closed five-value vocabulary and confidence from published accuracy/bias; no hidden farm state is read. |
| Observable and recoverable | Pass | `consultationAlerts` emits `replyState: pending|ready|expired`, confidence, freshness and enabling tool; the notice names `manage_consultation`. |
| Settled and durable | Pass | Night writes resolved records back to the same seam and adjusts standing once per newly due reply (`consultation.ts:713-787`). |
| Repeatable and economical | Pass | One resolution per record (`suggestion === undefined` guard); expiry 90 days from arrival; accountant deliverables once-keyed into `programsState.applications`. |

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Night resolution | no public write; `status` read | `status` on `manage_consultation` (order 92.6, phase `M/A/E`) | `advanceConsultationNight(state, clock, seed)` | fills `confidence`, `suggestion` from `uniform(seed,'consult.reliability',day,'reply:<id>',0)`; adds conflict note, contract verdict and accountant deliverables | `financeSystem.night` step `advanceConsultationNight(next, ctx.clock, ctx.seed)` (`finance-system.ts:184`) | `consultations.requests`; `assertConsultationState` bounds confidence 0..1 and suggestion ids (`invariants-extra.ts:1610-1615`) | `CONSULT_REPLY_READY` notice (`consultation.ts:749-759`); `replyState:'ready'` alert | no cash at reply (fee already posted at booking) | `engine/consultation.ts:593-788`; `engine/finance-system.ts:184` | source-verified |
| Confidence | `status.requests[].confidence` | same | `skill = accuracy × briefQuality`; `confidence = clamp(round((skill − bias + (draw−0.5)×0.2) × vetTerms × 1000)/1000, 0.3, 1)` | stored on the record | same | invariant range check | `ConsultationAlert.confidence` | n/a | `engine/consultation.ts:614-631`; `engine/reputation.ts:109-111` (`reputationTermsMultiplier`) | source-verified |
| Suggestion | `status.requests[].suggestion` with `enablingTool` | same | low confidence (<0.6) → `seek_second_opinion`; otherwise a draw over `CONFIDENT_CONSULT_SUGGESTIONS`; conflicted crop treat/change_plan → `seek_second_opinion`; accountant overrides from grounded cash-flow quality | stored on the record | same | `CONSULT_SUGGESTION_IDS` invariant | alert message `advises <suggestion>` | n/a | `engine/consultation.ts:632-641, 644-700`; `consultEnablingTool :1186-1199` | source-verified |
| No truth disclosure | status/alert fields only | same | reply uses only the seed draw, `SPECIALISTS`, brief quality, ledger report and tax election; no farm-state truth field is copied | n/a | n/a | no hidden-truth field exists in `ConsultationRecord` | `conflictNoted` discloses the discount instead of hiding it | n/a | `engine/consultation.ts:213-261, 614-711`; `engine/info-network.ts:51-143` | source-verified |
| Accountant deliverables | `status.requests[].deliverable` / `taxDeliverables` | same | `ConsultDeliverableKind = cash_flow_projection \| tax_election \| tax_return_filing`; quality gates `MIN_PROJECTION_QUALITY` | once-keyed document keys appended to `programsState.applications` | same Night step | invariant validates kind, key prefix and basis day (`invariants-extra.ts:1616-1625`) | published in status | no NAV bucket; the lender document key is a gate input | `engine/consultation.ts:194-211, 642-693, 719-748` | source-verified |
| Freshness stamp | `expiresYearIndex`/`expiresDay` | same | `expiry = addInfoDays(arrival, STALE_ADVICE_DAYS=90)` at booking; `consultationIsFresh` uses `infoNotExpired` | stored on the record | n/a | invariant checks expiry ≥ arrival and in-year day | `expiresDay` in alert; `replyState:'expired'` for stale union-rep advice | stale reply fails closed in both gates | `engine/consultation.ts:498, 1207-1224, 1501-1519`; `engine/info-state.ts#infoNotExpired` | source-verified |

## Trace details

1. **Isolated stream.** The reply draw uses stream name `'consult.reliability'` with day and id
   as components (`consultation.ts:614-620`), separate from advice, market and weather streams —
   the same seed cannot be replayed through another subsystem to predict the reply.
2. **Bounded answer.** `CONSULT_SUGGESTIONS` has five values; `CONFIDENT_CONSULT_SUGGESTIONS`
   narrows confident answers to four; confidence is clamped to 0.3..1. Nothing returns an
   arbitrary string or a numeric farm quote.
3. **Conflict is disclosed, not vetoed.** `conflictNoted` is stamped from `SPECIALISTS[id].conflict`
   (`:705`); a conflicted crop consultant's treat/change_plan is downgraded to `seek_second_opinion`
   (`:694-700`), and the alert says `(conflict disclosed)` (`:1492`).
4. **Due-day semantics.** `requestConsultation` resolves the arrival date with `addInfoDays` and
   refuses a booking whose reply would be in `yearIndex > clock.yearIndex` (`:478-494`), so in the
   single 365-day horizon no reply is stranded past the run. Night processes replies when
   `now >= arrival` (`:606-611`).
5. **Observability.** `consultationAlerts` is spread into `buildObservation` at
   `engine/observe-views.ts:5061`; `CONSULT_REPLY_READY` is a registered enabling-tool reference
   (`observe-alerts.ts:4501` → `manage_consultation`).
6. **Nothing to forge.** The tool schema has no `confidence`/`suggestion` property and the handler
   never reads one; a caller can only book, read, cancel or resolve — see stage 3 for the one
   trust-boundary gap in resolution.

## Not established

- Runtime replay of the `consult.reliability` stream, which would require a dispatcher probe.
- Whether the published accuracy/bias bands actually correlate with farm outcomes — the prompt
  forbids treating hidden truth as a target, so no correlation claim is made.
