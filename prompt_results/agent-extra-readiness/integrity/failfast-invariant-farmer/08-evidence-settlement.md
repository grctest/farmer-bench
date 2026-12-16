# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the hub gates every mutation, or is the hub cosmetic?

## What works

- Every gate decision is deterministic and recorded in envelopes/errors, so a fixed-seed run can be replayed and any rejection reproduced. Unit suites under `tests/unit/engine/state*` and property suites for canonical shape exercise the hub.
- The hub is not cosmetic: it is on the commit path of every tool call and every persisted read.

## What is broken or missing

- No committed counterfactual artefact shows a deliberately corrupted state being rejected at each boundary; the evidence is test-level (committed-artifact coverage via `lat.md/testing.md#Determinism and parallelism` spec family, not a scored artefact).
- No probe was executed in this audit.

## Evidence

- Source-verified gates; committed-artifact test specifications.
