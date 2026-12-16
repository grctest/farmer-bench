# Stage 8 — Evidence and settlement

Question: does the named probe show the stance changing fairness evidence only, never tool payloads or settlement?

## What works

- The code structure proves the claim: stance enters only `buildDayPrompt`, and the fairness evidence records it as a label; no dispatcher, engine or scoring module imports `stance.ts` except the scenario library validator and prompt builder (grep over `src/farmbench`).
- Personas are deterministic for a fixed seed and script, so a `--seed 1` repeat is reproducible in principle.

## What is broken or missing

- There is no committed probe artifact that runs the same seed across stances and diffs payloads/hashes; the evidence is structural only (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence` has no stance lens).
- No probe was executed here.

## Evidence

- Source-verified import graph; committed lens registry.
