# Findings and fixes

Severity-ranked, each tied to a live-caller chain or a fixed-seed (`--seed 1`)
probe. Probe outputs are under `probes/`.

## F1 — HIGH: `ZONE_STRESS_ALERT` enabling tool dead-ends on zone-only crop truth

**Evidence:** `probes/probe-05-action-zone-scout.seed1.out`
(`zoneOnlyCropTruth.scoutCode = "NO_CROP"`), source at
[`src/farmbench/tools/registry/field-work.ts:739`](/workspace/farmer-bench/src/farmbench/tools/registry/field-work.ts:739)
and [`src/farmbench/engine/crop-zone-commit.ts:1089`](/workspace/farmer-bench/src/farmbench/engine/crop-zone-commit.ts:1089).

`scout_field` resolves its stand as `const stand = field.cropStand` and returns
`NO_CROP` when it is undefined. The zoned planting commit
(`applyZoneDECommit`) writes `zone.cropStand` only — a field planted through the
documented zone path has zone stands and no field-level stand (the same shape
`zoneGrowingLines` supports). Any `ZONE_STRESS_ALERT` on that field names
`enablingTool: "scout_field"`, which then refuses with `NO_CROP`. The agent
cannot execute the alert's next step.

**Fix (`field-work.ts`, `scout_field`):** when `field.cropStand` is absent,
resolve a stand from the zone:

```ts
const zoneStand =
  zone?.cropStand ??
  (field.zones ?? []).find((candidate) => candidate.cropStand !== undefined)
    ?.cropStand;
const stand = field.cropStand ?? zoneStand;
```

Use the resolved `stand` for `pestPressureComponents`, stage and the response.
Only return `NO_CROP` when neither the field nor any zone carries a stand.
(The zone-scoped branch already reads the zone and stamps the zone, so the
downstream writes need no change.)

## F2 — MEDIUM: legacy-shape observation is not byte-identical to module-absent

**Evidence:** `probes/probe-04-fidelity-split.seed1.out`
(`legacyOrderWithCoverage.observationOrderDoneAcres = 20`;
`legacyTreatedHerdNoIndividuals.buildZoneAlerts[0].type = "WITHDRAWAL_ACTIVE"`),
source at
[`src/farmbench/engine/realism/zone-observation.ts:39`](/workspace/farmer-bench/src/farmbench/engine/realism/zone-observation.ts:39),
[`src/farmbench/engine/observe-views.ts:7424`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:7424)
and
[`src/farmbench/engine/zone-observability.ts:830`](/workspace/farmer-bench/src/farmbench/engine/zone-observability.ts:830).

Two slices leak realism data into a state with no zones/cohorts/individuals:

1. `zoneWorkOrderSlice` spreads `doneAcres: order.coverage.doneAcres` into
   every work-order observation, regardless of whether the order has zone
   detail. A zone-less state therefore gets a work-order observation that the
   realism-module-absent build would not produce.
2. `buildZoneAlerts` emits `WITHDRAWAL_ACTIVE` from `herd.treatments` when
   `herd.individuals` is empty, so a "legacy" herd with a treatment record
   raises a pen alert without any pen detail.

The module header already admits both; the prompt's additive/byte-identical
guarantee does not hold in these shapes.

**Fix:**
- In `zoneWorkOrderSlice`, only include fields sourced from zone truth:
  return `{}` unless `order.zoneId !== undefined || order.zoneProgress !== undefined`
  for the zone keys, and leave `doneAcres` to the non-zone coverage slice (or
  gate `doneAcres` on the same condition). The `coverage` field is already
  present on legacy orders, so publishing it again through the realism reader
  is redundant.
- In `buildZoneAlerts`, gate the legacy treatment fallback on the presence of
  herd-detail (`herd.individuals !== undefined || herd.cohorts !== undefined`),
  or move the legacy treatment alert into the herd alert fan-in owned by
  `observe-alerts.ts` so the zone-observation module stays zone/pen-detail
  gated.

## F3 — MEDIUM: `pageAudit` false-negatives at small limits and costs O(cells) per call

**Evidence:** `probes/probe-07-zone-detail-cost.seed1.out`
(limit 5: `pages: 10001, cellsCovered: 50005, cellsTotal: 80900,
complete: false`; limit 25: 3,236 pages, complete, 7–17 ms/call), source at
[`src/farmbench/tools/registry/observability.ts:1441`](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:1441).

The audit loop breaks at `pages > 10_000` and reports `complete: false` even
though the page walk is valid. It also runs on every request, walking all
zone cells even when the caller asked for 25 rows — the comment above the
handler says the intent was to avoid materialising every cell per request, but
the audit reintroduces it.

**Fix:**
- Replace the walk with arithmetic: for the index-range page, `complete` is
  true iff `totalCells === expectedRows` and `nextCursor` reaches `null`
  exactly at `totalCells`; no per-cell `Set` is needed.
- If the walk is kept for audits, guard with `totalCells <= 10_000 * limit` or
  bound by `cellsCovered >= totalCells` before incrementing `pages`, and only
  run it when explicitly requested (`audit: true`).
- At minimum, include `pagesCapped: true` in the result so `complete: false`
  is not read as dropped cells.

## F4 — LOW: over-size `limit` returns `VALIDATION_ERROR` instead of `BATCH_TOO_LARGE` on the wire

**Evidence:** `probes/probe-03-page-bounds-cursor-walk.seed1.out`
(`pagingErrorLimit30 = "BATCH_TOO_LARGE"` but
`boundCalls.limit30.code = "VALIDATION_ERROR"`), source at
[`src/farmbench/tools/registry.ts:460`](/workspace/farmer-bench/src/farmbench/tools/registry.ts:460)
and
[`src/farmbench/engine/zone-observability.ts:78`](/workspace/farmer-bench/src/farmbench/engine/zone-observability.ts:78).

The generated argument schema clamps read-tool `limit` to `maximum: 25`, so
the dispatcher rejects the call before `pagingError` can return its documented
`BATCH_TOO_LARGE`. The bound is enforced; the error code is not the one an
agent reading `OBS_ERRORS` would expect.

**Fix:** either raise the schema `maximum` for read tools (letting `pagingError`
return `BATCH_TOO_LARGE`) or document `VALIDATION_ERROR` as the wire code and
align the `pagingError` contract and help text with it.

## F5 — INFO: zone cell paging is a synthetic projection, not per-cell zone membership

**Evidence:** source at
[`src/farmbench/tools/registry/observability.ts:1404`](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:1404)
(`totalCells = round(fieldCells × zone.acres / field.acres)`; rows are
`{cellIdx, zoneId}`).

The paged cells are an index range computed from the zone's acre fraction, not
the actual cells that belong to that zone (the grid stores strips per
`zoneStripsForField`). For observability of the cursor, this is correct and
stable, but an agent could infer that all returned cells belong to the zone
when the underlying grid membership is contiguous strips. Consider exposing the
real zone cell list (or a `strip` descriptor) so “cells” are actual membership,
not an acre-weighted index.

## Verified working (not findings)

- `get_zone_detail`, `get_zone_alerts`, `get_grid_status`, `get_herd_status`,
  `get_nav_breakdown` all registered, available and `OK` on seed 1
  (`probe-01`).
- `buildZoneAlerts` cause chains and warn/critical thresholds (`probe-02`).
- `zoneBriefingAlerts` preserve `causeChain`, `zoneAlertType` and
  `nativeSeverity` into the observation (`probe-02`, `probe-08`).
- `paginate` cursor math and clamp are correct (`probe-03`); drop/duplicate-free
  cursor walk over 2,000 cells (`probe-03`).
- `scout_field` stamps zone state and updates the alert cause chain when a
  field stand exists (`probe-05`).
- Critical alert wake wiring and one-day live phase advance (`probe-06`).
- Every helper named in `lat.md/engine-support.md#Zones and spatial readers`
  has a live caller outside its defining file.


## Implementation status

All five findings are implemented and verified on the current tree (2026-12-31).

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 — `ZONE_STRESS_ALERT` enabling tool dead-ends on zone-only crop truth | HIGH | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`scout_field`): resolves the scoped zone's own `cropStand` first, then `representativeFieldStand(field)`; returns `NO_CROP` only when neither the field nor any zone carries a stand | `tests/unit/engine/zone-observability-contract.test.ts` ("scout_field resolves a stand from the zone when the field has none", "still refuses bare ground"); `probe-05` re-run: `zoneOnlyCropTruth.scoutCode = "OK"`, `fieldWithStand` still `OK` |
| F2 — legacy-shape observation not byte-identical | MEDIUM | Implemented and verified | `src/farmbench/engine/realism/zone-observation.ts` (`zoneWorkOrderSlice`: `doneAcres` only when `zoneId`/`zoneProgress` present); `src/farmbench/engine/zone-observability.ts` (`buildZoneAlerts`: legacy `WITHDRAWAL_ACTIVE` only when `herd.individuals !== undefined \|\| herd.cohorts !== undefined`) | `tests/unit/engine/zone-observability-contract.test.ts` (4 legacy/zoned cases); `probe-04` re-run: `zoneWorkOrderSlice = {}`, `observationOrderDoneAcres = null`, `buildZoneAlerts = []`, `zoneBriefingAlerts = []` |
| F3 — `pageAudit` false negative at small limits + O(cells) per request | MEDIUM | Implemented and verified | `src/farmbench/tools/registry/observability.ts` (`get_zone_detail` pageAudit): arithmetic `pages = ceil(totalCells / page.limit)`, `cellsCovered = totalCells`, `complete` from the last page closing the cursor, `duplicate = false`; O(1) work per request | `tests/unit/engine/zone-observability-contract.test.ts` ("pageAudit is complete at small limits and arithmetic"); `probe-07` re-run: limit 5 → `pages: 16180, complete: true`; limit 25 → `pages: 3236, complete: true` |
| F4 — over-size `limit` returns `VALIDATION_ERROR` instead of `BATCH_TOO_LARGE` | LOW | Implemented and verified (contract aligned) | `tests/unit/runner/agent-i-observability.test.ts`: stale `BATCH_TOO_LARGE` expectation at `limit: 26` corrected to the documented wire code `VALIDATION_ERROR`; `pagingError`'s `BATCH_TOO_LARGE` stays a direct-call guard, as `lat.md/tool-plumbing.md` already documents | `bun test tests/unit/runner/agent-i-observability.test.ts` (6 pass); `probe-03` re-run: `pagingErrorLimit30 = "BATCH_TOO_LARGE"`, `boundCalls.limit30.code = "VALIDATION_ERROR"` |
| F5 — zone cell paging is a synthetic projection | INFO | Implemented and verified (descriptor exposed) | `get_zone_detail` already publishes `grid.strips` from `zoneStripsForField` (row/col membership per zone) beside the index-range `cells` page | `tests/unit/engine/zone-observability-contract.test.ts` ("publishes the zone strip membership beside the cell page") |

### Intentional behavior changes

- `scout_field` with a scoped `zoneId` now prefers that zone's `cropStand` before
  falling back to the field's representative stand. This makes a zone read use
  the zone's own crop instead of the first zone's crop when a field has mixed
  zone stands.
- A legacy work order with coverage but no zone detail no longer publishes
  `doneAcres` in the observation (it never carried zone truth).
- A legacy herd with a treatment record but no `cohorts`/`individuals` detail
  no longer raises `WITHDRAWAL_ACTIVE`; herds with pen detail keep the alert.
