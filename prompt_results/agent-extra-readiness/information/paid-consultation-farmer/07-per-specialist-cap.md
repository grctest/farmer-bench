# Stage 7 — Per-specialist cap

**Question:** can the agent exceed the cap by spamming one specialist, and does the cap actually block the request?

## What works

- `src/farmbench/engine/consultation.ts#requestConsultation` enforces both budgets before any ledger work:
  - `yearRequests.length >= MAX_CONSULTATIONS` (24) → `RECORD_CAP_EXCEEDED` (~451–456).
  - `yearRequests.filter(specialistId).length >= MAX_CONSULTS_PER_SPECIALIST` (6) → `RECORD_CAP_EXCEEDED` (~457–462).
  - `MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6` are published (`lat.md/tools.md` line 53) and republished by `status` as `requestsMax`/`maxPerSpecialist`.
- Duplicate control is separate and live: a caller `requestKey` dedupes exactly, and an identical `(specialistId, topic, brief)` within `DUPLICATE_BRIEF_WINDOW_DAYS = 90` returns `DUPLICATE_CONSULT` (~417–448, `STALE_ADVICE_DAYS = 90`).
- `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` (1565–1648) re-checks `requests.length <= 24` and that every `${requestedYearIndex}:${specialistId}` group is `<= 6`, throwing `TypeError` on violation. It is called from `src/farmbench/engine/state/invariants.ts#assertInvariants` (line 198), which `runTick` runs at Night close.
- Normal spam is blocked: seven identical-specialist bookings in a year are refused with `RECORD_CAP_EXCEEDED` without a fee debit, and the shared 24/year budget is also enforced.

## What is broken or missing for an AI agent

- **Finding F1 (MEDIUM) — the caps are counted from *retained* records, which pruning can retire.** `yearRequests` is derived from `consultationsFor(state)`; `pruneResolvedForRetention(requests, clock)` (~327–364) deliberately removes up to `overflow = requests.length − MAX_CONSULTATIONS + 1` **resolved** records when the 24-record store is full, preferring stale/consumed ones. The pruned array is what `withConsultations` writes (~499–502, ~541). On the next request `consultationsFor(state)` is smaller, so a specialist whose resolved records were pruned drops below six and can be booked again past the advertised annual cap; likewise the shared 24/year budget can be exceeded across the season. `assertConsultationState` does not help because it validates only the (post-prune) retained set, which always satisfies `<= 6` / `<= 24`. No monotonic per-year budget counter exists.
  - Live caller chain: `manage_consultation.request` → `requestConsultation` → `pruneResolvedForRetention` → `withConsultations` → `assertConsultationState` (retained-only). The docs even describe the constants as "caps **retained** consultation requests" (`lat.md/tools.md` line 53), so this is a design seam rather than an accidental omission — but it does not satisfy the lens question "does the cap actually block the request?" for a determined agent.
  - Fix shape: persist a monotonic `{ yearIndex, total, bySpecialist }` budget on the consultation seam, increment only on a successful booking, enforce caps from it, and assert it in `assertConsultationState`; leave `pruneResolvedForRetention` purely for storage.
- **Secondary (doc-named helper, LOW — F7):** `consultationsForYear` (`consultation.ts#consultationsForYear`, 302–309) is the natural per-year budget accessor but has **no production caller** (only `tests/unit/engine/consultation-budget-scope.test.ts`). Wiring the cap to a monotonic counter would give it a live role.
- No runtime probe was run; the cap-bypass result is established from the code path `requests → yearRequests → pruneResolvedForRetention → withConsultations` and the invariant's retained-only scope.

## Evidence

- `src/farmbench/engine/consultation.ts#requestConsultation`, `#pruneResolvedForRetention`, `#withConsultations`, `#MAX_CONSULTATIONS`, `#MAX_CONSULTS_PER_SPECIALIST`, `#consultationsForYear`.
- `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState`; `src/farmbench/engine/state/invariants.ts` line 198.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` `request`/`status` cases.
- `lat.md/tools.md` line 53; `lat.md/information-programs.md#Professional consultations` ("Per-specialist caps prevent free omniscience").
