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
- Mixed-field operations do not skip zones silently **in the booking response**: the skip is headlined in the notice and repeated in `zoneResults`.

## What is not established / defects

- **F-03 (Medium)**: the skip notice is not persisted to `state.notices` or the order, so after the immediate response the agent cannot recover which zones were skipped via `get_notices` / `get_work_orders`.
- **F-01 (High) / F-02 (Medium)**: when *every* zone is ineligible, whole-field plant/harvest still books an order. For plant this consumes seed and settles nothing; for harvest it books an active order for a fallow field. This is the opposite failure mode from a silent skip: an unnecessary booking that can cost the farmer money for zero settlement.
- **F-04 (Medium)**: per-zone GDD/stand state/quality are not readable before acting, so an agent must infer zone readiness from `stage` alone or from a failed booking.
- **Year-scale coverage**: the 365-day seed-1 run was not re-executed live (about 2.41M ms per `realism/bench/bench.json`); the committed full-year seed-1 artifact confirms 1,460 ticks with zones and grid enabled but does not enumerate per-zone settlement outputs. The short probes plus source caller verification cover the zonal path; see [verification.md](verification.md).

## Recommended next checks

- Add the zero-eligible guard (F-01/F-02) and re-run probes 04–05 to confirm no seed consumption or order booking.
- Persist the notice (F-03) and read it back via `get_notices` in a probe.
- Send a full-season seed-1 dispatcher run in an environment where wall-clock allows it to check zone settlement counts across all 365 days.

