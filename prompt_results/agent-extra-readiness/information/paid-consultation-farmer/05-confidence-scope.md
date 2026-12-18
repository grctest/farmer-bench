# Stage 5 — Confidence scope

**Question:** is the reply limited to the specialist's domain rather than omniscient across the farm?

## What works

- **Scope is enforced at booking, not advisory.** `requestConsultation` rejects a `topic` outside `CONSULT_TOPICS` and, separately, outside `SPECIALIST_TOPICS[specialistId]` with `VALIDATION_ERROR` / `reason: 'topic outside specialist scope'` (~383–398). The map is closed: vet→health, agronomist→crop, nutritionist→nutrition, accountant→finance, lawyer→contract, union_rep→labour (`consultation.ts#SPECIALIST_TOPICS`). `consult_union_rep` hard-codes the labour topic.
- A health consult additionally requires real livestock (399–411), so the domain gate is tied to farm state rather than a string alone.
- **Confidence is a bounded, published transform**, not hidden truth: `skill = specialist.accuracy * briefQuality`, `confidence = clamp(0.3, 1, round((skill - specialist.bias + (draw-0.5)*0.2) * terms * 1000)/1000)`, where `terms` is the vet's standing multiplier and `briefQuality ∈ [0.5, 1]` is computed from brief length (`consultation.ts#advanceConsultationNight` ~621–631, `#requestConsultation` ~497). Published accuracy/bias live in `SPECIALISTS` and are republished by `status` and the tool description.
- **No hidden-truth disclosure:** the reply never reads an "answer key". The accountant branch derives `deliverable` / `taxDeliverables` from `state.ledger` and tax election state (`buildCashFlowReport`, `measuredTaxIncomeCents`, `taxElectionState`), which are the farm's own books, not concealed engine truth. Contract and labour replies become `contractReview` / `unionRepLabourAdvice` labels; both are advisory gates (`unionRepLabourBlock`, `contractReviewBlock`) that never set caller-supplied wages or prices.
- `assertConsultationState` rejects out-of-range confidence, out-of-vocabulary suggestions, wrong topic ids and invalid briefs, so a forged scope/confidence cannot enter state unnoticed.

## What is broken or missing for an AI agent

- **Finding F2 (MEDIUM) — most replies are ungrounded in farm state.** In `advanceConsultationNight`, only the accountant branch (~644–693) and the conflicted-crop override (~694–700) consult farm data. Vet (health), lawyer (contract), union rep (labour), nutritionist (nutrition) and non-conflicted agronomist suggestions are drawn from `CONFIDENT_CONSULT_SUGGESTIONS[actionDraw * 4]` using the same reliability draw as confidence — i.e. a high-confidence vet reply is random relative to the actual herd, and a high-confidence lawyer reply is random relative to the actual contract. The paid answer is domain-*scoped* but not domain-*grounded*, so an agent cannot safely treat it as evidence about its own farm. `lat.md/information-programs.md#Professional consultations` claims replies are "noisy, confidence-scored answers" bounded by domain; it does not claim grounding, but the persona's goal (turn a profit using paid advice) expects a scoped reply to be about the scoped subject.
  - Live caller chain: `manage_consultation.request` → `requestConsultation` (topic gate) → Night `createFinanceSystem.run` → `advanceConsultationNight` (suggestion draw) → `consultationAlerts` / `status` → agent.
- **Finding F3 (see Stage 6) — the conflict-verification path is free and always clears**, so a conflict-scoped reply's caution can be discarded without a second scoped, paid opinion.
- No runtime probe was run; scope is established from the two validation checks in `requestConsultation` and the closed `SPECIALIST_TOPICS` map.

## Evidence

- `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS`, `#CONSULT_TOPICS`, `#requestConsultation`, `#advanceConsultationNight`, `#unionRepLabourAdvice`, `#unionRepLabourBlock`, `#contractReviewBlock`.
- `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState`.
- `src/farmbench/tools/registry/labor-payroll.ts` line 51; `src/farmbench/tools/registry/markets.ts` lines 178/775/1034; `src/farmbench/tools/registry/market-channels.ts` line 502.
- `lat.md/information-programs.md#Professional consultations`.
