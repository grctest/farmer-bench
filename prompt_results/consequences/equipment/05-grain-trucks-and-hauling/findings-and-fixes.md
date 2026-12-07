# Findings and fixes

## Resolved since prior audit

No prior audit used as proof.

## FB-EQ05-01 — Load gate silently passes when the catalog view is absent

- **Severity:** Medium (potential compliance/payload bypass)
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/crop-haul.ts#haulLoadGate]]`
  (`crop-haul.ts:384-393`): `if (equipment === undefined) return { ok: true, code: 'OK', ... }`.
- **Why it matters:** payload, GVW and spring-frost axle checks are skipped. Any
  public path that calls the gate without the equipment catalog accepts an
  overloaded haul with no coded refusal.
- **Exact fix:** fail closed (`NO_CAPABLE_EQUIPMENT`) when the catalog is absent,
  or require the catalog in the signature and remove the optional bypass.
- **Positive regression:** 25-ton truck, bushels above payload → `PAYLOAD_EXCEEDED`
  before any lot mutation.
- **Negative regression:** calling the gate with `equipment: undefined` must not
  return `OK` for an overloaded load.

## FB-EQ05-02 — Trailer carryover block depends on a registered bed

- **Severity:** Medium (opt-in contamination guard)
- **Evidence:** partially source-verified / unverified registration requirement
- **Location:** `trailerCarryoverBlocked` / `trailerBedsFor`,
  `src/farmbench/engine/crop-haul.ts:509-538`.
- **Why it matters:** if a truck/trailer bed must be registered before it tracks
  `lastProductId`, an unregistered bed cannot block a contaminated haul. This
  mirrors the sprayer opt-in issue (FB-EQ03-01).
- **Exact fix:** derive bed identity from the truck machine id by default, so
  every haul records the product without prior registration.
- **Positive regression:** haul corn then soybeans on the same bed → blocked until
  cleanout.
- **Negative regression:** after paid cleanout the next haul of a different
  product proceeds and the fee posts once.

## FB-EQ05-03 — Spring-frost axle limit is month-based, not persisted per order

- **Severity:** Low (time-of-check nuance)
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/crop-haul.ts#haulLoadGate]]`
  (`crop-haul.ts:429-446`) uses `calendarMonthForCropYearDay(day)` and
  `[[src/farmbench/engine/calibrated-livestock.ts#axleLimitLb]]`.
- **Why it matters:** the gate is evaluated at booking with the supplied day; a
  haul that runs into a frost-restricted month after booking is not re-checked
  here. The activation-time axle check is referenced in the gate comment; confirm
  it re-evaluates.
- **Exact fix:** re-run the axle gate at haul activation with the current clock.
- **Positive regression:** booking in a restricted month refuses.
- **Negative regression:** a booking made before restrictions that activates during them is re-gated.

## Unverified

- Double-booking refusal `TRUCK_DOUBLE_BOOKING_CODE` behaviour (read from lat doc, not source).
- Alternate-buyer laundering of contaminated grain.
- Runtime at seeds 1/2/3 (not re-probed).
