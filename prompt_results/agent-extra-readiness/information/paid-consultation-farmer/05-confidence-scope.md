# Stage 5 — Confidence scope

Replies are scoped to the specialist's domain and confidence is bounded/noisy. **Works.** [source-verified] [runtime-probed]

- Scope: topic must be in `CONSULT_TOPICS` and in `SPECIALIST_TOPICS[specialistId]`, otherwise `VALIDATION_ERROR` with `reason: 'topic outside specialist scope'` (`src/farmbench/engine/consultation.ts:311-326`); probe `SPECIALIST_TOPICS.vet = ['health']`. [runtime-probed]
- Confidence: `skill = specialist.accuracy * request.briefQuality`; `confidence = clamp((skill - bias + (draw-0.5)*0.2) * terms, 0.3..1)` — an accuracy-bounded, noisy value, not omniscience (`consultation.ts:544-554`).
- Conflicted specialists disclose `conflictNoted: true`; the accountant's finance reply produces a state-derived deliverable with quality from real ledger/election state (`:565-590`). [source-verified]

Verdict: scoped, bounded, not omniscient.
