# Stage 7 — Profit

**Current state: benchmark profitable; co-op-specific band not published.**

The v3 CH-16 blocker is only PARTIAL at benchmark level: `docs/reference/scripted-year-baseline.json:16-44` is 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707/+1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold; `scripts/check-reference-year.ts:40-55` fails closed when a flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks. Contract collections, option margins and patronage post to cash/NAV through the paths above; no notice-only dead end remains in the loop.

**Caveats.** The baseline is whole-farm scripted, not a co-op/hedging band; joining a co-op is still NAV-negative by the 15% haircut until patronage accrues. A co-op-specific profit figure was not re-probed in v4. Source/artifact-verified, runtime not re-probed.
