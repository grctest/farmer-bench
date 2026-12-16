# Stage 2 - Age proxy

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#machineAgeYears` (1828), `#machineAgeYearsAt` (1843), `#realisticResaleValueCents` (558), auction caller (1971).

## What works

- `machineAgeYears(engineHours)` is `floor(hours / 1000)` (1,000 h/year), rejects non-finite or negative hours and returns 0 for null hours.
- `machineAgeYearsAt(machine, asOf)` prefers whole calendar years from the persisted `acquisitionYearIndex`/`acquisitionDay`, clamps a future stamp to 0, and falls back to `machineAgeYears` only when no complete valid date is stamped.
- The result is not display-only: `realisticResaleValueCents` (`machinery.ts:558-573`) passes it as `ageYears` into `appraisalResaleCents`, and `auctionRealisedGrossCents` (`:1971`) uses it for `ageFactor`. It is also read by the machinery status and direct sale paths (`:569-570`, `:825`, `:1606`).

## What is broken

Nothing in the helper. The only wrinkle is that callers with and without a clock get different answers for the same machine (stage 5).

## Fix

None required here.
