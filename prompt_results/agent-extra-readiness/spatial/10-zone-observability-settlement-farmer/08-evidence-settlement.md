# Evidence and settlement

## Question

Does the probe show every planted zone settling exactly once, or do mixed-field operations skip zones silently?

## Evidence chain (seed 1)

`probes/probe-03-plant-advance.seed1.ts` → `probes/probe-04-harvest-settlement.seed1.ts` → `probes/probe-05-empty-eligibility.seed1.ts`:

1. **Plant**: both zones (`Z-01`, `Z-02`) are booked and planted once; stands exist with `standStatus: 'active'`.
2. **Advance**: every live tick advances both planted zones with equal deltas; the direct `advanceAllZones` call leaves a fallow zone untouched.
3. **Harvest**: `harvest_field` settles exactly one lot per zone (`L-F-001-Z-01-corn-Y0`, `L-F-001-Z-02-corn-Y0`) and returns both zones to fallow.
4. **Commit**: the completed harvest order records `committedZones: ['Z-01','Z-02']`; re-committing `Z-01` is a no-op; re-running the DE commit leaves the state hash unchanged; a repeated harvest produces no new lots.
5. **Mixed-field skip**: the booking response lists per-zone outcomes with skip codes and includes `MIXED_FIELD_USE_ZONE_TOOL`; it is not silent at the moment of booking.

## What this establishes

- For a legal plant → advance → harvest loop, each planted zone settles exactly once; there is no observed double-count in lots, `committedZones`, or state.
- Mixed-field operations do not skip zones silently: the skip is headlined in the booking response, repeated in `zoneResults`, and persisted to `state.notices` so later `get_notices` reads recover it.

## Defects found, now fixed and re-verified

- **F-03 (Medium, fixed)**: the skip notice is now persisted to `state.notices` by `zone-fanout.ts#appendMixedFieldNotice` and is readable from `get_notices` (probe-02: `mixedNoticePersistedInState: true`, `mixedNoticeVisibleFromGetNotices: true`).
- **F-01 (High, fixed) / F-02 (Medium, fixed)**: when every zone is ineligible, whole-field plant returns `FIELD_OCCUPIED` without booking or consuming seed, and whole-field harvest returns `ZONE_NOT_MATURE` without booking (probe-05: `booked: null`, `seedBefore = seedAfter`).
- **F-04 (Medium, fixed)**: per-zone stand state, planting day/year, GDD accrued/target and cumulative quality are readable from `get_field_status` zone rows and `get_zone_detail` before acting (probe-01 and `verify-impl` probe).
- **F-05 (Low, fixed)**: `get_field_status` accepts `include_zones` without a schema rejection (probe-01 `includeZonesFlagOk: true`).
- **Year-scale coverage (limitation, unchanged)**: the 365-day seed-1 run was not re-executed live (about 2.41M ms per `realism/bench/bench.json`); the committed full-year seed-1 artifact confirms 1,460 ticks with zones and grid enabled but does not enumerate per-zone settlement outputs. The short probes plus source caller verification cover the zonal path; see [verification.md](verification.md).

## Residual notes

- Re-running `applyZoneDECommit` on an already-harvested (fallow) zone appends an explanatory `ZONE_NOT_MATURE` notice to `state.notices`; it mints no lot and leaves stands unchanged, and the scheduler's `committedZones` bit prevents the live path from re-committing.
- A full-season seed-1 dispatcher run remains the only way to count zone settlements across all 365 days; it was not run because of the ~40 minute wall clock.

