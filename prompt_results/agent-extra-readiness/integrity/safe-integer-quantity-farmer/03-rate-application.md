# Stage 3 — Rate application

## Question

Do per-acre application rates produce non-negative integer quantities after rounding?

## Intended contract (docs)

`lat.md/crops.md#Nutrients and fertilizer` (line 39) says fertilizer rates convert to nutrient applications through `[[src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication]]`. `lat.md/nutrient-herd-detail.md#Recommendations` (lines 13–17) publishes per-acre nitrogen guidance. `lat.md/invariants.md#Invariant hub` (line 11) claims a non-negative safe-integer sweep; the audit prompt (§3.3) expects whole-unit quantities after per-acre rates.

## What works

- `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` converts product rates to N/P/K, and work orders go through `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:1297`), which settles into state through the invariant-checked tick.
- `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` enforces a positive finite `rateLbPerAcre` (`invariants.ts#assertWorkOrders:507-516` requires `rateLbPerAcre > 0`), so negative rates are rejected before settlement.
- Inventory lots consumed by a rate (fertilizer `lb` lots) are decremented with `Math.round`-derived `take` and remain safe integers: e.g. `crop-operations.ts:337-351` uses `Math.round((lot.valueCents * take) / lot.quantity)` for value and `lot.quantity - take` where `take = Math.min(lot.quantity, remaining)`.

## What is broken or missing for an AI agent

- **The stored application quantity is a raw float.** `src/farmbench/engine/compliance.ts#completedFertilizerApplications:59` computes `const quantityLb = order.acres * order.effectData.rateLbPerAcre;` and validates only `Number.isFinite(quantityLb) && quantityLb > 0` (line 60). `src/farmbench/engine/crop-operations.ts:173` repeats `const quantityLb = effectData.rateLbPerAcre * order.acres;` with no rounding. These records are written into the annual nitrogen application filing by `src/farmbench/tools/registry/compliance.ts#fileAnnualNitrogenApplicationRecords:348-429`.
- **Seed-1 probe result:** with `acres=40.5` and `rateLbPerAcre=100.5`, `completedFertilizerApplications` returns `quantityLb: 4070.25` — `quantityLbIsInteger: false`, `quantityLbIsSafeInteger: false` (`rate.ts` probe). That is a fractional quantity stored in a compliance record produced by a normal per-acre rate.
- **The hub codifies the float, it does not round it.** `src/farmbench/engine/state/invariants.ts:266-271` requires `application.quantityLb === application.acres * application.rateLbPerAcre` exactly, so the invariant actively expects the fractional product rather than a whole-unit value.
- `acres` itself is deliberately exempt from the safe-integer sweep (`invariants.ts#assertNonNegative` marks `workOrders.*.acres` and `fields.*.acres` as `fractionalLabels`, lines 946–960), so fractional acreage × fractional rate is a supported input combination that yields a fractional stored quantity.

## Fix

1. Quantize at the source: in `completedFertilizerApplications` (`compliance.ts:59`) and `crop-operations.ts:173`, set `quantityLb = Math.round(acres * rateLbPerAcre)` (or `toScaledInteger(...,1)`) and keep a separate `unrounded` field only if agronomic accuracy needs it.
2. Update `invariants.ts:266-271` to require `Number.isSafeInteger(application.quantityLb)` and compare against the rounded product (with a tolerance for the float multiply), instead of exact float equality.
3. Add a regression test for a fractional-acre, fractional-rate work order asserting the filed `quantityLb` is a non-negative safe integer; update `lat.md/nutrient-herd-detail.md` to state the rounding rule.

## Evidence citations

`src/farmbench/engine/compliance.ts#completedFertilizerApplications:37-83` (line 59), `#nitrogenApplicationsForYear:86-95`; `src/farmbench/engine/crop-operations.ts:173-177`; `src/farmbench/engine/state/invariants.ts:266-271`, `#assertNonNegative:946-960`; `src/farmbench/tools/registry/compliance.ts#fileAnnualNitrogenApplicationRecords:348-429`; probe `rate.ts` (`rateApplication`).
