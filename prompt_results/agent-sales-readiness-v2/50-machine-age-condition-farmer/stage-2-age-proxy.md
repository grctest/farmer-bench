# Stage 2 - Age proxy

Question: `machineAgeYears` - does it derive age from hours, and is the result used anywhere beyond display?

## What works

- `machineAgeYears(engineHours)` = `floor(hours / 1000)` (1,000 h per year), validating finite non-negative hours and returning 0 for `null` (`src/farmbench/engine/machinery.ts:1922-1933`).
- `machineAgeYearsAt(machine, asOf)` prefers whole calendar years since the stamped `acquisitionYearIndex`/`acquisitionDay`, clamping a future date to zero, and falls back to `machineAgeYears` when no complete date is stamped (`machinery.ts:1941-1970`).
- It is used beyond display:
  - `realisticResaleValueCents` passes age into `appraisalResaleCents` (`machinery.ts:624-640`), so the direct-sale quote and the persisted `resaleValueCents` (NAV) both age.
  - `auctionRealisedGrossCents` passes age into `ageFactor` (`machinery.ts:2065-2070`), so the auction hammer ages.
  - `sell_machine` reports `ageYears: machineAgeYearsAt(machine, state.clock)` (`src/farmbench/tools/registry/machinery.ts:1606`).

## What is broken or missing

- No dead helper: both functions have live callers (`machinery.ts:629,630,1958,2065`; `tools/registry/machinery.ts:834,1606`).
- The hours proxy and the calendar age can disagree (a low-hour old machine looks young by hours), but `machineAgeYearsAt` correctly prefers the calendar when stamped. No defect.

## Fix

No fix required.
