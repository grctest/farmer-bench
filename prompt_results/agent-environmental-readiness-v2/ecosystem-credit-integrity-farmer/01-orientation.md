# Stage 1 — Orientation

Question: does the agent see enrolled enterprises, credit balances, verification and NAV treatment?

## What works

- **source-verified** `get_ecosystem_markets` (`src/farmbench/tools/registry/advanced-systems.ts:295`) lists catalog programmes and the persisted `ecosystemMarkets.records` with status, credits issued, acres, term and pending-clawback projections; `ecosystemNavCents` is also exposed per record (line 311).
- **source-verified** `get_nav_breakdown` publishes the `ecosystemCredits` bucket with its basis label, so NAV treatment is visible.
- **source-verified** `get_land_enterprise_status` separately reports conservation-easement/hunting-lease enrollments.

## Gaps

- The status read does not show per-record verification evidence requirements or the next due action (verify / settle / expire) with an enabling tool.
- Credits are shown but the cash already settled vs. still pending is not split.

## Fix

- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`: add
  `nextAction`/`enablingTool`, `settledCents` and `pendingCents` per record.
