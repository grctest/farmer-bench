# Findings and fixes - soil erosion and runoff

Severity-ranked, source-verified findings with exact file/symbol fixes and
regression scenarios. Runtime claims are `not re-probed`.

## Critical

None.

## High

### H-1 Runoff complaints fire from an annual rate whose floor exceeds the threshold

- **Where:** `src/farmbench/engine/community.ts:1072-1074`
  (`erosionLossKgHa > 25`), `src/farmbench/engine/soil.ts:1232-1246`
  (`erosionLossKgHaPerYear`), `src/farmbench/engine/tillage-policy.ts:23-60`
  (`erosionMultiplier`).
- **What:** at slope 1%, 900 mm rain and maximum cover the protection floor is
  0.05, giving 36 kg/ha for conventional and 25.2 for reduced - above the 25
  complaint threshold. Cover and residue cannot avoid a weekly runoff
  complaint; only strip-till (18) or no-till (9) can. The signal is also
  evaluated nightly from a stored annual rate, so it fires in dry weeks with no
  runoff event.
- **Fix:** in `causalComplaintSignals`, trigger on an event-scaled quantity -
  for example this tick's `phosphorusPotassiumRunoffKgHa` plus waterway
  sediment above a band, or `erosionLossKgHa` gated by a rain threshold - and
  raise/parameterize the 25 kg/ha threshold against the model floor. Add a
  `RUNOFF_COMPLAINT_THRESHOLD_KGHA` constant with a source basis.
- **Positive regression:** a no-till, fully covered field in a dry week files
  no runoff complaint; a conventional bare steep field in a heavy-rain week
  does.
- **Negative regression:** a field with a persisted manure-runoff violation
  still files one regardless of tillage.

### H-2 Erosion rain driver is a daily proxy, not annual rain or runoff

- **Where:** `src/farmbench/engine/agronomy.ts:1480-1487`
  (`annualRainMm: 900 + localWeather.precipMm * 10`).
- **What:** a dry day still scores 900 mm of "annual" rain, and one day's rain
  is multiplied by ten, so the erosion rate barely responds to the calibrated
  rainfall regime and does not accumulate season rain.
- **Fix:** pass a real driver - season-to-date precipitation from
  `field.seasonPrecipMm`, the Ames anchor annual total, or the tick's runoff
  depth - into `erosionLossKgHaPerYear`, and rename the parameter to the basis
  actually supplied.
- **Positive regression:** two fields identical except for season rain produce
  different erosion rates proportional to the supplied rain.
- **Negative regression:** a zero-rain day does not erase the erosion record.

### H-3 Annual erosion rate and per-tick waterway sediment are summed

- **Where:** `src/farmbench/engine/agronomy.ts:1480-1502`,
  `src/farmbench/engine/tile-drainage.ts:618-658`.
- **What:** `erosionRateKgHa` is kg/ha/year while `waterwaySedimentKgHa` is a
  per-tick value from quarter-day runoff; they are added into
  `field.erosionLossKgHa`, used as a yield-memory input, divided by 365 for the
  nightly soil debit, and read by the complaint signal. Four ticks a day each
  add a per-tick term to an annual number.
- **Fix:** keep two persisted fields, `annualErosionRateKgHa` and
  `waterwaySedimentKgHaPerTick`, debit each on its own basis, and make the
  complaint read the annual rate while the soil debit reads the per-tick
  sediment. Update `FieldObservation` to publish both.
- **Positive regression:** on a tile-installed field the nightly soil debit
  equals the sum of the per-tick waterway terms plus annual/365, and the two
  components are separately visible.
- **Negative regression:** a field without tile keeps its current
  `erosionLossKgHa`.

## Medium

### M-1 Observation runoff read diverges from settlement

- **Where:** `src/farmbench/engine/observe-views.ts:2988-3008` versus
  `src/farmbench/engine/agronomy-field-weather.ts:353-367`.
- **What:** the observation uses full-day `weatherView.precipMm` and omits the managed guard, while settlement uses quarter-day runoff depth and only managed fields. Transport `min(1, depth/25)` makes the read up to ~4x the settled value.
- **Fix:** export the settlement's `runoffDepthMm` derivation (or a shared helper that takes the field and weather) and call it from the observation.
- **Positive regression:** the observation's `runoffPKgHa` equals the tick's applied P loss for the same day.
- **Negative regression:** an unmanaged bare field reports zero runoff, as settlement does.

### M-2 Slope and cover are duplicated in the observation

- **Where:** `observe-views.ts:2989-2996` versus `soil.ts:1359-1377`.
- **What:** the inline slope (`startsWith('C') ? 6 : ...`) and cover formula duplicate the engine helpers that settlement uses.
- **Fix:** import and call `slopePctForField(field)` and `coverFractionForField(field)`.
- **Positive regression:** changing the soil-class slope table changes both read and settlement together.
- **Negative regression:** current values are unchanged for C/B/A classes.

### M-3 Paid mitigation cannot offset the complaint debit

- **Where:** `src/farmbench/tools/registry/community.ts:1811-1836`,
  `src/farmbench/engine/community.ts:192-198`.
- **What:** `respond_to_complaint` restores at most 12 standing, while a runoff complaint at magnitude 1.5 can debit more; it recurs every seven days and never changes the erosion state.
- **Fix:** restore the actual applied debit (read it from the complaint record rather than capping at 12) and/or make a response reduce the next complaint's magnitude, for example by recording a mitigation credit consumed by `causalComplaintSignals`.
- **Positive regression:** responding to a magnitude-1.5 complaint returns standing to its pre-complaint value.
- **Negative regression:** insufficient cash still refuses and leaves standing unchanged.

### M-4 Nightly erosion debit saturates at 0.2% of the pool

- **Where:** `src/farmbench/engine/agronomy.ts:1503-1511`,
  `src/farmbench/engine/soil.ts:1492-1495`.
- **What:** `lossFraction = min(0.002, nightly/100000)` makes a catastrophic erosion year remove no more per night than a moderate one; the returned lost nutrient/OM shares are discarded.
- **Fix:** let the fraction follow the erosion magnitude within a wider invariant-safe bound, and emit a bounded notice or observation row with the lost nutrient shares from the returned `ErosionSoilDebit`.
- **Positive regression:** doubling the annual erosion rate doubles the nutrient debit below the cap.
- **Negative regression:** zero erosion leaves the soil untouched.

## Low

### L-1 Duplicate 48-hour rain authorities in the erosion read

- **Where:** `src/farmbench/engine/observe-views.ts:3000` (uses daily precip)
  versus `src/farmbench/engine/agronomy-field-weather.ts:353-356`
  (uses quarter-day runoff).
- **Fix:** share one rain/runoff helper as in M-1.
- **Positive regression:** both reads agree for the same field/day.
- **Negative regression:** no change on a zero-rain day.

### L-2 No tillage-benefit feedback in `set_tillage_system`

- **Where:** `src/farmbench/tools/registry/field-work.ts:1690-1719`.
- **Fix:** return the policy's erosion/residue/compaction multipliers and the projected erosion change in the tool data.
- **Positive regression:** the response shows the erosion multiplier for the selected system.
- **Negative regression:** an unknown system is still `VALIDATION_ERROR`.
