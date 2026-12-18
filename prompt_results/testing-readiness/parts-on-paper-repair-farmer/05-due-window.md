# Path 5 - Due window

Claim under test: `dueWindowOpen` must gate preventive work rather than allowing
an anytime claim (`lat.md/machinery-labor.md#Shop, parts and preventive maintenance`).

## Source evidence (source-verified)

- `src/farmbench/engine/upkeep.ts#dueWindowOpen(item, day)` returns true only
  inside `[dueStartDay, dueEndDay]` and throws on a non-integer day.
- `src/farmbench/engine/shop.ts#maintenanceDue` lists every machine with its hour
  and distance countdown plus every dated infrastructure inspection, so an
  hour-based service cannot satisfy a dated inspection.
- The tool handlers do not consult the window: `src/farmbench/tools/registry/finance.ts#defer_upkeep`
  books or defers any item on any day, and `complete_upkeep` completes any
  non-done item on any day. `openRepairJob` also accepts a service job whenever
  the machine exists, independent of the window.
- Grep over `src/farmbench` finds `dueWindowOpen` only in `upkeep.ts` and the
  public barrels: no engine or tool caller.

## Observed state changes

None from the gate - it never runs. A service completion resets the service
clocks regardless of the day.

## Rejection codes

`VALIDATION_ERROR`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_INVENTORY` (unrelated to
the window).

## Score effect

The intended "early claim is not free" behavior is not enforced; an agent can
defer or complete any time.

## Verdict

FAIL on wiring (F3): the helper is correct but advisory-only.
