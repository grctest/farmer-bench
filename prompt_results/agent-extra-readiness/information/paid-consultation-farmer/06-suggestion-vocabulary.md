# Stage 6 - Suggestion vocabulary

Verdict: **works**. Suggestions are drawn from a closed vocabulary; no free-form
hidden truth is possible.

## What the stage promises

Reply suggestions come from a closed vocabulary with no free-form hidden truth.

## What the code does

- `CONSULT_SUGGESTIONS` (`src/farmbench/engine/consultation.ts:170-178`):
  investigate, treat, change_plan, seek_second_opinion, no_action.
- `CONFIDENT_CONSULT_SUGGESTIONS` (185-190) is the concrete subset used for the
  confident draw; `ConsultSuggestion` is the union type.
- `advanceConsultationNight` picks `seek_second_opinion` when confidence < 0.6,
  otherwise indexes the confident list by the biased draw (566-575).
- Conflicted crop advice is redirected to `seek_second_opinion` (628-634) and
  the conflict is recorded (`conflictNoted`, 639).
- The accountant branch overrides the suggestion from the projection quality and
  net cash flow, still within the same vocabulary (621-626).

## What works

- The suggestion is always one of the five enum values; there is no string
  interpolation of state into the reply.
- The bias model changes the draw (`actionDraw = draw - biasShift`, 569-570)
  rather than injecting truth.

## Notes

- `consultEnablingTool` maps each suggestion to a tool; `no_action` maps to
  `none` (1112-1134), which is honest (no tool needed).
- Runtime: **not re-probed**.
