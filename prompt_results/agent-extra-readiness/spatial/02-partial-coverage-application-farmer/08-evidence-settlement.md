# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the partial-coverage guarantee holds, or is the mechanic cosmetic?

## What works

- **source-verified** zone deposits are written to `zoneSoils`/zones and logged with
  `{ zoneId, fieldId, workOrderId, productId, kind, ratePerAcre, rateUnit, workedFraction, yearIndex, day }` (`ZoneApplicationLogEntry`), and the log is persisted with the zones (`writeZonePlots`, crop-zone-commit.ts:206-215).
- **source-verified** the spillover producer rewrites zone pest/disease levels deterministically (hash draws keyed by seed/field/year/day/zone pair), so a replay reproduces them.
- **committed-artifact** `tests/unit/engine/spatial-nutrients-spray-health.test.ts` covers the pure helpers including `bufferMaskBlocked` and the threshold table.

## Gaps

- No committed test drives a tool-created half-field pass and asserts that only the worked zone's soil changed; the tests exercise the helpers directly.
- The mask is not carried into the deposit helpers (stage 2), so "only worked cells" is really "only target zones at a capped rate".

## Fix

- Add a fixed-seed dispatcher probe: create a zoned work order, advance it to 50%, commit the zone, and assert the non-target zone's `soil` is unchanged while the target zone's N/P/K rose and its `qDay` fell.
