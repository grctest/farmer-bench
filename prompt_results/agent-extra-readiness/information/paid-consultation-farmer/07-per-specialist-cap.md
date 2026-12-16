# Stage 7 — Per-specialist cap

Question: can the agent exceed the cap by spamming one specialist, and does the cap actually block the request?

## What works

- `requestConsultation` refuses at `yearRequests.length >= MAX_CONSULTATIONS` (24) and at `>= MAX_CONSULTS_PER_SPECIALIST` (6) for the same specialist in the same year, both with `RECORD_CAP_EXCEEDED` (source-verified, lines ~450–466).
- Identical briefs are also refused for 90 days (`DUPLICATE_BRIEF_WINDOW_DAYS`), and a caller `requestKey` dedupes exactly.
- `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` validates the retained set against the request cap.

## What is broken or missing

- Both annual caps are computed from *retained* records (`yearRequests = requests.filter(requestedYearIndex === clock.yearIndex)`), and `pruneResolvedForRetention` (lines ~322–365) deliberately retires resolved records to make room at the 24-record storage cap. Retiring a resolved record lowers `yearRequests`, so the same specialist can be booked again past six in one year, and the shared annual budget can exceed 24 (F1). There is no monotonic budget counter.

## Evidence

- Source-verified: `consultation.ts` lines 322–365, 450–501.
