# Findings and fixes — controlled drainage retention

Verdict **READY-WITH-GAPS**: the retention factor is consumed by the live field weather tick and outlet tools mutate state; throttle fidelity and evidence are missing.

## F1 [Medium] Blocked outlet uses a fixed 0.25 derate

- **Where:** `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (`outlet = outletBlocked ? 0.25 : 1`).
- **Why:** a blocked outlet is a hard constant while a *controlled* outlet is state-derived; the prompt notes the fixed derate. A partially blocked outlet has no throttle.
- **Fix:** derive the blocked-outlet factor from days blocked/ponding like `controlledDrainageRetention`, and distinguish fully blocked from partially obstructed.
- **Evidence:** source-verified.

## F2 [Medium] Retention depends only on age, not on water or weather
- **Where:** `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`.
- **Why:** a dry day retains the same share as a downpour; the water-table purpose of controlled drainage is not modelled.
- **Fix:** include soil water relative to field capacity in the retention computation.
- **Evidence:** source-verified.

## F3 [Medium] No paired outlet-management lens
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `drainage_retained`/`drainage_free` with a saturated opening and a full-year NAV metric; regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Medium] Reopen gain ignores the retained water
- **Where:** `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain` callers.
- **Why:** a controlled outlet keeps the field wet but the reopen credit is unchanged.
- **Fix:** scale the gain by the effective coefficient.
- **Evidence:** source-verified (helper wiring per lat.md `weather#Field weather`).

## F5 [Low] No retention readout or day count
- **Where:** `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status`.
- **Fix:** publish retention, days since set and the coefficient factors.
- **Evidence:** source-verified.

## Verified working

- **source-verified** retention grows with days since the outlet set, bounded at 0.6, and is zero for a free outlet.
- **source-verified** the effective coefficient respects condition, blowout, blocked outlet, controlled outlet and asset service.
- **source-verified** the field-weather tick consumes the retention and writes soil water through the single tile-drainage path.
- **source-verified** outlet block/unblock and controlled-outlet actions mutate persisted state.
