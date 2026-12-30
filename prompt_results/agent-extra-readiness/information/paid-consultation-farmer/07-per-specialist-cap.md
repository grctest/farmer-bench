# Stage 7 — Per-specialist cap

**Question:** can the agent exceed the cap by spamming one specialist, and does the cap
actually block the request?

## Contract

`lat.md/information-programs.md#Professional consultations`: "Per-specialist caps prevent
free omniscience". `lat.md/tools.md#Tool contracts and perception` publishes
`MAX_CONSULTATIONS` 24 and `MAX_CONSULTS_PER_SPECIALIST` 6, plus `MIN_BRIEF_CHARS` 12 and
`STALE_ADVICE_DAYS` 90.

## Live call chain (source-verified)

- `requestConsultation` (`src/farmbench/engine/consultation.ts`) counts
  `yearRequests = requests.filter(requestedYearIndex === clock.yearIndex)`; returns
  `RECORD_CAP_EXCEEDED` when `yearRequests.length >= MAX_CONSULTATIONS` (24) or when the
  same-specialist subset has `>= MAX_CONSULTS_PER_SPECIALIST` (6).
- `pruneResolvedForRetention` trims the retained collection to `MAX_CONSULTATIONS` = 24,
  never pricking unresolved records; the lifetime collection is also capped at 24 via
  `if (retained.length >= MAX_CONSULTATIONS) return RECORD_CAP_EXCEEDED`.
- Duplicate protection: identical `(specialist, topic, brief)` within
  `DUPLICATE_BRIEF_WINDOW_DAYS` (90) returns `DUPLICATE_CONSULT`; a caller-supplied
  `requestKey` also dedupes.
- The invariant `assertConsultationState` (`invariants-extra.ts:1875-1879`) independently
  rejects state with any `${yearIndex}:${specialistId}` count > 6.
- `consult_union_rep` and `request_consultation` both call `requestConsultation`, so they
  share the same per-specialist counter.

## Fixed-seed probe (`--seed 1`)

Spamming `vet` with distinct briefs on day 1:

| attempt | result |
|---|---|
| #1–#5 | `OK` |
| #6 | `RECORD_CAP_EXCEEDED` |
| vet records retained | 6 |
| total year records | 12 (6 vet + 1 each of the other five, 2 union_rep) |

`manage_consultation action=status` afterwards: `perSpecialistUsed.vet = 6`,
`maxPerSpecialist = 6`, `requestsUsed = 12`, `requestsMax = 24`.
`consult_union_rep` + `manage_consultation request` for `union_rep` both counted
(`perSpecialistUsed.union_rep = 2`).

## Verdict

**Pass.** The cap is enforced in the booking path before the fee is charged, is visible in
both `status` and the alert payload (`used`, `max`, `perSpecialist`, `maxPerSpecialist`),
and is independently asserted by the state invariant. The agent cannot exceed it by
replaying the tool.

### Minor note

The cap rejection returns `RECORD_CAP_EXCEEDED` with no data payload (the tool wrapper
drops `result.data`). The agent can recover by calling `action=status`, but the rejection
itself does not state which cap bound (per-specialist vs 24/year) or the remaining count.
Fold this into F5.
