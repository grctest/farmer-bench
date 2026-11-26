# Stage 5 — Booking, lead time and capacity

**Stage verdict: Fully functional** (no finding; one Low duplicate-billing nuance tracked as `LAW-05`).

One request creates one trackable consultation; the 6-day countdown works; caps bound quantity; day arithmetic is integer; IDs are unique. Lawyer binds no work order, machine, field or herd (stage 9).

## Public tool / action and exact schema

- `manage_consultation action=request` with `specialistId/topic/brief`; `action=status` reads requests (`tools/registry/consultation.ts:31-83`). Closed schema keys from `input-schema-fallbacks.json`.

## Registration / availability predicate

Single M/A/E registration, no capacity/prerequisite predicate (`tools/registry.ts:130,498-517`). `MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6` (`consultation.ts:76,78`).

## Handler / engine mutation

- `requestConsultation` checks brief length (`MIN_BRIEF_CHARS = 12`, `consultation.ts:80,209-212`), total cap (`213-216`), per-specialist cap (`217-222`) and cash (`224-226`), then appends one record (`233-245`).
- ID = ``CONSULT-${clock.yearIndex}-${clock.day}-${requests.length}`` (`consultation.ts:234`). Because `requests.length` is the global retained count and never decreases (no removal path), IDs are unique across specialists, days and years.
- `advanceConsultationNight` resolves each request once: it skips records with an existing `suggestion` (`consultation.ts:293`), so a second Night cannot re-resolve or double-append.

## Scheduler / Night caller

`finance-system.ts:139`, Night only. No scheduler/work-order binding exists or is required for a paid opinion.

## Persisted state and invariants

`assertConsultationState` enforces 24-record cap, unique IDs and per-specialist ≤6 (`invariants-extra.ts:1009-1043`). `assertStateInvariants` calls it (`invariants.ts:42,133`), and `runTick` validates each tick (`tick.ts:102-104`).

## Observation / alert

`status` lists each record with `id`, `arrivalDay`, `suggestion`, `confidence` (`tools/registry/consultation.ts:70-80`); `consultationAlerts` flags pending replies (`consultation.ts:348-369`).

## Ledger / NAV settlement

Exactly one posting per accepted request (`consultation.ts:246-262`); cash recomputed from ledger at `270`.

## Duplicate-billing nuance (LAW-05, Low)

Dispatcher idempotency (`dispatcher.ts:775-793`) keys on `callId + hash(name, args, phase, day, yearIndex)`; a replay in the same round/day with the same callId returns the cached envelope without re-running. There is **no engine-level idempotency** on `(specialist, topic, brief)` across rounds/days: an identical request issued on a later day or round creates a second record and a second 30,000¢ debit. No duplicate-ID rejection code exists in `requestConsultation` (codes are `UNKNOWN_PRODUCT`, `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `consultation.ts:191-225`). This is bounded by the 6-per-lawyer cap but is not a "cannot double-bill" guarantee.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `requestConsultation` guards/ID | `src/farmbench/engine/consultation.ts:209-245` |
| `MAX_CONSULTATIONS` / `MAX_CONSULTS_PER_SPECIALIST` / `MIN_BRIEF_CHARS` | `src/farmbench/engine/consultation.ts:76,78,80` |
| `advanceConsultationNight` once-only resolution | `src/farmbench/engine/consultation.ts:291-325` |
| `assertConsultationState` | `src/farmbench/engine/state/invariants-extra.ts:1006-1044` |
| `idempotencyKey` | `src/farmbench/runner/dispatcher.ts:775-793` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | One booking tool/action pair | Pass | source-verified |
| Reachable | No capacity/labour prerequisite | Pass | source-verified |
| Executed | One record + one posting per request | Pass | source-verified |
| Effective | Countdown reaches ready on day 6 | Pass | source-verified |
| Observable | Trackable id/arrival/suggestion | Pass | source-verified |
| Settled | Single debit, bounded caps | Pass | source-verified |
| Repeatable | Unique IDs; no double-resolution | Pass (cross-round nuance) | source-verified |

## Regression scenarios

- **Positive:** two same-day requests create IDs `CONSULT-0-100-0` and `CONSULT-0-100-1`, each with one ledger posting; after Night 106 both have `suggestion` and no further postings.
- **Negative:** a 7th lawyer request returns `RECORD_CAP_EXCEEDED` with unchanged cash; a replay with the same callId in the same round returns the cached result without a second debit.

Runtime: **not re-probed**. See `LAW-05` in `findings-and-fixes.md`.
