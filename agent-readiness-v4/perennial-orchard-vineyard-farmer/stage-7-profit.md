# Stage 7 — Profit

**Current state: benchmark profitability fixed; orchard-specific profit still structurally out of reach.**

The v3 "reference loses ~$50k on all seeds" blocker is only **PARTIAL** at benchmark level: `docs/reference/scripted-year-baseline.json:16-44` reports 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707/+1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold; `scripts/check-reference-year.ts:40-55` fails closed when a flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks.

For this persona, however, bearing ages (3–5 y, `src/farmbench/engine/perennial-blocks.ts:26,42,58,74`) still exceed the single scored year (S-01), and establishment costs exceed opening cash (S-02). The status tool correctly reports `paybackBeyondHorizon`, and `get_perennial_profiles.noMonetizationPath` warns before capital is committed, so the deliberate dead end is legible. No arbitrary constant was added to fabricate in-season bearing; that remains a product/external-data decision. Source/artifact-verified, runtime not re-probed.
