# Stage 1 - Orientation

Does status expose the two published bands, committed acres and the day-90 and day-120
duties?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then
  `get_land_enterprise_status`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (read-only path; source-only audit).

## Source symbols inspected

- `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` :63-82,
  `#publishedLandEnterpriseBands` :85-107, `#landEnterpriseStatusView` :697-724,
  `#landEnterpriseAlerts` :610-647.
- `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`
  :19-140 - `get_land_enterprise_status` :124-138.
- `src/farmbench/engine/observe-views.ts:4423` - alerts folded into the observation.

## Verdict: works

- The status returns `bands` for both `conservation_easement` (6,500c/ac, restricts
  cropping, `gov_payments`, duty day 120, payment day 30) and `hunting_lease`
  (2,500c/ac, no cropping restriction, `other_income`, duty day 90, payment day 60),
  with the published 0.2 clawback share.
- Active `enrollments` carry their fields, acres, annual payment, expiry year and each
  duty with `dueDay`, `acknowledgedDay` or `breached`.
- `enrolledAcresByField` shows enrolled versus croppable acres.
- Duty alerts carry `enablingTool: 'honour_land_enterprise_duty'` until resolved, so the
  day-90 hunting safety duty and day-120 easement stewardship duty are visible to the
  agent.

No defect found in this stage.

Findings: none.
