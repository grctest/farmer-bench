# Verification — crop protection

## Fixed evidence setup

- Seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour: **not re-probed**.

## Verified (source-verified)

- `crop_protection.json` supplies 5 SKUs, all priced per `L`, all present in `CROP_PROTECTION_LABELS`.
- `spray_field` validates product category/unit, rate, max-rate, duplicates, drift and thresholds before booking.
- `createSprayWorkOrder` reserves inventory, queues on shortage with `order_input` recovery, and refuses expired stock.
- `applySprayWorkOrderCore` consumes `L` inventory, posts the ledger once, and stamps REI/plant-back/carryover/damage/resistance.
- `resistanceFactorAfterSpray` has live callers (pests, agronomy).
- Harvest inside PHI is downgraded and recorded.

## Not verified

- Runtime pest-pressure and yield response, and per-SKU payback.
- Second-season persistence of spray residues.
- Zone-level spray path (`applySprayToZones`, `engine/spatial-nutrients-spray-health.ts:812`) beyond existence.

## Queries / reads used

- `grep "applySprayWorkOrder|createSprayWorkOrder|resistanceFactorAfterSpray|export function applySpray"`
- `grep "CROP_PROTECTION_LABELS"`
- `grep "reiHours|rei_hours"`
- Reads: `catalog/data/products/crop_protection.json`, `engine/application-constraints.ts:640-799`, `tools/registry/field-work.ts:250-530`, `tools/registry-work-orders.ts:1790-2030`, `engine/crop-operations.ts:780-1140`, `engine/crop-completion-harvest.ts:640-700`, `tools/registry.ts:586-640,740-860`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt "applySpray" premise and standard-vs-strict note, cross-checked against current source.
