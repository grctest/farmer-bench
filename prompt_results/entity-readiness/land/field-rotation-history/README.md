# Field history and rotation memory — audit index

Entity: a field's `fieldHistory` and rotation memory (bounded last-four-season
crop record, including per-zone `zoneHistories`).

Fixed evidence setup for every claim: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe was
authorized, so all runtime behaviour is marked **not re-probed**.

## Overall verdict

- **Partially functional** -> **Partially functional** (enhancement pass added
  one Critical invariant collision, NEW-01; the entity's memory itself still
  works on the live paths).
- **Technical support:** the memory store, its bounding, its per-zone mirror,
  the continuous-corn penalty and the legume N credit are wired into real
  harvest paths and invariant-checked. Several advertised rotation helpers are
  not reachable from production, and the computed rotation penalty is not
  observable in `get_field_status`.
- **Economic result:** rotation memory does change harvested yield (continuous
  corn) and nitrogen credit at harvest; the diversity index and planting-time
  quality seed do not reach any economic variable. Not established as
  profitable from one seed; no runtime probe.

## Documents

- [stage-identity-history.md](stage-identity-history.md) — stages 1–2 (identity/discovery, write and bounding)
- [stage-lease.md](stage-lease.md) — stage 3 (lease terms and renewal)
- [stage-soil-condition.md](stage-soil-condition.md) — stages 4–5 (soil quality, trafficability)
- [stage-rotation.md](stage-rotation.md) — stages 6, 9 (rotation memory, rotation-aware planning)
- [stage-zones.md](stage-zones.md) — stage 7 (spatial zones and per-zone truth)
- [stage-drainage.md](stage-drainage.md) — stage 8 (drainage and water interaction)
- [stage-observation.md](stage-observation.md) — stage 10 (observation and alerts)
- [stage-durability.md](stage-durability.md) — stage 11 (durability and invariants)
- [stage-economics.md](stage-economics.md) — stage 12 (profit, invariants, repeatability)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [verification.md](verification.md) — what was and was not verified

## Finding counts

Original header (inaccurate) -> enhanced: Medium 3 · Low 3 -> Critical 1 · High
0 · Medium 4 · Low 2. (The six original findings are F-01/F-02/F-05/F-06 Medium
and F-03/F-04 Low; NEW-01 adds the Critical.)

## Enhancement pass

Re-verification against current `src/farmbench`: confirmed 6, corrected 0,
invalidated 0, superseded 0, needs-runtime 0, new 1 (NEW-01). See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
