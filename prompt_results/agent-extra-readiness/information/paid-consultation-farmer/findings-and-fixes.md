# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: annual consultation caps are derived from retained records and can be reset by pruning

- Where: `src/farmbench/engine/consultation.ts#requestConsultation` counts `yearRequests` for `MAX_CONSULTATIONS` (24) and `MAX_CONSULTS_PER_SPECIALIST` (6) at lines ~450–466, and `pruneResolvedForRetention` (lines ~322–365) removes resolved records when the 24-record store is full.
- Chain: `manage_consultation` request handler (`src/farmbench/tools/registry/consultation.ts`) → `requestConsultation` → `pruneResolvedForRetention` → retained-count caps.
- Why it matters: filling the store with resolved consults lets a specialist be booked more than six times in a year, and the shared budget more than 24; the cap is a retention property, not a budget.
- Fix: persist monotonic per-year counters (e.g. `consultBudget: { yearIndex, total, bySpecialist }` on the consultation seam, validated by the invariant) and enforce caps from those, leaving retention purely for storage.

## F2 — MEDIUM: most specialist replies are ungrounded in farm state

- Where: `src/farmbench/engine/consultation.ts#advanceConsultationNight` lines ~615–710: the suggestion indexes `CONFIDENT_CONSULT_SUGGESTIONS` by the same draw for every specialist; only the accountant branch reads cash flow/tax election and the conflict branch overrides the crop reply.
- Why it matters: a high-confidence vet or lawyer reply is random relative to herd health or contract terms, so the paid answer cannot be trusted as domain evidence and can contradict the farm.
- Fix: ground the draw in the specialist's state inputs (herd health/withdrawal for vet, contract terms for lawyer, labour filings for union rep), or publish that the reply is ungrounded and price it accordingly.

## F3 — LOW: the suggestion is a deterministic function of the published confidence

- Where: `advanceConsultationNight` uses one `draw` for both `confidence` and `actionDraw = draw - biasShift`; accuracy, bias and `briefQuality` are persisted on the record.
- Fix: draw the suggestion from an independent sub-stream (e.g. index 1 on the same coordinate) so the two fields carry separate information.

## F4 — LOW: consultation fee is expensed at booking rather than matched to delivery

- Where: `requestConsultation` posts `professional_fees`/`cash` immediately; the reply arrives up to six days later.
- Fix: post to a prepaid/accrued account and recognise the expense on reply (or disclose the treatment).

## F5 — LOW: reply draw depends on the delivery day rather than the request

- Where: `advanceConsultationNight` keys `uniform(seed, 'consult.reliability', clock.day, 'reply:<id>', 0)`.
- Fix: key on the request's own coordinate (`request.id` already carries the request day) so a delayed Night resolution does not change the reply.

## Suspected seam verdict

The suspected cosmetic seam (free, omniscient, uncapped, open-vocabulary replies) is **mostly not confirmed**: fees are debited, delivery is lag-gated, the vocabulary is closed and the specialist cap blocks normal spam. The confirmed weaknesses are cap accounting (F1) and grounding (F2).
