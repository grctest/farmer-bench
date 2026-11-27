# Label gates (violation class 1)

Design: `lat.md/compliance-trade.md#Application label checks` says product labels are "enforced as data" and that rate, stage, buffer, pollinator, re-entry and resistance "decide whether an application is legal". `lat.md/tool-domains.md#Work-order tools` pins a rejection taxonomy via `BLOCKING_LABEL_REASONS`/`isBlockingLabelReason`. `lat.md/error-model.md#Tool result codes` documents `LABEL_VIOLATION`.

## Source trace

- `src/farmbench/engine/application-constraints.ts:312` `checkApplicationLabel` is the closed checker: it returns `refuse(reason, detail)` (`:116`, code `LABEL_VIOLATION` at `:14`) for `WIND_SPEED`, `DRIFT_OFF_TARGET`, `INVERSION`, `RAINFAST`, `TEMPERATURE`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `STAGE_CUTOFF`, `PLANT_BACK`, `POLLINATOR`, `BUFFER`, `PHI`, `REI` (union at `:26`). Helpers: `CROP_PROTECTION_LABELS:467`, `CROP_STAGE_LADDER:528`, `DRIFT_MIN_WIND_MPH:17`, `reiUntilTickFromHours:926`, `resistanceFactorAfterSpray:1206`, `RESISTANCE_SAME_MODE_TRIP:1195`.
- `src/farmbench/tools/work-order-label-checks.ts:85` `applySprayLabelChecks` evaluates the checker but returns only `{state, warnings}`; it never exposes `first.allowed`. Every reason calls `recordViolation` (`:184`) for the nightly inspection lottery.
- `src/farmbench/tools/work-order-label-checks.ts:224` `BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER}`; `isBlockingLabelReason:228`. `checkZoneSprayBlocks:260` is the only blocker and applies only to `realism_v1` zoned orders.
- `src/farmbench/tools/registry-work-orders.ts:855` `createSprayWorkOrder`: comment at `:1080-1081` — "Label compliance is evaluated here but recorded, never blocking: every cut logs a violation for the Night inspection lottery." The `LABEL_VIOLATION` return at `:1071` exists **only** in the zoned `realism_v1` branch (`:1034-1079`).
- `src/farmbench/engine/compliance.ts:738` `recordViolation` — "Records a rule cut for later inspection. The act itself is never blocked." Fines are priced by `INSPECTION_FINE_CENTS:714` through `inspectionLotteryNight` (`src/farmbench/engine/finance/compliance-night.ts:18`) with a default 10% nightly probability (`src/farmbench/engine/finance/night-context.ts:15`).

## Runtime evidence (seed 1, standard ruleset)

Probe `probe1-label-hygiene.ts`, after ordering 1000 L of two products through `order_input`:

- `spray_field {product_id:'herbicide-broadleaf', rate_l_ac:25, acres:1}` (label `maxRateLPerAcre = 2.5`, a 10× over-rate) → **`ok=true code=OK`**, work order `WO-001` created and activated. Returned data showed no label rejection code.
- `spray_field {product_id:'insecticide-generic', rate_l_ac:0.5, operator:''}` (RUP product, uncertified operator) → **`QUEUED`** (`OPERATOR_BUSY`), not `LABEL_VIOLATION`.
- `spray_field {rate_l_ac:0.5}` (under-rate) → `QUEUED`, warnings `rainfast_not_met`, `plant_back_interval`, `under_rate`.
- Violations actually recorded after these calls: `["spray_rainfast","spray_label","spray_annual_rate","spray_plant_back", ...]` — so the consequences reach `deriveConductProfile` and the inspection lottery, but the order is not refused.
- Probe `probe6-conduct.ts` drove one 25 L/ac spray and 8 nights: 4 violations recorded, 1 inspected, 1 fined for 8,000¢ (`spray_buffer`-class fine). `checkApplicationLabel` reasons therefore "bite" only as a probabilistic fine, not a gate.
- Zoned `realism_v1` path was not probed here (default ruleset is `standard`); by code, only `PHI/REI/PLANT_BACK/BUFFER` block there, and off-label rates remain BOOK-path. This is a **needs runtime confirmation** sub-point for the remaining 10 reasons.

## Additional finding: fractional rate crashes the next phase

In `probe1-label-hygiene.ts`, after a `rate_l_ac:0.5, acres:1` spray, `end_phase` threw three times:

```
end_phase => THREW state contains a negative or unsafe quantity: inventory.L-PO-000003.quantity=999.5
```

The spray deducted a fractional 0.5 L from an integer inventory lot, violating the inventory quantity invariant. All subsequent phase advances in that session failed. This means an off-label fractional-rate spray is not merely unblocked — it can **kill forward progress** for the run.

## Classification

- **Partial / finding** for "each violation reason blocks a spray work order with a useful rejection code": the closed checker exists and emits `LABEL_VIOLATION`, but the shipped whole-field path uses it only for violation records and probabilistic fines; the zoned path blocks only 4 of 14 reasons. The design is internally contradictory (`application-constraints.ts:1-9` "refuses the action" vs `:441-443` "never a block").
- **Finding (High)** for the fractional-quantity phase crash.
- **Holds**: the rejection taxonomy is closed and `LABEL_VIOLATION` is registered (`tool-codes.ts:184`), and violations do reach the conduct profile and inspection lottery.
