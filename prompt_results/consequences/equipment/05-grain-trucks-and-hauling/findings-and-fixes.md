# Findings and fixes

## Resolved since prior audit

No prior audit used as proof.

## FB-EQ05-01 (Medium -> Low) - Load gate silently passes when the catalog view is absent

- **Severity:** Medium -> Low (latent fail-open; no reachable public bypass)
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/crop-haul.ts#haulLoadGate]]`
  (`crop-haul.ts:384-393`): `if (equipment === undefined) return { ok: true, code: 'OK', ... }`.
- **Why it matters:** payload, GVW and spring-frost axle checks are skipped. Any
  caller that invokes the gate without the equipment catalog accepts an
  overloaded haul with no coded refusal.
- **Re-verified:** `crop-haul.ts:391-393` (source-verified). The only two
  callers pass `context?.catalog?.equipment` (`logistics.ts:717-722`,
  `logistics.ts:1092-1097`), and `ToolInvocationContext.catalog` is always
  populated by the dispatcher (`runner/dispatcher.ts:1439`). The bypass is
  therefore not reachable through a public tool today; it is a fail-open helper
  contract for future or context-less callers, hence Low.
- **Exact fix:** fail closed (`NO_CAPABLE_EQUIPMENT`) when the catalog is absent,
  or require the catalog in the signature and remove the optional bypass.
- **Positive regression:** 25-ton truck, bushels above payload → `PAYLOAD_EXCEEDED`
  before any lot mutation.
- **Negative regression:** calling the gate with `equipment: undefined` must not
  return `OK` for an overloaded load.

## FB-EQ05-02 - Trailer carryover block depends on a registered bed

- **Severity:** Medium (opt-in contamination guard)
- **Evidence:** source-verified (registration path now traced end to end)
- **Location:** `trailerCarryoverBlocked` / `trailerBedsFor`,
  `src/farmbench/engine/crop-haul.ts:203-227`, `:81-83`.
- **Why it matters:** if a truck/trailer bed must be registered before it tracks
  `lastProductId`, an unregistered bed cannot block a contaminated haul. This
  mirrors the sprayer opt-in issue (FB-EQ03-01).
- **Re-verified:** `crop-haul.ts:307-309` (source-verified) - `stampTrailerBedLoad`
  returns the state unchanged when the bed is not registered; the only writer
  that can create a bed is `recordTrailerBedCleanout` (`crop-haul.ts:235-293`),
  which has no caller anywhere in `src/` or `tests/`. `trailerBeds` is otherwise
  read-only, so `trailerCarryoverBlocked` can never return true in a current run.
  The notice's `enablingTool` is `TRAILER_CLEANOUT_ENABLING_TOOL` =
  `clean_trailer_bed` (`crop-haul.ts:41`), and no tool by that name is
  registered (grep over `src/farmbench/tools` finds only unrelated implement and
  sprayer cleanouts).
- **Exact fix:** derive bed identity from the truck machine id by default, so
  every haul records the product without prior registration; and register the
  `clean_trailer_bed` action (or rename the enabling tool to the real handler).
- **Positive regression:** haul corn then soybeans on the same bed → blocked until
  cleanout.
- **Negative regression:** after paid cleanout the next haul of a different
  product proceeds and the fee posts once.

## [INVALIDATED] FB-EQ05-03 - Spring-frost axle limit is month-based, not persisted per order

- **Severity:** Low (time-of-check nuance) - invalidated
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/crop-haul.ts#haulLoadGate]]`
  (`crop-haul.ts:429-446`) uses `calendarMonthForCropYearDay(day)` and
  `[[src/farmbench/engine/calibrated-livestock.ts#axleLimitLb]]`.
- **Why it mattered:** the gate is evaluated at booking with the supplied day; a
  haul that runs into a frost-restricted month after booking is not re-checked
  here. The activation-time axle check is referenced in the gate comment; confirm
  it re-evaluates.
- **Invalidation reason:** the activation-time check exists and re-evaluates
  with the current clock: `registry-work-order-activation.ts:584-611` computes
  `calendarMonthForCropYearDay(state.clock.day)` and refuses with
  `AXLE_FROST_LIMIT`, and `scheduler/index.ts:465-481`
  (`haulComplianceVerdict`) does the same on dispatch. The proposed fix is
  already implemented; the booking-time gate is only an early pre-check.
- **Exact fix:** none required.
- **Positive regression:** booking in a restricted month refuses.
- **Negative regression:** a booking made before restrictions that activates during them is re-gated.

## Unverified

- ~~Double-booking refusal `TRUCK_DOUBLE_BOOKING_CODE` behaviour (read from lat doc, not source).~~
  Re-verified in source: `TRUCK_DOUBLE_BOOKING_CODE = 'TRUCK_ALREADY_BOUND'`
  (`scheduler/capacity.ts:240`), `truckDoubleBookingRefusal` (`capacity.ts:249-279`),
  consumed by `scheduler/machine-capability.ts:133`.
- Alternate-buyer laundering of contaminated grain.
- Runtime at seeds 1/2/3 (not re-probed).

## New findings (enhancement pass)

## NEW-01 - Haul-spill seam is exported but never invoked

- **Severity:** Low (dead helper; no spill consequence on the haul path)
- **Evidence:** source-verified
- **Location:** `recordHaulSpill` / `containHaulSpill` / `haulSpillContained`,
  `src/farmbench/engine/crop-haul.ts:118-191`.
- **Why it matters:** `applyHaulWorkOrder` never records a spill, and grep over
  `src/` finds no caller of any of the three helpers (only their definitions);
  they are also not re-exported from `src/farmbench/public/engine-core.ts`.
  Grain lost at loading, in transit or at the elevator is therefore never
  persisted as a waste-spill record, so the waste-inspection liability and
  containment accounting (`engine/automation.ts:397-442`) cannot see a haul
  release. The helpers' doc comments describe a seam that is not wired.
- **Exact fix:** call `recordHaulSpill` from the haul completion path when a lost
  quantity is computed, gate settlement on `haulSpillContained`, and expose
  containment as a paid action; or delete the helpers if the haul path is
  intentionally lossless and document that.
- **Positive regression:** a haul with a forced loss records one
  `HAUL-SP-<orderId>` spill, deducts the lost bushels, and posts the containment
  cost once.
- **Negative regression:** replaying the same order does not mint a second spill
  record or a second containment debit.

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| FB-EQ05-01 | Corrected | True; severity Medium -> Low because both public callers and the dispatcher supply the catalog |
| FB-EQ05-02 | Confirmed | Strengthened: no bed-registration caller and no `clean_trailer_bed` tool |
| FB-EQ05-03 | Invalidated | Activation and dispatch re-check the spring-frost axle limit with the current clock |
| NEW-01 | New | Haul-spill helpers have no caller |
