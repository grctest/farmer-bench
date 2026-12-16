# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The observation publishes `domains` and `capabilities`
  (observe.ts:4366-4367), plus the bounded `opportunities` list (up to 8,
  observe.ts:131, 4337-4351).
- `get_profit_levers` publishes the full validated lever list, optionally
  focused (`src/farmbench/tools/registry/profit-levers.ts`), so the agent is
  not limited to the observation slice.
- Night-rule tools (`set_automation`, `buy_automation`, `service_automation`,
  `get_automation_status`) are registered in the scheduler/advanced domains
  (`lat.md/tool-catalog.md`), and automation status is observable.

## What is broken or missing

- The observation opportunity slice is capped at eight with one persona-critical
  sell slot (observe.ts:134-150, 726-746), so a newly active domain's lever may
  not appear; only the separate tool shows the full list.
- The `capabilities` list omits `bees`/`farm` rows (active-domains.ts:49-107),
  so an agent reading only the observation under-reports active domains.
- Nothing in the observation groups opportunities by active domain.

## Fix

- Add a per-domain opportunity count (or group the slice by domain) and the
  missing capability rows, so orientation matches `activeDomains`.
