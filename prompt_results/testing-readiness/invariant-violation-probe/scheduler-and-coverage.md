# Scheduler and coverage

Work orders are the capacity-bounded mutation path; coverage masks are the only persisted record of partial field work. Overall result: **partially functional** because the coverage validator is now strong but the surrounding work-order record validation is not.

Docs: [[scheduler#Work scheduling#Work orders]], [[scheduler#Work scheduling#Coverage and zones]], [[scheduler#Work scheduling#Coverage encoding and zone commits]], [[scheduler#Work scheduling#Scheduling loop]], [[invariants#Invariants#Invariant hub]].

## Work-order record validation

Source: `src/farmbench/engine/state/invariants.ts#assertWorkOrders` (835-964), reached from the hub at 171.

### Enforced

- `status` in `WORK_ORDER_STATUSES` and `operation` in `WORK_ORDER_OPERATIONS` (837-842).
- `lastProgressHours` finite/non-negative (843-848); `progressPct` 0..100 (849-851); `acres > 0` (852-854).
- `active`/`reserved` orders must bind both machine and operator (855-862).
- Operation/effect-kind coupling in both directions for plant, harvest, fertilize/lime, winterise and verify (863-891).
- Planting seed units/population factor, fertilizer product/rate, completed-fertilizer tick, lime tons/hopper loads (892-934).
- Reserved fertilizer across non-terminal orders must not exceed `lb` inventory (937-963).

### Not enforced (`F-04`, medium)

- `fieldId` is never checked against `state.fields`; a work order can point at a vanished field.
- `machineId`/`operatorId` are only checked for uniqueness when the status *holds* the resource (`boundMachineIds`/`boundOperatorIds`, `work-orders.ts:1761-1785`). They are not checked for existence, and a terminal/queued/paused_weather order may retain a stale binding. `WorkOrderState.machineId`/`operatorId` are `string | null` (422-460), and nothing in the hub rejects a non-null id on a status that holds nothing.
- `status`/binding consistency is one-directional: active/reserved must bind, but `complete`/`cancelled`/`failed`/`queued` are not required to be unbound, and paused statuses are not required to keep the machine they still hold.
- `createdTick`, `startedTick`, `lastProgressTick`, `pausedDay`, `pausedYearIndex`, `dueDay`, `dueYearIndex`, `overdueBumps`, `switchHoursPending`, `priority`, `areaRateAcH`, `totalDistanceKm` and `remainingDistanceKm` are unvalidated (no safe-integer, range, clock-ordering or `remaining <= total` rule).
- `zones`, `zoneAcres`, `committedZones`, `zoneProgress` keys and `coverage.cellM`/`dirtyChunks` are not cross-checked against each other or the order acres; the create-time guards live only in `normaliseZoneInput` (`work-orders.ts:665-705`).

A corrupted order with a dangling operator or a completed order still naming a machine passes the hub; downstream readers that use the raw fields (rather than `orderHoldsMachine`/`orderHoldsOperator`) can then disagree with dispatch about occupancy.

## Coverage invariants

Source: `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (1406-1479), reached per order through the hub wrapper (invariants.ts:172-181) and on every advance (`work-orders.ts:1319`).

Guards that fire, with the code returned (`RangeError`):

- `doneAcres` finite, >= 0 and <= `order.acres + 1e-9` (1409-1415).
- `progressPct` must equal `doneAcres / acres * 100` within 1e-6 (1416-1419).
- `doneRuns.length <= WORK_ORDER_MASK_RUN_CAP` (512) (1425-1427).
- Each run: integer `r0/r1/c0/c1`, `r0,c0 >= 0`, non-empty `r1 > r0`, `c1 > c0`, `r1/c1 <= WORK_ORDER_MASK_CELL_CAP` (100 000), run area <= cap, cumulative area <= cap (1431-1455).
- Lexicographic ordering by `(r0, c0)` (1456-1459) and pairwise rectangle-overlap rejection against *all* prior runs (1460-1470) — a narrow run nested in a wide earlier run cannot hide a later overlap.
- Every `zoneProgress` value finite and 0..100 (1474-1478).

This matches [[scheduler#Work scheduling#Coverage encoding and zone commits]] ("checks that runs are sorted and non-overlapping") and is stronger than that prose in two places (run cap, cell-area cap).

### Residual gaps (`F-09`, low)

- `doneAcres` is never cross-checked against the mask implied by `doneRuns`; an order can report full acres with an empty or unrelated run list (the advance path keeps them consistent, the validator does not).
- `coverage.cellM` is not required to be 1/5/10 (the advance path tolerates legacy values by design, `work-orders.ts:1291-1297`), and `dirtyChunks` is unbounded/unvalidated.
- There is no discriminator between legacy permille bands (`c1 <= 100`) and true cell-mask runs, so a mixed list validates.
- `committedZones` entries are not required to name a zone in `zones`, and `zoneProgress` keys are not required to be a subset of `zones`.

## RLE cap fallback

Source: `work-orders.ts:879-914` (caps and note), 1224-1299 (advance path).

- `WORK_ORDER_MASK_CELL_CAP` = 100 000, `WORK_ORDER_MASK_RUN_CAP` = 512.
- `advanceWorkOrder` rasterizes when `coverageGridForOrder` returns a grid, encodes runs, and if `encoded.length > 512` calls `noteMaskFallback` and keeps permille bands (1279-1285). Over-cap cells or unsupported `cellM` also emit the note (1286-1298).
- The note is `WORK_ORDER_MASK_FALLBACK_NOTE` plus order id and reason (900-914). The live scheduler passes an `onNote` sink that pushes an `emit` effect with code `WORK_ORDER_MASK_FALLBACK` (`src/farmbench/engine/scheduler/index.ts:1108-1122`), so the fallback is visible in the effect stream rather than silent. Engine purity is preserved because the sink is caller-supplied.
- Progress math stays acres-exact on both paths (`doneAcres`/`zoneProgress`/`progressPct`, 1210-1219, 1300-1318), so the fallback does not change completion semantics.

## Zone commits

`commitZone` (`work-orders.ts:1372-1384`) refuses an incomplete zone and is idempotent (returns the same reference when already committed). `applyZoneCompletion` checks the commit bit before applying proportional effects (documented in [[scheduler#Work scheduling#Coverage encoding and zone commits]]; zone effect scaling is in `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor`/`#applyProportionalFieldEffect`). The persisted commit list is bounded only indirectly: each zone id comes from the order's own zone plan, but the invariant does not verify that a committed id still exists in that plan (`F-09`).

## Resource bindings

`boundMachineIds`/`boundAttachmentIds`/`boundOperatorIds` (`work-orders.ts:1760-1785`) are the single occupancy authority consumed by `assertUniqueIds`. `orderHoldsMachine` uses `RESOURCE_HOLDING_STATUSES`; `orderHoldsOperator` additionally releases the operator for `paused_weather`/`paused_zone_blocked`. This is consistent with [[scheduler#Work scheduling#Scheduling loop]]; the gap is that the invariant does not require non-holding statuses to have cleared the raw id fields.
