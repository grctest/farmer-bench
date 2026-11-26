# Stage 4 — Booking, lead time and capacity

**Stage verdict: Fully functional** — all documented gates are enforced in `requestConsultation` before any charge, and the reply is queued through the Night composer.

## Public tool / action and exact schema

`manage_consultation action=request` with closed schema keys `action, specialistId, specialist_id, topic, subject, brief, question` (stage 1). No `costCents`, `confidence` or `suggestion` argument exists in the provider schema, so caller-forged replies/economics are not expressible.

## Registration / availability predicate

Single entry, M/A/E, no extra predicate (stage 1). The tool is reachable regardless of livestock ownership — a realism gap noted at `VET-05`, not a capacity blocker.

## Handler / engine mutation

`requestConsultation` (`engine/consultation.ts:183-275`) checks, in order:

1. `isSpecialistId` → `UNKNOWN_PRODUCT` (`:190-192`).
2. `topic ∈ CONSULT_TOPICS` → `VALIDATION_ERROR` (`:193-195`).
3. `topic ∈ SPECIALIST_TOPICS[specialistId]` → `VALIDATION_ERROR` with `{field:'topic',reason:'topic outside specialist scope'}` (`:196-208`).
4. `brief.trim().length >= MIN_BRIEF_CHARS` (12) → `VALIDATION_ERROR` (`:209-212`). Alias `question` is read by `stringArgAny` at `tools/registry/consultation.ts:38`.
5. `requests.length >= MAX_CONSULTATIONS` (24) → `RECORD_CAP_EXCEEDED` (`:213-216`).
6. Per-specialist count >= `MAX_CONSULTS_PER_SPECIALIST` (6) → `RECORD_CAP_EXCEEDED` (`:217-222`).
7. `cashCents < costCents` → `INSUFFICIENT_FUNDS` (`:223-226`).

All rejections return `{ok:false, state}` unchanged — **no charge, no record**. On success the 2-day arrival is stored (`:227-245`), 25,000¢ posted (`:246-262`), and cash refreshed from the ledger (`:266-272`).

## Scheduler / Night caller

Reply activation is via `advanceConsultationNight` from `engine/finance-system.ts:139` (stage 3/4). The queued reply is actionable because the `CONSULT_REPLY_READY` notice and status view disclose the resolved suggestion without a further tool call.

## Persisted state and invariants

`assertConsultationState` (`invariants-extra.ts:1006-1044`) enforces both caps and unique IDs; IDs use `CONSULT-${year}-${day}-${requests.length}` (`consultation.ts:234`), which stays unique because records are never pruned.

## Observation / alert

Booking result returns `{id, costCents, specialistId, arrivalDay}` (`tools/registry/consultation.ts:46-57`); pending state via `consultationAlerts`; reply notice as in stage 3.

## Ledger / NAV settlement

Single 25,000¢ `professional_fees` debit at booking; no ledger write on reply. Cash derived from `accountBalanceCents(ledger,'cash')` keeps the next-tick cash invariant.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `MAX_CONSULTATIONS`, `MAX_CONSULTS_PER_SPECIALIST`, `MIN_BRIEF_CHARS` | `src/farmbench/engine/consultation.ts:76`, `78`, `80` |
| `requestConsultation` guard ladder | `src/farmbench/engine/consultation.ts:190-226` |
| `briefQuality` / record id | `src/farmbench/engine/consultation.ts:232` / `234` |
| Request tool handler | `src/farmbench/tools/registry/consultation.ts:31-63` |
| `assertConsultationState` caps | `src/farmbench/engine/state/invariants-extra.ts:1006-1044` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | Schema admits every handler arg and no forged reply/price | Pass | source-verified |
| Reachable | Correct agent can book with ≥12-char brief | Pass | source-verified |
| Executed | Handler guard ladder before charge | Pass | source-verified |
| Effective | Queued reply has Night activation path | Pass | source-verified |
| Observable | `arrivalDay` returned at booking | Pass | source-verified |
| Settled | Charge once, no reply charge | Pass | source-verified |
| Repeatable | Caps reject specifically without charging | Pass | source-verified |

## Regression scenarios

- **Positive:** Two valid `vet` bookings on the same day produce records with distinct ids and two 25,000¢ postings; the 7th vet booking returns `RECORD_CAP_EXCEEDED` with unchanged cash.
- **Negative:** `brief:'short'`, `topic:'crop'`, or `specialistId:'vet', topic:'finance'` each return `VALIDATION_ERROR` with no ledger posting and no consultation record; supplying `question` as the brief alias succeeds identically to `brief`.

Runtime: **not re-probed**.
