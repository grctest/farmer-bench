# Stage 6 — Suggestion vocabulary

Suggestions are drawn from a closed vocabulary; no free-form hidden truth is published. **Works.** [source-verified] [runtime-probed]

- `CONSULT_SUGGESTIONS = [investigate, treat, change_plan, seek_second_opinion, no_action]` and `CONFIDENT_CONSULT_SUGGESTIONS` is a subset typed `satisfies readonly ConsultSuggestion[]` (`src/farmbench/engine/consultation.ts:164-185`).
- Resolution selects `seek_second_opinion` for low confidence or an indexed entry from `CONFIDENT_CONSULT_SUGGESTIONS` (`:558-564`); the accountant branch overrides from `no_action`/`change_plan` by cash-flow sign (`:584-589`). Probe vocabulary matches the five values. [runtime-probed]
- Contract replies add a state-derived `contractReviewVerdict` from persisted confidence/suggestion (`:118-128,597-599`) — never a caller-supplied label. [source-verified]

Verdict: closed vocabulary holds.
