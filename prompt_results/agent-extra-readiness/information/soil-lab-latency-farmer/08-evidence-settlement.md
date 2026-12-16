# Stage 8 — Evidence and settlement

Question: does the delayed, noisy value reach cash and state rather than instant ground truth?

## What works

- The full path is deterministic and persisted: sampling cost → seeded business-day availability → condition-attenuated composites → once-only Night settlement into soil N → advisory MRTN reads. Replaying a seed reproduces every value.
- The invariant rejects a settlement before availability, so the delay cannot be erased by state edit.

## What is broken or missing

- No committed artifact prices a soil-test nitrate credit (no lens in the 120-lens reference set), so the value chain is code-verified but not measured end to end (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`).
- No probe was executed in this audit.

## Evidence

- Source-verified determinism; committed lens registry.
