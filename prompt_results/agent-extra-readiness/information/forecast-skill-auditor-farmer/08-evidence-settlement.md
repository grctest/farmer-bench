# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show forecast skill actually scored, or is the mechanic cosmetic?

## What works

- Verification is deterministic: weather truth is seeded by `(seed, year, day)` and price truth by recorded closes, so a fixed-seed replay scores the same submissions the same way. The report is exposed in both tool and observation paths.

## What is broken or missing

- No committed artifact records forecast skill or coverage: the 120-lens reference set, golden canary and reference year contain no forecast-submission lens (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`). Skill cannot be compared across models from shipped evidence.
- No full-year probe was executed here.

## Evidence

- Source-verified determinism; committed-artifact lens registry without a forecast seam.
