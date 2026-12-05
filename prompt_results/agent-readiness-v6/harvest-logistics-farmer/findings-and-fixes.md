# Findings and fixes — harvest-logistics-farmer

All findings are **source-verified** unless labelled otherwise. Historical IDs are leads only; statuses were re-derived from current source.

## V33-01 (High) — Cart starvation is alert-only with no production caller

- **Where:** `src/farmbench/engine/harvest-logistics.ts#assignGrainCart` (`:80-114`) and `#harvestLogisticsAlerts` (`:227-242`); consumers `src/farmbench/engine/observe-views.ts:3413` and `src/farmbench/tools/registry/harvest-logistics.ts:123`.
- **What:** cart records are persisted and turned into medium `event` alerts when `starvationRisk > 0.5`, but no scheduler, yield, throughput or activation caller reads them. There is no way to turn a cart assignment into an actual throughput change.
- **Why it matters:** the advertised coordination lever is dead beyond an observation; the agent cannot affect combine starvation.
- **Fix:** have the scheduler's harvest dispatch read cart assignments for the active order and scale `areaRateAcH`/progress by `1 − starvationRisk` (or bind a cart machine id to a real capacity resource), and expose the effect in the harvest result.
- **Proposed positive regression:** a harvest order with a 250-bu cart assigned advances at a reduced rate versus an unassigned control, and the observation reports the applied factor.
- **Proposed negative regression:** no cart assigned leaves the legacy rate unchanged and raises no alert.

## V33-03 (High, re-framed) — Straw fate is reachable but unconsumed

- **Where:** `src/farmbench/engine/harvest-logistics.ts#setStrawFate` (`:207-224`); `FieldState.strawFate` (`src/farmbench/engine/state/field-state.ts:55`); consumers `observe-views.ts:2027` and `harvest-logistics.ts:117-122`.
- **What:** bale/chop/graze is written and observed, but no residue, nutrient, erosion, bale or grazing settlement reads it (`residueKgHaForHarvest`, `crop-completion.ts:513`, and `applyFieldOperationCompletion`, `crop-operations.ts:1505`, ignore it). The historical "unreachable" claim is **not reproduced**: `fate` is in the committed provider schema (`docs/reference/tools/field-work-31.json:569`).
- **Why it matters:** the advertised residue/nutrient accounting does not exist; the decision changes nothing.
- **Fix:** consume `strawFate` in harvest residue settlement (e.g., `bale` removes residue and offers a bale work order, `chop` returns residue, `graze` credits forage/manure), and post any bale income through the ledger.
- **Proposed positive regression:** harvesting a field with `strawFate: 'bale'` yields a lower residue and a bale-income posting versus `chop`; `graze` raises a forage/grazing record.
- **Proposed negative regression:** an unset straw fate keeps the legacy residue value bit-identically.

## V33-04 (Medium) — Cart capacity and identity are caller-authored; duplicates and stale records are allowed

- **Where:** `harvest-logistics.ts#assignGrainCart` (`:80-114`), tool parse `tools/registry/harvest-logistics.ts:35-44`; invariant `src/farmbench/engine/state/invariants-extra.ts:1028-1047`.
- **What:** `cartCapacityBu` is a free caller number (default 250) and `cartId` a free string; neither resolves a machine or inventory. The same cart can be assigned to many orders and one order can accumulate carts. Records are capped at 12 but never removed or year-expired.
- **Why it matters:** the starvation estimate is caller-controlled and the cap becomes permanently exhausted across years, hiding real state.
- **Fix:** resolve `cartId` against `state.machinery.machines` (grain cart capability) and derive capacity from the machine's catalog row; refuse a cart already assigned to an active order; prune assignments for completed/cancelled orders (or stamp a year and expire them).
- **Proposed positive regression:** assigning a non-existent cart id returns `UNKNOWN_ID`; assigning the same cart to two active orders returns `CART_ALREADY_ASSIGNED`; after the order completes the assignment is pruned and a new one fits under the cap.
- **Proposed negative regression:** a legitimate assignment persists with the machine-derived capacity and the invariant still passes.

## V33-05 (Medium) — `manage_harvest` crew bookings are charged immediately with no cancel, expiry, or year stamp

- **Where:** `harvest-logistics.ts#bookCustomCrew` (`:117-204`); coverage gate `src/farmbench/tools/registry-work-order-harvest.ts#handHarvestCrewCovers` (`:51-64`); invariant `invariants-extra.ts:1028-1058`.
- **What:** a booking debits cash at once and appends a record with only `startDay`/`days`. There is no removal path, no refund/cancel tool, no year field, and the hand-harvest gate compares day-of-year only. A year-0 booking therefore satisfies a year-1 hand harvest without a new charge, while stale records hit `RECORD_CAP_EXCEEDED`/`SLOT_FULL` forever.
- **Why it matters:** hidden cross-year state, irreversible spend, and eventual lockout of the crew lever.
- **Fix:** store `yearIndex` on the booking, match it in `handHarvestCrewCovers` and the overlap check, add `bookCustomCrew` cancellation (with a published penalty) and automatic expiry after `startDay + days`, and prune expired records.
- **Proposed positive regression:** a day-200 year-0 booking does not cover a year-1 day-200 hand harvest; cancelling it removes the record and frees a slot; after its window it is pruned.
- **Proposed negative regression:** a same-year overlapping booking is still refused with `SLOT_FULL` and the existing booking remains.

## V33-06 (Medium) — The two crew systems share no overlap calendar

- **Where:** `harvest-logistics.ts#bookCustomCrew` overlap check (`:140-148`); `hire-contractor.ts` overlap check against `state.scheduled` (`:425-456`).
- **What:** `manage_harvest` crews and contractor bookings are booked in separate stores, so the same field can be double-crewed on the same days through the two tools, paying twice.
- **Why it matters:** coordination is the persona's whole edge; a double booking is a direct economic mistake the system cannot refuse or warn about.
- **Fix:** check both stores in each path (or move `harvestLogistics.crews` into the same scheduled calendar) and refuse with a code naming the conflicting booking.
- **Proposed positive regression:** booking day 100 via `hire_contractor` then day 100 via `manage_harvest` returns an overlap rejection naming the first booking.
- **Proposed negative regression:** non-overlapping windows still both book.

## V33-07 (Low) — `hire_contractor` overlap check ignores the booking year

- **Where:** `hire-contractor.ts:425-456` versus `bookingYearIndex` at `:483-487`.
- **What:** overlap compares `startDay`/`endDay` only, although a booking can target next year (`startDay < clock.day`). A next-year booking can be refused by a this-year booking on the same day numbers, or miss a real next-year conflict.
- **Why it matters:** false refusals and hidden conflicts at the year boundary.
- **Fix:** convert both windows to absolute ordinals (`yearIndex * 365 + day`) before comparing.
- **Proposed positive regression:** on day 300, booking day 50 (next year) succeeds despite a this-year day-50 booking.
- **Proposed negative regression:** two bookings that genuinely overlap in the same year are still refused.

## V33-08 (Low) — Default cart size always raises the starvation alert

- **Where:** `harvest-logistics.ts:13` (`CART_CAPACITY_BU = 250`), `:14` (`COMBINE_THROUGHPUT_BU_H = 900`), `:95-98`, `:235`.
- **What:** the default 250-bu cart yields risk 0.722 > 0.5, so every default assignment alerts "may starve the combine".
- **Why it matters:** alert fatigue; the signal cannot distinguish a genuinely small cart.
- **Fix:** set the alert threshold or default cart size from published machine data so the default does not warn, or downgrade the message to informational.
- **Proposed positive regression:** a 900-bu cart produces no alert; a 100-bu cart produces one.
- **Proposed negative regression:** the alert id remains stable and unique per assignment.

## No Critical finding

No core-loop blocker in the live contractor path, no state corruption, harness crash, or money mint was found. Cart and straw are dead advertised levers (High), not crashes.
