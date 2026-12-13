# Findings and fixes - harvest-logistics farmer

All source-verified against current `src/farmbench`. Fixed setup: seed 42,
ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days. Runtime not
re-probed. Counts: Critical 0, High 2, Medium 2, Low 2.

## High

### H33-R1 - Cart assignment is alert-only with caller-authored capacity (V33-01)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/harvest-logistics.ts:80-114`
  (`assignGrainCart`), `:226-241` (`harvestLogisticsAlerts`),
  `src/farmbench/tools/registry/harvest-logistics.ts:26-60`.
- **Why:** `cartId` is an arbitrary string with no machine check and
  `cartCapacityBu` is a caller number; `starvationRisk` is computed from it and
  read only by the alert formatter and the invariant. No scheduler, combine
  throughput, fuel or lot code reads the records, so assigning a cart cannot
  keep a combine fed.
- **Fix:** resolve `cartId` against an owned grain cart in `state.machinery`,
  derive capacity from the machine, and make the scheduler consume the
  assignment (e.g. adjust the harvest order's effective work rate or add a
  haul capacity resource when a cart is bound and free the order otherwise).
- **Positive regression:** a harvest order with a bound 250 bu cart and an
  available truck shows a higher effective throughput than the same order with
  no cart, and the observation reports the starvation estimate from machine
  capacity.
- **Negative regression:** an unknown cart id returns `UNKNOWN_ID` and assigns
  nothing.

### H33-R2 - Straw fate is persisted but consumed by nothing (V33-03)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/harvest-logistics.ts:207-224`
  (`setStrawFate`), `src/farmbench/engine/state/field-state.ts:55`,
  `src/farmbench/engine/observe-views.ts:2854` (display only).
- **Why:** grep over `src/farmbench` shows no residue, nutrient, erosion,
  bale, grazing or sale reader of `field.strawFate`. `bale`, `chop` and `graze`
  behave identically to doing nothing, so the advertised residue/nutrient
  accounting does not exist.
- **Fix:** consume the fate at harvest completion - `bale` exports straw (a
  bale lot or cash) and lowers residue; `chop` returns residue to the field;
  `graze` creates a grazing work order and residue removal - and feed the
  resulting residue into `residueKgHaForHarvest`/erosion.
- **Positive regression:** baling a field yields a straw lot and reduces next
  season's residue and cover credit; chopping keeps residue.
- **Negative regression:** unset fate behaves exactly as today.

## Medium

### H33-R1b - Custom-crew bookings charge cash but never become scheduler capacity, and the labour is charged twice

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/harvest-logistics.ts:149-201` (booking cost),
  `src/farmbench/engine/scheduler/capacity.ts:406-408` (crew from employed
  workers), `src/farmbench/engine/crop-completion.ts:1588-1646` and
  `src/farmbench/engine/crop-zone-commit.ts:711-735` (completion labour).
- **Why:** the crew record gates creation (`registry-work-order-harvest.ts:579-608`)
  but supplies no labour capacity; the farm's own workers execute the cut, and
  the same per-acre hand-harvest labour is posted again at completion with no
  dedup. The persona pays twice for one crew.
- **Fix:** make booked crews a capacity resource in `capacityResourcesForState`
  for their window, and either (a) treat the booking as the prepayment of the
  completion labour and net it out with a once-key, or (b) charge only at
  completion and keep the booking free until used.
- **Positive regression:** a booked crew adds crew hours during its window and
  the completion labour charge is net of the prepaid booking.
- **Negative regression:** an unbooked crew leaves capacity and charges
  unchanged.

## Low

### H33-R1c - Crew records are year-less, so windows collide and gates leak across years

- **Evidence class:** source-verified.
- **Where:** `harvest-logistics.ts:117-204`
  (`CustomCrewBooking` has no `yearIndex`), `registry-work-order-harvest.ts:180-188`
  (`handHarvestCrewCovers` matches day only).
- **Why:** after year rollover the persisted year-1 record both blocks a new
  year-2 booking on the same days (`SLOT_FULL`) and satisfies the year-2 hand
  gate, even though the crew was hired last year.
- **Fix:** stamp `yearIndex` on the booking and require it in both the overlap
  check and the coverage predicate; expire records at year end.
- **Positive regression:** a year-2 booking on the same calendar day succeeds
  and only the year-2 record satisfies the gate.
- **Negative regression:** a same-year overlapping booking still returns
  `SLOT_FULL`.

### H33-R1d - Duplicate cart assignments are accepted for the same order and cart

- **Evidence class:** source-verified.
- **Where:** `harvest-logistics.ts:91-113`.
- **Why:** `uniqueNoticeId` makes the record id unique, but there is no check
  that `(orderId, cartId)` is already assigned, so the agent can stack up to 12
  identical alerts.
- **Fix:** reject an exact `(orderId, cartId)` duplicate with
  `ALREADY_ASSIGNED` (or update in place).
- **Positive regression:** a second identical assignment returns
  `ALREADY_ASSIGNED` and the record count is unchanged.
- **Negative regression:** assigning a second cart to the same order still
  succeeds with a distinct id.
