# Stage 8 — Harvest timing: "too early" / "too late" (termination)

**Result: partially functional** (the window is published and the work order binds
resources; the interseed path lacks the window observation and grants full credit
after only the 30-day age gate).

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| Termination window published (spring, days 60–151) | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (`terminationWindow` in coverMix bulletin, lines 1142–1149) and `#getCropGuide` (lines 1874–1881) | source-verified |
| `terminate_crop` work order with machine/operator binding | `src/farmbench/tools/registry/field-work.ts#terminate_crop` (order 15.2); `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder` | source-verified |
| Eligibility: failed stand or bankable cover | `src/farmbench/tools/registry-work-orders.ts#coverTerminationEligible`, `#terminationAllowedForStand` | source-verified |
| Min age 30 days for companion termination | `src/farmbench/engine/intercropping.ts#INTERCROP_MIN_TERMINATION_AGE_DAYS`, `#coverTerminationReady` | source-verified |
| Grazing alternative returns manure/feed and needs ≥800 kg/ha | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`, `#MIN_COVER_FORAGE_KG_HA` | source-verified |
| Biomass-scaled N at full stand | `src/farmbench/engine/crop-operations.ts#applyCoverTermination`; `src/farmbench/engine/phenology.ts#coverMixGddFraction` | source-verified |

## Complete trace

- **Exposed/Reachable:** `terminate_crop` is registered and phase-open; its handler
  creates a `terminate_cover` work order and calls `maybeActivateCropWorkOrder`,
  which binds or queues machine + operator before seed/mutation. `terminate_intercrop`
  accepts an active companion field directly, so it can bypass work-order
  activation — but then it also bypasses the service posting (CM-02).
- **Executed:** scheduler completes `terminate_cover` via
  `applyFieldOperationCompletion` → `applyCoverTermination` (service credit +
  biomass N + residue + weed suppression for a whole-field stand), then
  `terminateIntercrop` for a companion (N + residue only).
- **Effective:** "too early" is not well priced on the companion path: age ≥30 days
  is the only gate and biomass is full at planting (CM-05); a whole-field stand
  does scale N by GDD fraction, so early termination there yields a smaller N
  credit. "Too late" is handled by `intercropAlerts` (standing cover needs
  termination) and by the rotational carryover/keyboard — there is no explicit
  seed-set penalty for a rye cover left past spring, but the following crop's
  planting is free to proceed.
- **Observable/recoverable:** whole-field path publishes the termination window;
  companion path does not (CM-03). `intercropAlerts` supplies an enabling tool.
- **Settled/durable:** termination stamps (`terminatedYearIndex`, `terminatedDay`,
  `serviceCreditPostedYearIndex`) persist.

## Findings

- **CM-03 (Medium, shared with stage 7):** interseeded cover_mix has no
  termination-window observation in `get_field_status`.
- **CM-05 (Medium, shared with stage 5):** full biomass at planting means an
  early termination earns full credit on the interseed path.
- **CM-09 (Medium):** zone-scoped `terminate_cover` on a field whose cover_mix
  stands live only in zones (`field.cropStand` undefined, `zonedCredit > 0`)
  banks zoned N and residue but **does not post the 5,000¢/ac service credit**,
  because `applyCoverTermination` gates the posting on `isCoverMix`
  (`stand.cropId === 'cover_mix'`, i.e. a whole-field stand). Zoned and
  whole-field termination parity is therefore broken at source. Fix in
  `findings-and-fixes.md`.
