# Stage 2 — Prompt view

Question: does `applyObservability` change only the prompt view and leave canonical state untouched?

## What works

- The function builds new objects with spreads/maps/filters for `noisy`, `delayed` and `missing` and returns them; nothing writes into `observation` or any session field (source-verified, lines 185–275).
- Live callers are `src/farmbench/providers/prompt.ts` (line 540, prompt assembly) and `src/farmbench/runner/dispatcher-transcript.ts` (line 91, `get_observation` results). Neither writes the projected value back into state.
- The transform is deterministic: `unitDraw` hashes a string key through `canonicalHash`, so the same observation/level/seed gives the same noise.

## What is broken or missing

- `reportKey = canonicalHash(observabilityReportKey({level, seed}))` and `seed` is the raw run seed (`session.run.seed`). A canonical hash of an unsalted, possibly low-entropy seed is a verifiable guess, not a safe commitment (F1).

## Evidence

- Source-verified: `observability.ts` lines 185–280; `prompt.ts` line 540; `dispatcher-transcript.ts` line 91.
