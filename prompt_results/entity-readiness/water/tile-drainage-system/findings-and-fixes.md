# Findings and fixes — tile drainage system

Re-derived from commit `04d291f4c`.

## TD-01 — High [source-verified] — installed tile capital is absent from NAV

- Where: `src/farmbench/tools/registry/field-work.ts#install_tile` posts the 95,000¢/acre cash cost; `src/farmbench/engine/scoring.ts#computeNav` has no drainage/tile bucket.
- Why: a durable improvement is expensed and then not counted as an asset, so buying tile lowers measured net worth permanently.
- Fix: add a tile-improvement NAV value (persisted install cost × condition) or amortise the cost as an asset.
- Positive regression: installing tile leaves NAV unchanged (cash −X, asset +X).
- Negative regression: a blowout reduces the tile asset, not the cash again.

## TD-02 / FW-01 — Medium [source-verified] — winterisation alert on dryland fields

- Where: `src/farmbench/engine/observe-alerts.ts:1262-1280` loops every field without `hasIrrigationSystem`.
- Fix: gate on the irrigation-system predicate.
- Positive regression: only irrigated fields alert.
- Negative regression: an overdue irrigated field still alerts.

## TD-03 — Low [source-verified] — inspection state has no reader

- Where: `lastTileInspectionDay`/`lastTileInspectionYear` in `tile-drainage.ts:65-66`.
- Fix: add an inspection action/readout or remove the fields.
- Positive regression: an inspection updates and is shown.
- Negative regression: no hidden mutation.

## TD-04 — Medium [source-verified] — annual maintenance has no cash guard

- Where: `tileAnnualMaintenanceCents`/`waterwayAnnualMaintenanceCents` posted by the Night upkeep path.
- Why: cash can go negative and trigger a silent operating-line draw.
- Fix: post through the obligation path (`payOrAccrue`) or emit a notice naming `borrow_operating_line`.
- Positive regression: a cash-short farm accrues a payable and a notice.
- Negative regression: a cash-sufficient farm pays once.

## TD-05 — Low [source-verified] — `install_tile` ignores design arguments

- Where: `field-work.ts#install_tile` always uses `DEFAULT_TILE_SYSTEM` and echoes the caller's design keys.
- Fix: either accept a validated system or remove the keys from the schema.
- Positive regression: a valid spacing/depth installs as requested.
- Negative regression: an out-of-range design is refused.

## Shared notes

The pivot uniformity helpers and the live `soil.ts#waterStress` path are present; `yield.ts#waterStressFactor` remains advisory (no production caller). No fixed-seed economics evidence exists.
