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
- Re-verified: `src/farmbench/tools/registry-work-order-lime.ts:21` (`LIME_HOPPER_CAPACITY_KG = 400`), `:95-99` (`hopperLoads` only), `:215` (echoed); `src/farmbench/engine/crop-operations.ts:657` consumes `tonsPerAcre * acres` (source-verified).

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
- Re-verified: `src/farmbench/tools/registry-work-order-lime.ts:166-172` refuses only at `pH >= LIME_PH_CEILING (7)`; `:23` target is 6.8; `src/farmbench/engine/soil.ts:737-744` shows `phQualityFactor` is 1 across [6,7], so lime inside the band buys no yield factor (source-verified).

## LS-03 - Cold-season wear is 8x warm, not 2x (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery.ts:180-181` (`COLD_WEAR_MULTIPLIER = 4`,
  doc says "Extra") and `src/farmbench/engine/machinery-system.ts:449-451`.
- **Why it matters:** winter work wears far faster than designed; material to service cost.
- **Fix:** use 2, or apply as `1 + COLD_WEAR_MULTIPLIER` / rename to a clear factor, and pin
  with a unit test.
- **Positive regression:** freezing wear == 2 x base.
- **Negative regression:** in-season wear stays 0.5 x.
- Re-verified: `src/farmbench/engine/machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`) and `src/farmbench/engine/machinery-system.ts:450` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`), i.e. 8x warm (source-verified).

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
- Re-verified: `src/farmbench/engine/calibration.ts:47-60` has no `spreader` kind and `src/farmbench/tools/registry/machinery-logistics.ts:92-105` maps `spreader` to nothing (source-verified).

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
- Re-verified: `src/farmbench/engine/machinery-system.ts:2574-2593` has no annual exposure cap; `:2405` hard-codes `automatic = true` (source-verified).

## New findings (enhancement pass)

### NEW-01 - Zone-scoped lime discloses a full-field expected pH delta

- **Severity:** Medium
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry-work-order-lime.ts:198-204` (`expectedPhDelta` from `applyLime(field.soil, effectiveRate)`); `src/farmbench/engine/crop-operations.ts:700-709` (`appliedRate = effectData.tonsPerAcre * treatedShare`); `src/farmbench/tools/registry-work-order-zones.ts:183-199` (zone acres may be below field acres).
- **What the prompt claims:** the pre-consumption pH disclosure must make a mis-set rate visible before tonnage is spent.
- **What current source does:** the disclosure applies the full per-acre rate to the whole field, while completion applies it only to the treated share (`order.acres / field.acres`). For a zone order the disclosed delta is overstated by `field.acres / order.acres`.
- **Why it matters:** an agent liming a zone sees a pH gain it will not get, so it can over-buy lime and mis-plan the next application.
- **Exact fix:** compute the disclosure with the same treated share as settlement, e.g. `applyLime(field.soil, effectiveRate * (acres / field.acres))`, and include `treatedAcres`/`treatedShare` in the reply.
- **Positive regression:** a half-field zone order discloses roughly half the pH delta of a whole-field order at the same rate, and completion matches it.
- **Negative regression:** a whole-field order's disclosed and settled delta are unchanged.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| LS-01 | Confirmed - hopper is disclosure only |
| LS-02 | Confirmed - sufficiency/staleness not a booking gate |
| LS-03 | Confirmed - cold wear is 8x warm |
| LS-04 | Confirmed - no spreader calibration kind |
| LS-05 | Confirmed - no exposure cap; automatic lay-up |
| NEW-01 | New - zone lime pH disclosure ignores treated share |

Confirmed 5 / corrected 0 / invalidated 0 / new 1. All dispositions are source-verified; runtime was not re-probed.
