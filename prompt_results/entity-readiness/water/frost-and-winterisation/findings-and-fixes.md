# Findings and fixes - frost, winterisation and burst pipe

Ranked Critical / High / Medium / Low. No Critical or High findings were established from
source. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.

## FW-03 (Medium -> Low) - Frost arm accepts caller-controlled crop label and unvalidated field

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `armFrostProtection` `src/farmbench/engine/water-operations.ts:322`;
  `protectedCropFor` `:442-443`; `advanceWaterOpsNight` `:417`
- **Why it matters:** `protectedCropFor` returns true when `arm.cropId === undefined`,
  and `armFrostProtection` stores whatever `cropId` the caller passes without checking
  the field's actual stand or calling `frostProtectionEligibility`
  (`src/farmbench/engine/water-rights.ts:1316`). So an arm on a bare field, or with no
  crop id, still earns a 0.70/0.85 survival guard on the next Night. The guard then
  feeds agronomy frost survival (`agronomy.ts:1824-1841`) - a caller label, not
  persisted truth, controls a real yield-protection variable.
- **Correction (Medium -> Low):** the only live arming path is `manage_water_ops action=frost`,
  which ignores any caller crop label and calls `frostProtectionEligibility` with the field's
  real stand and forecast before `armFrostProtection` (`tools/registry/water-operations.ts:104-152`).
  A bare field or non-tender stand is rejected with `CROP_NOT_FROST_TENDER`; the agent cannot reach
  the lenient default. The residual defect is engine-level defense-in-depth (exported
  `armFrostProtection` and legacy/persisted arms with `cropId === undefined`), hence Low.
- **Exact fix:** in `armFrostProtection`, resolve `cropId` from
  `field.cropStand?.cropId ?? field.perennialBlock?.cropId` and reject with a typed code
  (e.g. `CROP_NOT_FROST_TENDER`) via `frostProtectionEligibility` when it is not tender;
  change `protectedCropFor` to `arm.cropId !== undefined && FROST_TENDER_CROPS.includes(arm.cropId)`.
- **Positive regression:** tender standing crop, valid arm -> guard applied, survival
  factor published.
- **Negative regression:** bare field or omitted cropId -> arm rejected, no guard, no
  18,000 c charge.

## FW-02 - Agronomy inlines the previous-night guard comparison

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/agronomy.ts:1824-1828`; canonical
  `frostGuardActiveOn` `src/farmbench/engine/water-rights.ts:1959`
- **Why it matters:** the canonical predicate's own doc says both passes should call it;
  the agronomy pass duplicates `guardOrdinal === year*365+day-1`, so a future change to
  the guard semantics (e.g. a two-night window) would silently diverge between water
  operations and frost-kill.
- **Exact fix:** replace the inline comparison with
  `frostGuardActiveOn(field.frostGuardOrdinal, context.completedClock.yearIndex, context.completedClock.day)`.
- **Positive regression:** guard stamped yesterday -> `guardedLastNight` true in both
  agronomy and water ops.
- **Negative regression:** guard stamped two days ago -> false in both.

## FW-01 - `frostHarvestGateForField` has no live caller

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/water-operations.ts:718`
- **Why it matters:** a field-level delegate with parity assertions exists but nothing
  invokes it; the live harvest gate calls `frostHarvestGate` directly
  (`registry-work-order-harvest.ts:537,878`, `registry-work-orders.ts:682`). Dead code
  can drift from the live path while appearing authoritative.
- **Exact fix:** either route harvest gating through `frostHarvestGateForField` or delete
  it and keep `frostHarvestGate` as the single entry.
- **Positive regression:** harvest of a tender crop under forecast frost -> gate
  requires override through the live tool.
- **Negative regression:** hardy crop -> no gate.

## WF-01 (carry-over) - `buy_water_right` accepts but ignores `acres`

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/water.ts:267-295`;
  `src/farmbench/engine/water-rights.ts:245`
- **Why it matters:** `acres` is validated (`<= field.acres`) then discarded (listed in
  `ignoredArgs`); price (registry/water.ts:299) and right size (water-rights.ts:245) both
  use `field.acres`. Re-verified: **not a money exploit** - a caller cannot underpay or
  obtain a smaller-than-field right - but the accepted-then-ignored argument is
  misleading agent surface.
- **Exact fix:** either honour `acres` for a proportional right and price, or remove it
  from the schema and reject it explicitly.
- **Positive regression:** `acres = field.acres` -> unchanged behaviour.
- **Negative regression:** `acres < field.acres` -> explicit rejection or a genuinely
  smaller, cheaper right (not a silently ignored arg).

## FW-04 - Doc drift: `fieldWaterBudgetView` "no production caller" is stale

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/water-rights.ts:2026`; caller
  `src/farmbench/tools/registry/observability.ts:597`
- **Why it matters:** the prompt and `lat.md/land-water.md:67` describe the view as having
  no production caller; in current source it is a live read-only row in
  `get_field_status`. Not a code defect - a documentation drift that would mislead the
  next auditor.
- **Correction:** `lat.md/land-water.md:67` frames the view as advisory/read-only and never
  writing state (which remains true); the literal "no production caller" premise is in the
  prompt's section-5 guardrail. The caller at `tools/registry/observability.ts:597` is
  source-verified.
- **Exact fix:** update `lat.md/land-water.md` to state the view is consumed by
  `get_field_status` (read-only, never writes).
- **Positive regression:** `get_field_status` includes `fieldWaterBudget` for an
  irrigated field.
- **Negative regression:** no water tool is required to read it; the view performs no
  state write.

## Summary
- Critical: 0
- High: 0
- Medium: 0 (FW-03 corrected from Medium to Low)
- Low: 5 (FW-02, FW-01, WF-01, FW-04, FW-03)

## New findings (enhancement pass)

None. No additional source-verified defect was established.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| FW-03 | Corrected (Medium -> Low): public arm tool validates eligibility; engine-level default remains |
| FW-02 | Confirmed (Low): inline guard compare `agronomy.ts:1824-1828` vs `frostGuardActiveOn` `water-rights.ts:1959` |
| FW-01 | Confirmed (Low): `frostHarvestGateForField` `water-operations.ts:718`; live paths call `frostHarvestGate` (`registry-work-order-harvest.ts:537`, `registry-work-orders.ts:682`) |
| WF-01 | Confirmed (Low): `acres` validated then ignored; price and right use `field.acres` (`tools/registry/water.ts:267-300`, `water-rights.ts:245`) |
| FW-04 | Confirmed (Low): `fieldWaterBudgetView` caller `observability.ts:597`; `frostGuardActiveOn` callers `water-operations.ts:434`, `tools/registry/water-operations.ts:321` |

Enhanced counts: **0 Critical · 0 High · 0 Medium · 5 Low** (confirmed 4 / corrected 1 / invalidated 0 / new 0).
