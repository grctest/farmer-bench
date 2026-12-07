# Findings and fixes: `lime_capable_spreader`

No Critical or High finding is established from source. Runtime is not re-probed.

## LS-01 - 400 kg hopper is disclosure only, not a per-pass cap (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry-work-order-lime.ts:21` (`LIME_HOPPER_CAPACITY_KG = 400`),
  `:95-99` (only `hopperLoads` is computed), `:217` (echoed in the reply);
  `src/farmbench/engine/crop-operations.ts:657` (consumes `tonsPerAcre * acres`).
- **Why it matters:** the advertised hopper capacity and refill cycle do not constrain a
  pass, so the kit's physical buffer is cosmetic and a single order can spread any tonnage.
- **Fix:** in `createLimeWorkOrder`, reject or split `requestedTons > LIME_HOPPER_CAPACITY_KG/1000 * 1`
  per pass, or stamp `hopperLoads` on the order and require a refill/return between loads
  in `applyLimeWorkOrder`.
- **Positive regression:** a 2 t/ac order over 40 ac (80 t) is split into 200 hopper loads
  (or refused with an `enablingTool: configure_machine` refill path).
- **Negative regression:** a 0.3 t order fits one load and settles exactly once.

## LS-02 - pH sufficiency/staleness is not a booking gate (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry-work-order-lime.ts:166-172` refuses only at
  `pH >= LIME_PH_CEILING (7)`; the VRA target is 6.8 (`:23`); no stale-lime read occurs.
- **Why it matters:** lime applied to a field already inside the 6.0-7.0 sufficiency band
  is a pure cost with ~no `phQualityFactor` gain (`src/farmbench/engine/soil.ts:737-744`).
- **Fix:** refuse (or require an explicit override) when `field.soil.ph >= LIME_VRA_TARGET_PH`,
  and disclose the last lime date/incorporation status in the order data.
- **Positive regression:** pH 5.5 -> order accepted, expected delta > 0.
- **Negative regression:** pH 6.9 -> `LIME_AGRONOMIC_WINDOW_CLOSED` (or override-only) with
  no inventory consumed.

## LS-03 - Cold-season wear is 8x warm, not 2x (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery.ts:180-181` (`COLD_WEAR_MULTIPLIER = 4`,
  doc says "Extra") and `src/farmbench/engine/machinery-system.ts:449-451`.
- **Why it matters:** winter work wears far faster than designed; material to service cost.
- **Fix:** use 2, or apply as `1 + COLD_WEAR_MULTIPLIER` / rename to a clear factor, and pin
  with a unit test.
- **Positive regression:** freezing wear == 2 x base.
- **Negative regression:** in-season wear stays 0.5 x.

## LS-04 - No spread-rate/overlap calibration consequence (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:92-105` (no `spreader`
  calibration kind); rate bounded only by `(0,10]` in `registry-work-order-lime.ts:62-76`.
- **Why it matters:** a mis-set rate is not caught by calibration; only the advisory
  `expectedPhDelta` hints at it (`:194-225`).
- **Fix:** add a `spreader` calibration kind with a published interval and a bounded
  rate-error penalty in `applyCalibrationConsequences`.
- **Positive regression:** calibrated spreader applies the requested rate.
- **Negative regression:** overdue calibration books a small rate-error haircut, visible before tonnage is consumed.

## LS-05 - Cold-exposure count uncapped; Night lay-up bypasses request (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts:2574-2582` (no 6/yr cap),
  `:2405` (`automatic = true`).
- **Why it matters:** the documented six-exposure limit and agent-requested lay-up are not
  the actual authority.
- **Fix:** cap exposures at six and gate automatic lay-up on `layUpRequested` (or document
  that lay-up is automatic).
- **Positive regression:** seventh freezing night -> notice only, no condition loss.
- **Negative regression:** a requested lay-up still posts exactly one 8,500c line.
