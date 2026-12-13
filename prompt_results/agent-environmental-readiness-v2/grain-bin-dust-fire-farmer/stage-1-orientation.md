# Stage 1 - Orientation: bin moisture, temperature, dust-fire score, spoilage

## What works (source-verified)

- `get_bin_safety_status` (storage domain, phase `*`, read-only, order 59.96) reports today's
  air temperature/humidity and, per lot, `binDustFireRisk`, `advisory`, `lossRisk`, moisture,
  grain temperature, humidity, wet-holding hours/limit, grade, the `binEntryAllowed` verdict and
  an `enablingTool` (`src/farmbench/tools/registry/infrastructure.ts`).
- `binSafetyStatus` is the shared projection; it marks advisory above 40 and loss risk above 60,
  and names `bin_entry`/`manage_storage` as the enabling tools
  (`src/farmbench/engine/bin-entry.ts#binSafetyStatus`).
- Entry history is inspectable (bounded to `MAX_BIN_ENTRIES` 40) and the observation exposes
  grain storage risk readouts (`preSaleStorageRiskView` in `src/farmbench/engine/drying.ts`).
- Wet-holding alerts and silo-heating notices surface at Night through storage logistics
  (`SILO_HEATING` notice path in `src/farmbench/engine/storage-logistics.ts`).

## What is broken or missing

- The readout uses regional weather (`weatherForRunDay`), not field-local weather, and the lot's
  persisted grain temperature/humidity (written on first entry) are never refreshed, so the
  orientation can be stale.
- The oxygen source is always `engine_safe_air_default` - the readout cannot show a real probe
  because no tool writes one (Stage 3).
- No explicit view of the wet-holding clock's remaining hours per lot (only the raw fields).

## How to fix

1. Use field-local weather and update lot atmosphere from aeration/probe reads.
2. Add a persisted oxygen probe write (or remove the probe seam) so the readout can be real.
3. Publish `wetHoldingRemainingHours` and the spoilage rate per lot.
