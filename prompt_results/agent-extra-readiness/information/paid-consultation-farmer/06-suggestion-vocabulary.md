# Stage 6 — Suggestion vocabulary

Question: are reply suggestions drawn from a closed vocabulary, with no free-form hidden truth?

## What works

- `CONSULT_SUGGESTIONS = ['investigate','treat','change_plan','seek_second_opinion','no_action']` is the closed vocabulary; `CONFIDENT_CONSULT_SUGGESTIONS` is the subset a confident reply indexes (source-verified, lines 171–182).
- The reply carries only `confidence`, `suggestion`, optional `conflictNoted`, optional `deliverable`/`taxDeliverables` and a derived `contractReview`; no hidden farm value is included (lines ~700–710).
- Low confidence forces `seek_second_opinion`; a conflicted crop reply that would say treat/change_plan is overridden to `seek_second_opinion`.

## What is broken or missing

- The suggestion is a deterministic function of the same `draw` used for confidence (`actionDraw = draw - biasShift`). Since accuracy, bias and briefQuality are persisted/published, an agent can recompute the suggestion from the published confidence, so the field is redundant rather than informative (F3).

## Evidence

- Source-verified: `consultation.ts` lines 171–182, 615–710.
