# 05 — Booking, lead time and capacity

**Stage result: Fully functional** (source-verified; no runtime probe).

`requestConsultation` creates exactly one trackable record with a unique id, an exact arrival day six days out, hard annual caps and two idempotency mechanisms (explicit `requestKey` and a 90-day identical-brief window). Duplicate requests cannot double-book or double-bill, and the reply becomes ready on the sixth day, not before.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| One trackable record | one `ConsultationRecord` appended; returned `data.id` is the record id | source-verified | `src/farmbench/engine/consultation.ts:543` |
| Exact lead time | `addInfoDays(clock, 6)`; `arrivalDay` returned in the tool result | source-verified | `src/farmbench/engine/consultation.ts:509`; `src/farmbench/engine/info-state.ts:325` |
| Readiness on day 6, not sooner | resolver checks `now >= arrival` where `now = yearIndex*365 + day`; return at request+6 | source-verified | `src/farmbench/engine/consultation.ts:644` |
| Unique IDs | `CONSULT-<year>-<day>-<n>` with a collision-avoid loop over retained ids | source-verified | `src/farmbench/engine/consultation.ts:539` |
| Explicit idempotency | any existing record with the same `requestKey` rejects with `DUPLICATE_CONSULT` | source-verified | `src/farmbench/engine/consultation.ts:445` |
| Implicit idempotency | identical specialist+topic+trimmed brief within 90 days rejects with `DUPLICATE_CONSULT` | source-verified | `src/farmbench/engine/consultation.ts:455` |
| Caps | 24 retained requests total and 6 lawyer requests per farm year (`RECORD_CAP_EXCEEDED`) | source-verified | `src/farmbench/engine/consultation.ts:103`, `:109`, `:480`, `:486` |
| Integer day arithmetic | uses the shared 365-day `infoDate`/`addInfoDays` algebra; no floats | source-verified | `src/farmbench/engine/info-state.ts:325` |
| No capacity/labour reservation | no work order, no scheduler capacity, no operator hours consumed | source-verified | `src/farmbench/engine/consultation.ts:375` |
| Cancel/duplicate non-destructive | rejection paths return the exact input state object | source-verified | `src/farmbench/engine/consultation.ts:445`, `:455` |

## Complete trace

- **Exposed:** `manage_consultation action=request` (`specialistId`, `topic`, `brief`, `requestKey|key`) or `request_consultation`.
- **Reachable:** M/A/E, cash ≥ 30,000 after any vet/nutritionist multiplier (the lawyer has no multiplier), brief 12–4000 chars, under the year caps.
- **Executed:** `requestConsultation` validates, prunes only resolved records when at the cap, assigns the id, builds the record, then `postLedgerEntry` debits `professional_fees` and credits `cash`.
- **Engine mutation:** `withConsultations` stores the new array; `finance.cashCents = accountBalanceCents(ledger, 'cash')`.
- **Scheduler/Night caller:** `advanceConsultationNight` resolves on the Night phase of day 6; there is no separate scheduler resource.
- **Persisted state and invariants:** `assertConsultationState` enforces `MAX_CONSULTATIONS`, unique ids, per-year-per-specialist cap, catalog-exact fee for the lawyer, brief bounds, valid dates and verdict vocabulary.
- **Observation/alert:** pending alert `consult:<id>` reports `arrivalDay`, `briefQuality`, `costCents`, budget usage; `status` mirrors these fields.
- **Ledger/NAV:** exactly one posting at booking; cash falls by 30,000; NAV via `state.finance.cashCents`.

## Verdict

Booking, timing, uniqueness, caps and idempotency are all present and correct. **Fully functional.**
