# Stage 6 - Fidelity split

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The realism module is documented and written to be purely additive: "A state
  without zones, cohorts or a grid gets empty slices, so its observations are
  byte-identical with this module present or absent"
  (`src/farmbench/engine/realism/zone-observation.ts`, header lines 1-5).
- `zoneBriefingAlerts` maps `buildZoneAlerts`, which loops over zone-bearing
  collections; a legacy state has no `zones`, `zoneProgress`, cohorts or grid, so
  every loop body is skipped and the result is `[]`.
- The observation spread of an empty array adds nothing (`alerts: [...allAlerts,
  ...]`), and canonical JSON omits nothing that was not there - so the legacy
  observation is unchanged.
- Optional slices elsewhere follow the same rule (`...(seam === undefined ? {}
  : { slice })`, observe.ts:4352-4375).

## What is broken or missing

- Byte-identity is a design claim, not a checked one: there is no test asserting
  equality of the observation with the realism module's alerts present-but-empty
  versus absent. The module is always imported, so "absent" cannot actually be
  expressed at runtime; the test would have to compare a legacy state's
  observation against a pinned fixture.

## Fix

- Add a golden/unit fixture: a legacy-shape state's `buildObservation` output hash equals the pre-realism fixture, so a future non-additive edit fails.
