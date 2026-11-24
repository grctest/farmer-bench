# Stage 7 — Profit

**Current state: profitable at benchmark; diversified-specific result not re-probed.**

The v3 diversified probe reported +5,215,753¢ on seed 1; v4 did not re-run that probe. What is verified is the regenerated reference: `docs/reference/scripted-year-baseline.json:16-44` is 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707/+1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold; `scripts/check-reference-year.ts:40-55` fails closed when a flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records this with bidirectional checks.

The dominance/cap guards are real and the digester is now NAV-positive (+200,000¢). The two residual limits — unaffordable energy capital (DA-4) and the missing fresh observation of diversified levers (DA-9) — are discoverability/economic-data issues, not crashes. Verdict: the diversified loop completes and pays, but a *diversified-pure* profit figure was not re-probed in v4. Source/artifact-verified, runtime not re-probed.
