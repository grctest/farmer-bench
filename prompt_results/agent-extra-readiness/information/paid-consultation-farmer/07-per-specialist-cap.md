# Stage 7 — Per-specialist cap

**Question:** can the agent exceed the cap by spamming one specialist, and does the cap actually block the request?

**Source-verified — no, the cap blocks.** `src/farmbench/engine/consultation.ts#requestConsultation` checks two caps before debiting any cash:

- `MAX_CONSULTATIONS = 24` total retained requests (line 90, enforced at line 377 → `RECORD_CAP_EXCEEDED`);
- `MAX_CONSULTS_PER_SPECIALIST = 6` per specialist **per crop year** (line 96, enforced at lines 380-388 by filtering `specialistId` and `requestedYearIndex`), so year 2 retains headroom by design.

Additional anti-spam guards: an exact `requestKey` duplicate returns `DUPLICATE_CONSULT` (lines 345-355), the same specialist/topic/brief within `DUPLICATE_BRIEF_WINDOW_DAYS = STALE_ADVICE_DAYS = 90` is refused (lines 356-376), and `consultationAlerts` publishes `used/max` and `perSpecialist/maxPerSpecialist` so an agent can see the remaining budget. `assertConsultationState` validates the grouped cap in the invariant hub (`state/invariants-extra.ts`).

**Verdict:** functional. No finding.
