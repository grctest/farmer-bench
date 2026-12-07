# Herbicide carryover — findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were established from source.

## HC-01 (Medium) — Carryover is a flat 30-day wait for every crop and the alert's enabling tool cannot read it

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/application-constraints.ts:428-445`
  (`CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30`, crop-independent);
  `src/farmbench/tools/registry/field-work.ts:302-343` (only `plant_field` reads it);
  `src/farmbench/tools/registry/observability.ts:434-444` and
  `src/farmbench/engine/observe-alerts.ts:2164-2178` (`enablingTool: 'get_crop_guide'`).
- **Why it matters:** the agent is told to consult `get_crop_guide` to resolve a
  carryover alert, but that tool does not consume carryover, and every crop waits
  the same interval regardless of sensitivity. The state is real, but the decision
  surface is coarse and the pointer is misleading.
- **Exact fix:** (a) add a `carryover` read to `get_crop_guide` (per-crop
  sensitivity band) or change the alert `enablingTool` to `plant_field`; (b) make
  `carryoverPlantBackDays` take a crop-specific sensitivity from the catalog
  (`CARRYOVER_PLANT_BACK_DAYS_PER_UNIT` × crop factor).
- **Positive regression:** a high-carryover field's `get_crop_guide` (or the alert)
  names the same `requiredDays` that `plant_field` enforces for that crop.
- **Negative regression:** a zero-carryover field is never blocked and its alert is
  absent.

## HC-02 (Low) — Carryover only accrues when a crop-protection label exists

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-operations.ts:1103-1112`
  (`...(label === undefined ? {} : { herbicideCarryover: ... })`).
- **Why it matters:** a herbicide product without an entry in
  `CROP_PROTECTION_LABELS` leaves no residue even though it was applied, so the
  plant-back gate can be bypassed by an unlabeled product.
- **Exact fix:** accrue residue from `appliedRateLPerAcre` and a product-level
  residue coefficient even when `label` is undefined (fall back to a default max
  rate), or reject unlabeled herbicide products at spray booking.
- **Positive regression:** spraying an unlabeled herbicide raises
  `herbicideCarryover` and arms `PLANT_BACK_RESIDUE`.
- **Negative regression:** a non-herbicide product leaves carryover unchanged.

## HC-03 (Low) — Decay runs every tick, not only Night

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/agronomy.ts:1437-1441`, writeback `:1516`.
- **Why it matters:** the prompt calls it a "Night writer"; the call is not phase
  gated (contrast `:1472`). The rate is correct via the fractional `days`, but the
  phase claim is wrong for tests/docs.
- **Exact fix:** gate on `phase === 'night'` or correct the documentation.
- **Positive regression:** one day of decay equals `(1-daily)^1` regardless of ticks.
- **Negative regression:** no decay is applied twice in one day.

## HC-04 (Low) — Sub-threshold residue rounds to zero required days

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/application-constraints.ts:430-444`
  (`Math.round(carryover * 30)`; carryover < 1/60 ≈ 0.0167 → 0 days → `plantBackMet` true).
- **Why it matters:** small but non-zero residue is silently ungated, so the
  plant-back protection has a dead band at the low end.
- **Exact fix:** use `Math.ceil` (or a minimum of one day for any carryover above a
  documented epsilon).
- **Positive regression:** carryover 0.01 yields `requiredDays = 1` and blocks an
  immediate replant.
- **Negative regression:** carryover 0 yields zero days and does not block.
