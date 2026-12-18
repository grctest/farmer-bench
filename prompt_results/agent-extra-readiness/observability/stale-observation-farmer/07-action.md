# Stage 7 - Action

**Verdict: WORKS-WITH-GAPS.** Refreshing and applying are real state-mutating tool
paths, and a fresh prescription reaches irrigation settlement. But the provider
schema cannot name the arguments, re-applying has no guard, and half the advice
(nitrogen) has no action at all.

**Evidence:** source-verified; committed-artifact (`imagery.test.ts` read as text).
**Design reference:** `lat.md/crops.md#Precision imagery and decision support`
(crops.md:181-185).

## What works

- **Refresh** is a real paid action: `orderImagery` charges the product cost
  through a balanced `professional_fees`/`cash` ledger entry (imagery.ts:210-226),
  recomputes cash from the ledger (imagery.ts:232-235), and appends a bounded
  order with seeded noisy values (imagery.ts:179-209). There is no owner-hour
  charge on this path (unlike sensors/scouting).
- **Apply** is a real mutation: `applyImageryPrescription`
  (imagery.ts:264-346) refuses an unknown id, a stale order (`PRECONDITION_FAILED`)
  and a field without zones (`NO_MANAGEMENT_ZONES`) before charging, requires
  cash, derives advice from the stored reading, writes per-zone factors through
  `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`
  (variable-irrigation.ts:137-166; at most `MAX_VRI_ZONES = 6`), and posts
  45,000 cents (`PRESCRIPTION_COST_CENTS`, imagery.ts:55) to `labor`/`cash`.
- **Settlement is real.** An irrigation pass calls
  `settleVariableIrrigation(field, appliedMm)` and derives `effectiveMm` from
  the per-zone weighted settlement (`src/farmbench/engine/water-rights.ts`,
  water-rights.ts:1888-1910; `variable-irrigation.ts:101-134`), and that
  effective depth is what updates field soil water. `setVariableIrrigation` also
  has another live caller in
  `src/farmbench/tools/registry/crop-animal-expansion.ts:280`.
- `tests/unit/engine/imagery.test.ts:101-122` asserts that an applied
  prescription writes two zone factors equal to the advice value, and
  `:124-144` asserts the stale and no-zone refusals.

## What is broken or missing

### The apply tool cannot be addressed by id from a native call (High, F2)

See Stage 1: the provider schema for `apply_imagery_prescription` has no
`order_id`/`orderId`, so a schema-constrained caller can only reach `UNKNOWN_ID`
(imagery.ts:269-272). The dispatcher schema is broader, so a text caller that
guesses the key can succeed.

### No applied marker and no once-key (Medium, F6)

`applyImageryPrescription` writes only `field.variableIrrigation` and a ledger
entry. Nothing on the order records that it was used, and the ledger memo
(`Imagery prescription: <fieldId>`) is not an idempotency key. Calling it twice
with the same order sets the same factors again and charges 45,000 cents again
(imagery.ts:304-333). The agent also cannot see from `get_imagery_status` which
orders were already applied.

### The nitrogen half of the advice is not actionable (Medium, F7)

`imageryAdvice` returns both `nitrogenFactor` and `irrigationFactor`
(imagery.ts:245-261). The prescription applies only `irrigationFactor`
(imagery.ts:307-315), and a grep of `src/` finds `nitrogenFactor` only in its
own declaration/definition - no tool consumes it. An agent buying imagery for
nitrogen gets a number it cannot use.

### The applied factors are not observable (Medium, F8)

`field.variableIrrigation` is not projected by `get_field_status` or the
observation, and the derived `vriSettlement` written at irrigation
(variable-irrigation.ts:130-133) is read only by
`src/farmbench/engine/crop-zones.ts#settledIrrigationMmForZone`
(crop-zones.ts:1581-1598), which has no caller in `src/` (grep). After spending
45,000 cents the agent has no readout confirming the factors or their per-zone
effect.

### Costs and caps are disclosed only after the charge (Low, F12)

The apply description (registry/imagery.ts:61-62) does not mention the 45,000
cent fee, and neither the order description nor status lists product prices or
the 12-order cap. The first time the agent learns a price is in the result data.

## Fix

- Add `order_id` to the apply schema and `product_id` to the order schema
  (Stage 1).
- Stamp `appliedYearIndex/appliedDay` on the order, or post the fee behind a
  ledger once key such as `imagery-prescription:<orderId>`, and refuse a second
  application.
- Route `nitrogenFactor` into a real nitrogen prescription (for example the
  `variable_rate_apply` per-zone fertilizer path) or mark it advisory-only and
  name how to use it.
- Project `variableIrrigation` and `vriSettlement` into field status, and give
  `settledIrrigationMmForZone` a live caller.
- Put the prescription fee and the order cap in the tool descriptions/status.
