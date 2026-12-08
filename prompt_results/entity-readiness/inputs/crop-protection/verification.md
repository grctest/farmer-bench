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

## Enhancement pass

Same fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days); runtime **not re-probed**.

### Re-verified against current source

- CP-01: strict mode still opt-in (`field-work.ts:357`); standard bloom pricing (`crop-operations.ts:1011-1026`); PHI is dockage (`crop-completion-harvest.ts:642-666`).
- CP-02: single `crop_protection` ledger account (`crop-operations.ts:883-919`); no per-SKU P&L tool.
- CP-03: 5 catalog SKUs, 5 labels (`application-constraints.ts:696-769`); an undefined label still skips max-rate, PHI and over-rate/sub-label logic (`field-work.ts:405-421`, `crop-completion-harvest.ts:657-658`, `crop-operations.ts:924-949`).
- CP-04: `reiHours = 12` at completion (`crop-operations.ts:1044-1046`); adapter hard-codes 12 (`application-constraints.ts:813`); `ProtectionLabel` has no REI field (`:671-693`).
- CP-05: `createSprayWorkOrder` (`registry-work-orders.ts:1790`), `applySprayWorkOrder` (`crop-operations.ts:1277`) and `resistanceFactorAfterSpray` (`application-constraints.ts:1805`) all exist; no bare `applySpray` export.
- New: the adapter copies L/ac rates into `*LbPerAcre` fields (`application-constraints.ts:815`, `:818`) → NEW-01.
- New: the expired-stock gate matches a lot-id substring and never reads a date (`registry-work-orders.ts:2013-2026`); `lotIdIsExpiredStock` (`application-constraints.ts:1369-1375`) has no caller, and purchased chemical lots carry no `expiryDay` (`input-market.ts:1097-1112`, `storage-state.ts:198`) → NEW-02.

### Could not be verified

- Runtime pest-pressure/yield response, per-SKU payback, second-season residue persistence, zone spray path beyond existence, dispatcher success (no probe).

### Queries / reads used in this pass

- Grep: `reiHours`, `maxRateLbPerAcre`, `annualMaxRate`, `phiDays`, `pesticidePhiUntil`, `export function applySpray`, `EXPIRED`, `lotIdIsExpiredStock|EXPIRED_LOT_MARKER`, `expiryDay:`.
- Reads: `engine/application-constraints.ts:640-840,1790-1829`, `engine/crop-operations.ts:860-1117,1268-1287`, `engine/crop-completion-harvest.ts:625-684`, `tools/registry/field-work.ts:320-447`, `tools/registry-work-orders.ts:1780-1799`, `catalog/data/products/crop_protection.json`.

### Evidence-class summary after the pass

- source-verified: all findings and stage claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt premises only.
