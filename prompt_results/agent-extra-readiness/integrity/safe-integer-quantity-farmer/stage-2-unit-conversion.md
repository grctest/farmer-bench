# Stage 2 — Unit conversion

Trace t/cwt and kilogram conversions to confirm results are rounded to whole
units before storage.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Mass conversions exist | Yes | `units.ts:92-130` (lb↔kg, cwt↔kg, short ton↔kg, tonne↔kg) |
| Converters round to integers | **No** | `convertByFactor` returns a float (`units.ts:212-218`) |
| Rounding helper exists | Yes | `toScaledInteger` uses `roundHalfEven` + `assertSafeInteger` (`184-196`) |
| `assertSafeInteger` applied inside converters | **No** | only `toScaledInteger`/`fromScaledInteger` call it |
| Hub catches a stored fractional quantity | Yes | `invariants.ts:1445-1448,1522-1537` |

## Per-stage trace

- **Tool/schema:** any tool accepting a quantity in a unit.
- **Registration/availability:** converters exported from `public/core.ts`.
- **Handler:** converts then stores.
- **Engine mutation:** inventory lot quantity.
- **Scheduler/Night caller:** N/A.
- **Persisted state/invariants:** hub safe-integer sweep on inventory quantity.
- **Observation/alert:** `state contains a negative or unsafe quantity: inventory.<id>.quantity=...`.
- **Ledger/NAV:** N/A.
- **Source symbol:** `src/farmbench/core/units.ts#convertByFactor`,
  `#toScaledInteger`.
- **Evidence class:** source-verified (historical reports of fractional-kg lots
  are recorded in the prompt, not re-probed here).

## What works

`toScaledInteger` is a correct rounding + assertion path, and the hub rejects a
fractional stored quantity at the commit boundary.

## What is broken or missing

The raw converters feed floating-point values into callers. A caller that stores
`hundredweightsToKilograms(x)` directly persists a fraction like
`45.359237`, which the hub then rejects for the whole commit (F-SI-01).

## How to fix

See F-SI-01.
