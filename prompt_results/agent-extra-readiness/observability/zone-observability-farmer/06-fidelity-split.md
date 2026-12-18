# Stage 6 - Fidelity split

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## Contract

`lat.md/design-decisions.md#Realism behind data presence` and
`lat.md/state-seams.md#Realism contracts` define the canonical-omission rule:
absent realism seams are omitted from canonical JSON, so legacy hashes stay
frozen. `src/farmbench/engine/realism/zone-observation.ts` header (1-5) claims
"A state without zones, cohorts or a grid gets empty slices, so its
observations are byte-identical with this module present or absent."

## What works

- `zoneWorkOrderSlice` (31-41) spreads each of `zoneId`, `zoneProgress`,
  `doneAcres` only when present, so a legacy order with no zone keys and no
  coverage observation is unchanged.
- `zoneBriefingAlerts` adds no runtime fields to `AlertObservation`; the
  `declare module` block (14-21) is type-only.
- `FieldObservation.zones` is emitted only when `source.zones` exists
  (`observe.ts:4418-4438`), and `HerdDetailView` only carries the detail fields
  its source observation has (`observe-views.ts#herdDetailView`).
- The module reads no RNG and mutates nothing, so it cannot perturb seeded
  draws or state hashes. Grid presence is irrelevant: `buildZoneAlerts` never
  reads grid state.

## What is broken or missing

- **ZO-M6 (Medium): a treated herd without individuals still produces an alert.**
  `buildZoneAlerts`' legacy branch emits `WITHDRAWAL_ACTIVE` whenever
  `(herd.treatments ?? []).length > 0` and `herd.individuals.length === 0`
  (`zone-observability.ts:710-726`). Treatments are core herd state, not
  zone/pen detail, so a legacy-shaped observation gains an alert that would
  not exist with the module absent. The same is true for `doneAcres` when a
  legacy order carries `coverage` but no zones (`zone-observation.ts:31-41`).
- The claim is not covered by a legacy golden hash: the existing "legacy"
  test (`tests/unit/engine/realism-legacy.test.ts`) starts from a normal
  opening that already has zones and an untreated herd, so it only proves the
  empty-alert case.

## Fix

- Either gate the legacy withdrawal alert behind an explicit
  `legacyHerdFallbackEnabled` seam and correct the header claim, or amend the
  contract to say the module may add a herd-level withdrawal alert even
  without pen detail (and add a golden hash with and without the module for a
  treated, individual-less herd).
- Gate `doneAcres` on the presence of `zones` (or rename it as generic
  coverage truth and document it).
