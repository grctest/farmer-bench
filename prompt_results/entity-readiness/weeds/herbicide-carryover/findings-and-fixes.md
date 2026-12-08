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
- **Re-verified:** `application-constraints.ts:428-445` still uses the crop-independent `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30`; `field-work.ts:302-343` is still the only carryover gate; `observability.ts:434-444` and `observe-alerts.ts:2164-2178` still name `enablingTool: 'get_crop_guide'`, while `herbicideCarryover` appears in `observability.ts` only at `:407` (`weedRiskView`) and `:935` (status view), never in the `get_crop_guide` handler (`:1630+`) (source-verified).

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
- **Re-verified:** `crop-operations.ts:1103-1112` still wraps the whole carryover accrual in `label === undefined ? {} : {...}`, so an unlabeled herbicide adds nothing (source-verified).

## HC-03 (Low) — Decay runs every tick, not only Night

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/agronomy.ts:1437-1441`, writeback `:1516`.
- **Why it matters:** the prompt calls it a "Night writer"; the call is not phase
  gated (contrast `:1472`). The rate is correct via the fractional `days`, but the
  phase claim is wrong for tests/docs.
- **Exact fix:** gate on `phase === 'night'` or correct the documentation.
- **Positive regression:** one day of decay equals `(1-daily)^1` regardless of ticks.
- **Negative regression:** no decay is applied twice in one day.
- **Re-verified:** `agronomy.ts:1437-1441` still calls `decayHerbicideCarryover(..., 1 / AGRONOMY_TICKS_PER_DAY)` with no phase guard, while the adjacent erosion debit at `:1472` checks `phase === 'night'`; writeback at `:1516` (source-verified).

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
- **Re-verified:** `application-constraints.ts:430-438` still returns `Math.round(clamp01(carryover) * 30)`; `< 1/60` rounds to 0 and `plantBackMet` (`:418-426`) then returns true (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (Low) — The carryover plant-back clock is keyed to the last spray of any kind, not the last herbicide

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/field-work.ts:307-324` (elapsed = now − latest completed order with `operation === 'spray'`, no product/label filter); `src/farmbench/engine/crop-operations.ts:1095-1096` (the precise `plantBackAppliedDay`/`plantBackAppliedYear` stamp written only when a label plant-back exists).
- **Why it matters:** once carryover > 0, a fungicide/insecticide spray completed afterwards restarts the elapsed clock and blocks planting again for up to `carryoverPlantBackDays(carryover)` days even though it added no residue. Conversely, a field carrying residue with no retained completed spray order computes `elapsed = 0` and is treated as freshly sprayed. The gate therefore does not measure the interval it claims ("since the last chemical application" is really "since the last spray order we still have").
- **Exact fix:** derive elapsed from the persisted `plantBackAppliedDay`/`plantBackAppliedYear` (already stamped for label plant-backs) or filter the scanned orders to sprays whose product is a herbicide with a carryover contribution; fall back to the field's `plantBackUntilDay` when history is absent.
- **Positive regression:** herbicide on day 10, fungicide on day 20, carryover requiring 6 days -> `plant_field` succeeds on day 20 (currently blocked until day 26).
- **Negative regression:** herbicide on day 10 with 12 required days -> `plant_field` still refuses on day 20 with `PLANT_BACK_RESIDUE` and the same `requiredDays`/`elapsedDays` contract.

---

## Enhancement pass summary

Re-verified against current `src/farmbench` (no runtime probe; setup seed 42, current ruleset, "standard diversified farm", 365 days).

| Finding | Disposition | Note |
|---|---|---|
| HC-01 | Confirmed | flat 30-day rate; alert names a tool that cannot read carryover |
| HC-02 | Confirmed | accrual still label-gated |
| HC-03 | Confirmed | decay not phase-gated |
| HC-04 | Confirmed | `Math.round` dead band < 1/60 |
| NEW-01 | New | plant-back clock restarts on any spray, not the last herbicide |

Counts: confirmed 4 / corrected 0 / invalidated 0 / new 1. Verdict unchanged: Partially functional.
