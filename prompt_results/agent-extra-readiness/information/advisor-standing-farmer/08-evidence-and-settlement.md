# Stage 8 — Evidence and settlement

**Question:** does the standing band change cash or state through advice, or is it display-only?

## What works

- In source, standing is published by `get_standing`, and `advisorAdvice` now computes a band/weight qualifier — so the label is live, not absent. **[source-verified]**

## What is broken / missing

- The band is currently display/text-only: no structured weighting field, no decision consumer, no price link (F1/F2/F3). No runtime probe was executed (bun unavailable). Verdict: live disclosure signal, not a settled trust weighting. **[source-verified]**

## How to fix

- Implement F1–F3, then commit a fixed-seed probe that varies standing (via cash/debt/line), asserts `appliedWeighting` changes in `get_advice`, and shows a downstream `get_field_status` or cash delta.
