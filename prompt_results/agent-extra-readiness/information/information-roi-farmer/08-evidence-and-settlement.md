# Stage 8 — Evidence and settlement

**Question:** does the fixed-seed A/B show an observable decision and settlement delta, or does paid information remain pure cost?

## What works

- The purchase half of the loop is live in source (Stage 3), and scouting has a real decision consumer (Stage 4). **[source-verified]**

## What is broken / missing

- No A/B evidence exists for this re-run: bun unavailable, no provider authorization, and stale earlier probe artifacts were removed rather than reused. In source, the strip-trial half remains pure cost (F1), and the descriptive view cannot price ROI (F3). Verdict: partially live, ROI unproven. **[source-verified]**

## How to fix

- Commit a fixed-seed A/B script and its JSON output under this folder, with assertions on decision and settlement deltas, so a later audit can label it `[runtime-probed]` instead of relying on source tracing.
