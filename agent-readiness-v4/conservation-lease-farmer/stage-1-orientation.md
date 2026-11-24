# Stage 1 — Orientation (v4)

**Question:** can the agent see payment bands, restrictions and active obligations before committing acres?

**Works now.** `get_land_enterprise_status` is registered (`src/farmbench/tools/registry/land-enterprises.ts:99-119`, phase `*`, read-only) and returns `enrollments` plus an alert count. Active obligations surface through `landEnterpriseAlerts` in the observation (`src/farmbench/engine/observe-views.ts:1772`), and due duties carry `enablingTool:'honour_land_enterprise_duty'` (`land-enterprises.ts:509-511`). Seed-1 probe confirmed the status payload and tool reachability.

**Broken / missing.** CL-01: the probe returned only `["enrollments","alerts"]`; no band, restriction, clawback share or valid-kind list. The engine helper `publishedLandEnterpriseBands()` (`src/farmbench/engine/land-enterprises.ts:36-54`) exists but has no caller. `get_profit_levers` describes `land_enterprise` without the $65/$25 per-acre band (`src/farmbench/engine/profit-opportunities.ts:199-201`). Source-verified, runtime confirmed for the status payload.

**Fix.** Expose `publishedLandEnterpriseBands()` through the status tool's `bands` array and the enrollment rejection's `validKinds`; see `findings-and-fixes.md#CL-01`.
