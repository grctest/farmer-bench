# Stage 6 — Suggestion vocabulary

**Question:** are reply suggestions drawn from a closed vocabulary, with no free-form hidden truth?

## What works

- `src/farmbench/engine/consultation.ts#CONSULT_SUGGESTIONS` is a closed five-item list: `investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`. Confident replies choose from the closed `CONFIDENT_CONSULT_SUGGESTIONS` subset (`treat`, `change_plan`, `investigate`, `no_action`); low confidence forces `seek_second_opinion` (~637–641). No reply field accepts free-form agent-supplied text as truth: `brief` is caller text, but `suggestion`, `confidence`, `contractReview`, `deliverable` and `secondOpinion` are engine-derived.
- `assertConsultationState` rejects any persisted `suggestion` outside `CONSULT_SUGGESTION_IDS` and any `contractReview` outside `CONTRACT_REVIEW_VERDICTS` (`clear`, `downgraded`, `blocked`). So an out-of-vocabulary reply cannot be committed to state.
- The vocabulary maps to real enabling tools (`consultEnablingTool`): `treat`→`spray_field`, `change_plan`→`record_crop_plan`, `investigate`→`scout_field`, `no_action`→`none`, `seek_second_opinion`→`manage_consultation action=resolve_second_opinion`. Health always routes to `manage_livestock action=call_vet`.
- Conflict disclosure is durable: a conflicted specialist sets `conflictNoted: true` from `SPECIALISTS[id].conflict` at reply time, never from tool args (~705), and the crop conflict hold in `tools/registry/field-work-resistance.ts` (~234–255) blocks spraying until `secondOpinion.cleared === true`.

## What is broken or missing for an AI agent

- **Finding F3 (MEDIUM) — the free second-opinion path always clears the conflict hold.** `consultation.ts#resolveSecondOpinion` (1084–1177), when called without a `secondId`, draws from `adviceSource('extension_bulletin')` — a **zero-cost** source with `accuracy: 0.78`, `bias: 0.02`, `sellsRecommendation: false` (`src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, lines 63–71). Its confidence is `0.78 − 0.02 + (draw−0.5)*0.1 ∈ [0.71, 0.81]`, and `cleared = !source.sellsRecommendation && confidence >= 0.6` — therefore **always true**. The result also reports `costCents: 0`. A conflict-verification hold that the tool description presents as requiring verification is thus cleared for free and with certainty, without a second paid consult. The closed vocabulary is intact, but the `seek_second_opinion` recovery is cosmetic in its default path.
  - Live caller chain: `manage_consultation action=resolve_second_opinion` / `field-work-resistance.ts#...enablingTool` → `registry/consultation.ts#consultationToolEntries` (`resolve_second_opinion` case) → `consultation.ts#resolveSecondOpinion` → `ConsultationRecord.secondOpinion.cleared = true` → `field-work-resistance.ts` conflict hold releases (and `applyNutritionistAdvice` SECOND_OPINION_REQUIRED check clears).
- **Finding F4 (LOW) — suggestion and confidence are not independent signals.** `advanceConsultationNight` derives both `confidence` and `actionDraw = draw − biasShift` from the same `uniform(... 'reply:<id>', 0)` draw (~614–641). The suggestion is therefore a deterministic function of the published confidence (with the conflict bias shift), so the reply carries less independent information than the two fields imply.
- No runtime probe was run; vocabulary closure is established from `CONSULT_SUGGESTIONS` + invariant validation, and the always-clear result from the arithmetic above.

## Evidence

- `src/farmbench/engine/consultation.ts#CONSULT_SUGGESTIONS`, `#CONFIDENT_CONSULT_SUGGESTIONS`, `#advanceConsultationNight`, `#resolveSecondOpinion`, `#consultEnablingTool`, `#CONTRACT_REVIEW_VERDICTS`.
- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (`extension_bulletin`), `#adviceSource`.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` `resolve_second_opinion` case; `src/farmbench/tools/registry/field-work-resistance.ts` lines 234–255.
- `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState`.
- `lat.md/scheduler.md#Contractor service contracts` (documents `resolveSecondOpinion` as the conflict-verification recovery).
