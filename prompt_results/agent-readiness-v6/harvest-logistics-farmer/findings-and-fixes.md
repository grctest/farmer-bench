# Findings and fixes (V33)

Fixed setup: seed 42, current ruleset, `standard diversified farm`, 365 days.
Runtime: not re-probed. Counts: Critical 0, High 2, Medium 3, Low 1.

## High

### H1 (FB33-H1) — Cart starvation is alert-only with no production path

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/harvest-logistics.ts#assignGrainCart`;
  `src/farmbench/engine/harvest-logistics.ts#harvestLogisticsAlerts`.
- Why: `starvationRisk` is computed and persisted but only read by the alert
  filter (`harvest-logistics.ts:227-241`). No scheduler, throughput, or yield
  caller reads carts, so a starved combine is unaffected. A record with no live
  caller is not an implemented loop.
- Exact fix: in `src/farmbench/engine/scheduler/` derive an effective combine
  throughput from assigned cart capacity (e.g. a `cartThroughputFactor` consumed
  by the harvest capacity calc), or remove the starvation claim from the tool.
- Positive regression: a 100 bu cart lowers effective harvest acres/hour in the
  scheduler.
- Negative regression: a 900 bu cart leaves throughput unchanged.
- Re-verified: `starvationRisk` is written at `harvest-logistics.ts:95-104` and
  read only by `harvestLogisticsAlerts` (`:235`) and the 0..1 invariant
  (`invariants-extra.ts:982-983`); no scheduler/throughput/yield caller
  (source-verified).

### H2 (FB33-H2) — Straw fate is recorded but never consumed

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/harvest-logistics.ts#setStrawFate`;
  `FieldState.strawFate` `src/farmbench/engine/state/field-state.ts:55`.
- Why: repo-wide grep shows only the write and an observation echo
  (`src/farmbench/engine/observe-views.ts:2037`). `residueKgHaForHarvest`
  (`src/farmbench/engine/crop-completion.ts`) ignores it, so bale/chop/graze
  cannot change residue, nutrients, erosion or grazing income.
- Exact fix: thread `field.strawFate` into `residueKgHaForHarvest` and nutrient
  return in `src/farmbench/engine/crop-completion.ts`, and create a bale/grazing
  work-order or income caller; otherwise label the action advisory in the
  description.
- Positive regression: `graze` reduces returned residue and credits forage;
  `bale` creates a bale lot.
- Negative regression: `chop` returns the baseline residue.
- Re-verified: `strawFate` is only written (`harvest-logistics.ts:219`),
  echoed (`tools/registry/harvest-logistics.ts:117-123`;
  `observe-views.ts:2037`) and declared (`field-state.ts:55`);
  `residueKgHaForHarvest` takes no straw-fate input
  (`crop-completion.ts:533-552`) (source-verified).

## Medium

### M1 (FB33-M1) — Cart capacity is caller-authored and duplicate assignments are allowed

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/harvest-logistics.ts:38`;
  `assignGrainCart` `src/farmbench/engine/harvest-logistics.ts:80-114`.
- Why: `cartCapacityBu` defaults to 250 but the caller can pass any positive
  number (e.g. 900 → zero starvation risk) and `cartId` is not checked against an
  owned machine; the same `orderId` can be assigned repeatedly up to the 12-record
  cap.
- Exact fix: resolve capacity and cart identity from the bound machine in
  `assignGrainCart`, and refuse a second assignment for the same `orderId`.
- Positive regression: assigning an owned 250 bu cart yields risk 0.72.
- Negative regression: an unknown `cartId` is refused; a duplicate order is
  refused `ALREADY_ASSIGNED`.
- Re-verified: `tools/registry/harvest-logistics.ts:38` passes caller
  `cartCapacityBu`; `assignGrainCart` (`harvest-logistics.ts:80-114`) checks
  neither cart ownership nor that `orderId` is a harvest order, and allows a
  repeated `orderId` (only the record id is uniqued, `:100`). The 12-record cap
  (`MAX_CART_ASSIGNMENTS`, `:17`) is global and never pruned, so records
  persist across years (source-verified).

### M2 (FB33-M2) — `manage_harvest` crew bookings bypass contractor-market capacity and never expire

- Evidence class: source-verified.
- File/symbol: `bookCustomCrew` `src/farmbench/engine/harvest-logistics.ts:117-204`
  vs `bookContractor` `src/farmbench/engine/contractor-capacity.ts:354-431`.
- Why: the logistics crew reserves no regional crew-days, has no cancellation or
  expiry, and its overlap check (`harvest-logistics.ts:140-148`) only sees other
  logistics crews, so it can overlap a `hire_contractor` booking for the same
  window. Only `hire_contractor` feeds reputation/capacity.
- Exact fix: route `bookCustomCrew` through `bookContractor` (or share its
  capacity context) and add cancellation/expiry.
- Positive regression: two overlapping bookings (one per path) are refused
  `SLOT_FULL`.
- Negative regression: non-overlapping bookings both succeed and draw the pool.
- Re-verified: `bookCustomCrew` (`harvest-logistics.ts:117-204`) versus
  `bookContractor` (`contractor-capacity.ts:354-431`); no capacity context, no
  cancel/expiry, overlap checked only within logistics crews (`:140-148`)
  (source-verified).

### M3 (FB33-M3) — Crew booking does not create executable field work

- Evidence class: source-verified.
- File/symbol: `bookCustomCrew`; consumer
  `src/farmbench/tools/registry-work-order-harvest.ts:175-188`.
- Why: the booking only unlocks hand harvest when the agent separately books a
  harvest order; no work order or scheduled item is created by the booking.
- Exact fix: emit a scheduled harvest item (or a queued work order) from
  `bookCustomCrew`, or document the two-step requirement in the tool description.
- Positive regression: booking a crew creates a scheduled hand-harvest item.
- Negative regression: without an order no phantom capacity is created.
- Re-verified: the only consumer is the hand-harvest gate
  `handHarvestCrewCovers` (`tools/registry-work-order-harvest.ts:175-188`);
  `bookCustomCrew` creates no work order or scheduled item (source-verified).
- Improved fix: the first option (emit a scheduled harvest item from
  `bookCustomCrew`) risks consuming the same crew-days twice when the agent
  also creates the harvest order. Prefer documenting the two-step requirement
  in `manage_harvest`'s description and returning an `enablingTool` hint naming
  the harvest work-order tool whenever a booked crew has no matching order.

## Low

### L1 (FB33-L1) (Low, scope corrected) — Crew window day is validated without year awareness

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/harvest-logistics.ts:128-136`.
- Why: `startDay` is compared to `clock.day` and capped at 365 but ignores
  `yearIndex`, so a booking late in a year cannot target the next year and a
  same-day-in-next-year value is misread.
- Exact fix: compare absolute ordinals (`yearIndex * 365 + day`).
- Positive regression: a booking on day 360 + 10 days is accepted.
- Negative regression: a past ordinal is refused.
- Corrected (scope): the same year-blind comparison also runs in the
  hand-harvest gate (`tools/registry-work-order-harvest.ts:185-186`,
  `day >= crew.startDay && day < crew.startDay + crew.days`) and in the overlap
  check (`harvest-logistics.ts:140-148`), so in year 2 a year-1 crew can
  falsely cover or falsely overlap; and `startDay + days` is never bounded by
  the 365-day horizon (`:128-136`).

## New findings (enhancement pass)

None: no additional defect in this area met the source-verified evidence
standard without duplicating H1, H2, M1-M3 or L1.

## Enhancement pass summary

| ID | Original | Disposition | Fix assessment | Current evidence |
|---|---|---|---|---|
| H1 | High | Confirmed | Valid as written | `harvest-logistics.ts:95-104,235`; `invariants-extra.ts:982-983` |
| H2 | High | Confirmed | Valid as written | `harvest-logistics.ts:219`; `field-state.ts:55`; `observe-views.ts:2037` |
| M1 | Medium | Confirmed | Valid as written | `registry/harvest-logistics.ts:38`; `harvest-logistics.ts:80-114` |
| M2 | Medium | Confirmed | Needs improvement (map the day window onto contractor week capacity and keep the crop-aware fields; an overlap would reject `CONTRACTOR_UNAVAILABLE`, not `SLOT_FULL`) | `harvest-logistics.ts:117-204`; `contractor-capacity.ts:354-431` |
| M3 | Medium | Confirmed | Needs improvement (prefer the doc/hint option; see Improved fix) | `registry-work-order-harvest.ts:175-188` |
| L1 | Low | Corrected (scope) | Valid but must also fix the year-aware hand-harvest gate and the horizon end | `harvest-logistics.ts:128-148`; `registry-work-order-harvest.ts:185-186` |

- Counts: confirmed 5, corrected 1, invalidated 0, superseded 0, needs-runtime 0, new 0.
- Tally after enhancement: Critical 0, High 2, Medium 3, Low 1.
