# Stage 5 — Booking, lead time and capacity

**Bottom line:** One tracked request per successful call, correct integer day arithmetic, unique IDs and an exact 5-night countdown are real. There is **no consultation-level idempotency or cancellation**, so distinct rounds/callIds each charge another 20,000¢ (bounded only by the per-specialist cap). **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request`; returns `{id, costCents, specialistId, arrivalDay}` | `tools/registry/consultation.ts:31-57` | SV |
| Registration / availability predicate | No capacity/work-order predicate; only generic phase + cash check inside handler | `tools/registry/consultation.ts:19-24`; `engine/consultation.ts:213-226` | SV |
| Handler | Single `requestConsultation` call; `status` reads all requests; no `cancel`/`modify` action in the switch | `tools/registry/consultation.ts:30-86` | SV |
| Engine mutation | Appends one `ConsultationRecord` via `withConsultations`; caps: `MAX_CONSULTATIONS=24`, `MAX_CONSULTS_PER_SPECIALIST=6`; `MIN_BRIEF_CHARS=12`; ID `CONSULT-<yearIndex>-<day>-<requests.length>` | `engine/consultation.ts:75-80,213-222,233-245,263-274` | SV |
| Scheduler / Night caller | `advanceConsultationNight` resolves only due records; skips already resolved; emits one `CONSULT_REPLY_READY` notice per newly-resolved reply | `engine/consultation.ts:291-344`; `engine/finance-system.ts:139` | SV |
| Persisted state + invariants | `arrivalYearIndex/arrivalDay` integers; `assertConsultationState` enforces caps, day range, confidence/suggestion vocabulary | `engine/consultation.ts:227-245`; `engine/state/invariants-extra.ts:~1010-1044` | SV |
| Observation / alert | Pending/ready alerts keyed `consult:<id>`; status lists all records | `engine/consultation.ts:348-369`; `tools/registry/consultation.ts:64-83` | SV |
| Ledger / NAV settlement | Fee posted once per successful call; no second settlement on resolution | `engine/consultation.ts:246-274,282-345` | SV |
| Dispatcher idempotency | `idempotencyKey` is `native:<roundsUsed>:<hash>` (no callId) or `<callId>:<hash>`. Hash = name+args+phase+day+yearIndex. There is **no consultation request key** on the record | `runner/dispatcher.ts:774-793,798-868` | SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Exactly one record appended per successful request | SV | `consultation.ts:263-274` |
| ID unique within a run (monotonic `requests.length`, array never pruned) | SV-arith | `consultation.ts:234`, `consultationsFor` :165-169 |
| Reply at exactly 5th night, not sooner | SV | `consultation.ts:289-297`, `finance-system.ts:139` |
| No application-level consultation idempotency; duplicates across rounds/callIds each charge | SV | `dispatcher.ts:774-793`, `consultation.ts:234,246-262` |
| No cancel action or shared specialist queue | SV | `tools/registry/consultation.ts:30-86`; only caps at `consultation.ts:213-222` |
| Integer arithmetic safe across year rollover | SV | `info-state.ts:196-205` |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Night countdown wired |
| Effective | Pass for record/fee; Fail for service | — |
| Observable/recoverable | Partial | Status/alerts work; no cancel (F-05) |
| Settled/durable | Pass | Single settlement per call |
| Repeatable/economical | Partial | Duplicate bookings possible (F-05) |

Related findings: **F-05**, **F-06**.
