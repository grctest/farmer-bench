# Stage 6 — Suggestion vocabulary

**Question:** are reply suggestions drawn from a closed vocabulary, with no free-form hidden truth?

**Source-verified — yes.** `src/farmbench/engine/consultation.ts#CONSULT_SUGGESTIONS` (lines 165-171) is a closed five-value tuple: `investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`. `#CONFIDENT_CONSULT_SUGGESTIONS` (lines 180-185) is a subset of four concrete actions. `advanceConsultationNight` chooses by `index = floor(actionDraw × CONFIDENT_CONSULT_SUGGESTIONS.length)` on the seeded `consult.reliability` draw, with low confidence mapped to `seek_second_opinion` (lines 558-564); a conflicted specialist's published bias shifts `actionDraw` toward treatment but does not change the vocabulary.

The agent-supplied `brief` is stored trimmed to 500 characters and used only for `briefQuality` and duplicate detection — it is never echoed as a reply or used as a settlement value. The module header (lines 1-6) and the settlement code confirm the reply is a noisy, bounded suggestion "never hidden farm truth". `contractReviewVerdict` and the accountant deliverable are derived from state and published confidence, not caller text.

**Verdict:** functional. No finding.
