# Stage 7 — Profit

**Current state: benchmark profitable; tenant-specific band still absent.**

The v3 "no profitable lease-only year / no floor" blocker is only PARTIAL at benchmark level: `docs/reference/scripted-year-baseline.json:16-44` is 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707/+1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold; `scripts/check-reference-year.ts:40-55` fails closed when a flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks.

**Caveat.** That baseline is the whole-farm scripted driver, not a lease-only band; the `tenant_farmer` driver remains a read-only coverage probe (`src/farmbench/runner/lifecycle-drivers.ts`). So a 40-acre lease-only profit figure is not separately published or re-probed in v4. No arbitrary rent/yield constant was introduced. Source/artifact-verified, runtime not re-probed.
