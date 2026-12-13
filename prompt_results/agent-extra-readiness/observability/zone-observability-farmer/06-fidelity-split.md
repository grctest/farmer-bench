# Stage 6 - Fidelity split

Are the zone slices empty in the legacy shape, and are observations unchanged?

## Contract

`lat.md/spatial-realism.md:3-5` is explicit: *every run uses one realism mode;
there is no standard/realism toggle*. `SPATIAL_DEFAULTS` keeps zones and grid on
(`src/farmbench/engine/run-config.ts:83-96`) and the opening attaches zones
unconditionally (`src/farmbench/engine/scenario.ts:724-745`). The "standard"
case is therefore the **legacy data shape** (a state without zones, cohorts,
individuals or grid), not a runnable mode. The module header
(`src/farmbench/engine/realism/zone-observation.ts:1-9`) makes the same
data-presence claim: empty slices without zone/pen detail, byte-identical
observations with the module present or absent.

## What the source shows (verified)

Data-gated slices behave as claimed:

- `ZONE_COMPLETE` needs `workOrder.zoneProgress` (realism coverage orders only, `work-orders.ts:429-441`);
- `ZONE_STRESS_ALERT` and `FLOWER_CUT_STATUS` iterate `field.zones` (empty in the legacy shape);
- `PEN_HEALTH_ALERT` iterates `herd.cohorts` (empty in the legacy shape);
- `zoneWorkOrderSlice` returns `{}` without zone truth
  (`src/farmbench/engine/realism/zone-observation.ts:26-36`).

The claim fails for the withdrawal slice:

- **ZO-02 (High)** - `WITHDRAWAL_ACTIVE` has a legacy branch that fires on
  `herd.treatments` alone when `individuals.length === 0`
  (`zone-observability.ts:696-711`). A legacy-shape herd with any historical
  treatment record therefore gets a **critical** briefing alert, contradicting
  "empty without zone/pen detail" and changing the observation versus the
  module absent. The branch also never expires because treatment records are
  history, not an active clock.
- **ZO-19 (Info)** - `tests/unit/engine/realism-legacy.test.ts:50-66` asserts
  `field.zones` is undefined and `zoneBriefingAlerts(run.state)` is `[]` for a
  fresh `createRun`. `buildStartingState` now always attaches zones, so the
  first assertion no longer matches the opening contract. This is a stale
  source-level expectation, not a runtime-observed failure (tests were not run;
  see [verification.md](verification.md)).
- **ZO-14 (Low)** - the two zone readers disagree when a precision-grid soil
  test is pending: `get_field_status` suppresses zone rows
  (`observability.ts:546-559`), while `get_zone_detail` still serves
  `field.zones` because `field.zones ?? ...` short-circuits the pending check
  (`:1277-1279,1305`).

## Verdict

**Mostly gated, not fully.** The zone/pen/flower/complete slices are data-gated;
the withdrawal slice is not, and the legacy-shape test no longer matches the
opening. Byte-identity is source-argued only - no fixed-seed comparison was run.
