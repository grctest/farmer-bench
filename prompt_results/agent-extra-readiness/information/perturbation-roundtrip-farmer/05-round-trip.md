# Stage 5 — Round trip

Question: at `--seed 1`, do baseline and `renamed` produce identical state transitions?

## What works

- For the same model output, `renamed` differs from `baseline` only in the string `tool` vs `tool_v2`; translation maps it back to the same canonical name and the same args object, so the dispatcher receives identical `(name, args, callId)` and commits identical state (source-verified).
- No perturbed name is persisted: the transcript and envelopes are built from canonical calls/results, and the `_v2` suffix exists only in the prompt text.
- `applyPromptPerturbation` hints are text-only, and `displayAreaFields` (prompt.ts line 627) only rewrites the prompt view.

## What is broken or missing

- Two caveats keep this from being a tested equivalence: the model can behave differently when it sees renamed tools (that is the point of perturbation), and no committed probe compares the two runs (F1, Stage 8).

## Evidence

- Source-verified: translation and dispatch ordering in `session.ts`; prompt-only rewrite in `perturbation.ts`.
