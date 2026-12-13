# Stage 3 - Acre removal

Does `croppingAcresForLandEnterprise` fully commit fields so agronomy skips crop
development?

- Probe command (intended): `bun run farmbench smoke --seed 1`, enroll 40 of a 160-acre
  field in an easement on day 100, then plant the field and read the stand acres and
  `get_land_enterprise_status`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/land-enterprises.ts#croppingAcresForLandEnterprise` :38-44,
  `#croppingAcresZoneIds` :46-59.
- `src/farmbench/engine/agronomy.ts:83-84, :1205-1225, :2061`.
- `src/farmbench/engine/zone-fanout.ts:16-17, :45, :67`.
- `src/farmbench/tools/registry-work-order-planting.ts:620-635`.
- `src/farmbench/engine/animal-enterprises.ts:321`; `perennial-blocks.ts:428`.

## Verdict: works with a partial-enrollment gap

Works:

- `croppingAcresForLandEnterprise` is `max(0, acres - enrolledAcres)` and has live callers
  in agronomy (acreage ratio at :1212, fully-committed check at :1221-1222, zone id list
  at :2061) and zone fanout (:45, :67), so an enrolled acreage really shrinks crop
  development and the zoned area.
- A fully enrolled field sets `enterpriseUse`, and planting/hire are refused with an
  `enterpriseUse` reason (`registry-work-order-planting.ts:624-632`;
  `machinery/hire-contractor.ts:286-293`).

Gap:

- A **partial** enrollment only sets `enrolledAcres`; `enterpriseUse` stays undefined
  (`land-enterprises.ts:247-263`). Planting checks only `enterpriseUse`, so an agent can
  plant the whole field and then enroll part of it (or enroll part mid-season) and collect
  the easement payment while the planted stand still yields. Agronomy scales development
  afterwards, but the already-committed stand is not removed, and no tool reports the
  conflict.

Fix: block enrollment (or crop planting) when the field has a live stand, and gate
planting on `croppingAcresForLandEnterprise(field) > 0` rather than `enterpriseUse`.

Findings: F67-04.
