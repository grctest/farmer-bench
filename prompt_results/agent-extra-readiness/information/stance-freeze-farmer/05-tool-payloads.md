# Stage 5 — Tool payloads

Question: are tool results byte-identical across stances for the same seed and actions?

## What works

- The dispatcher never reads a stance: `src/farmbench/runner/dispatcher.ts` has no stance in its session options or guards; the idempotency key is a hash of tool name, arguments, phase and round (source-verified).
- The observability projection (`src/farmbench/runner/observability.ts`) keys on level and seed only, not stance.
- Prompt-only stance means the tool payload for a given `(state, args)` is stance-independent.

## What is broken or missing

- Nothing; no stance-dependent value exists outside the prompt line and the fairness label.

## Evidence

- Source-verified: dispatcher guards and idempotency; `observability.ts`.
