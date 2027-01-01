# Stage 04 — Band semantics

## What the docs promise

`driverWithinBand` raises on an unknown driver or a non-finite/non-positive opening NAV, and returns whether the terminal/opening ratio lies in the band. The band basis is provisional-interim.

## What the code does

`src/farmbench/runner/lifecycle-drivers.ts#driverWithinBand` hard-codes the documented validation before computing `terminal / opening` and comparing to `[minTerminalNavRatio, maxTerminalNavRatio]`.

Probe results (`bun /tmp/fbprobes/lifecycle2.ts`):

```
driverWithinBand THREW noop_loop 0 100 RangeError driver NAV inputs are out of range
driverWithinBand THREW noop_loop NaN 100 RangeError driver NAV inputs are out of range
driverWithinBand THREW noop_loop 100 NaN RangeError driver NAV inputs are out of range
driverWithinBand THREW unknown_x 100 100 RangeError unknown lifecycle driver: unknown_x
```

The provisional basis is recorded on `DriverBand.basis` and `DriverBandEvaluation.bandsSource` (`src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS`, `#evaluateDriverBands`). `lat.md/validity.md#Calibration and performance` matches this.

## Verdict

**Works.** Validation is fail-closed on all four exercised invalid inputs. The only semantic caveat is that `driverRealismReport` passes `Math.max(1, openingNavCents)` into `driverWithinBand`, which prevents it from exercising the opening-NAV validation; this is acceptable for a report helper but worth noting.

## Fix

No change required for the band semantics themselves. If strict opening validation is required from the realism helper, pass the raw opening value so its own throw surfaces instead of clamping it.
