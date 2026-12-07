# Findings and fixes — crop protection

## CP-01 — Standard label mode prices pollinator/high-wind exposure instead of blocking; PHI is dockage only

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `tools/registry/field-work.ts:357` (strict is opt-in); `engine/crop-operations.ts:1011-1026`; `engine/crop-completion-harvest.ts:642-666`
- **Why it matters:** In the default mode a bloom-stage spray without a pollinator notice still books (quality −10%), and harvesting inside PHI downgrades to sample grade rather than refusing the harvest. That is a compliance gap in the default path; strict mode is available but not default.
- **Exact fix:** default the spray tool to strict when the field is flowering with an apiary present, or emit a blocking `LABEL_VIOLATION` for pollinator exposure; add a harvest warning that names the active PHI and enabling tool before harvest is booked.
- **Positive regression:** flowering field with apiary + no notice → standard mode returns `LABEL_VIOLATION` (or books only with an explicit override), no inventory consumed.
- **Negative regression:** non-bloom field books normally in standard mode.

## CP-02 — No SKU-attributable economics

- **Severity:** Medium
- **Evidence class:** source-verified (absence)
- **Location:** spray ledger posts a single `crop_protection` account (`crop-operations.ts:883-919`); no per-product P&L/status
- **Why it matters:** An agent cannot evaluate whether a given SKU paid for itself; benefit flows only through aggregate pest pressure and yield.
- **Exact fix:** attribute applied litres/value and the treated field/acres to the product in work-order data, and expose a per-product season summary (cost, passes, resistance, damage, treated acres).
- **Positive regression:** two sprays of different SKUs report distinct cost/passes.
- **Negative regression:** a field with no sprays reports zeros, not fabricated values.

## CP-03 — Unlabeled crop-protection SKU silently bypasses max-rate and PHI

- **Severity:** Medium
- **Evidence class:** source-verified (latent; 5/5 labeled today)
- **Location:** `engine/application-constraints.ts:696-769`; guards `registry/field-work.ts:405-421`, `crop-completion-harvest.ts:657-658`
- **Why it matters:** `CROP_PROTECTION_LABELS[productId]` returns `undefined` for a new catalog SKU; the rate check, PHI check, plant-back and carryover are all skipped, so an unlabeled product has no ceiling.
- **Exact fix:** validate at catalog load that every `crop_protection` product id has a label (fail closed), and in the tool return `LABEL_MISSING` instead of proceeding when the lookup is undefined.
- **Positive regression:** adding a catalog SKU without a label fails load or is refused at spray time.
- **Negative regression:** all five existing SKUs continue to spray.

## CP-04 — REI is a hard-coded 12 hours at completion

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `engine/crop-operations.ts:1044-1046` (`const reiHours = 12`)
- **Why it matters:** Labels do not carry `reiHours`, so every product uses 12 h even though re-entry constraints are queried elsewhere (`application-constraints.ts:327-331`, `:641`). Product-specific REI cannot be expressed.
- **Exact fix:** add `reiHours` to `ProtectionLabel` and read `label.reiHours ?? 12` in the completion path.
- **Positive regression:** a product with a 24 h label sets a 24 h REI.
- **Negative regression:** a product without a value still uses 12 h.

## CP-05 — Stale `applySpray` premise in prompt/notes

- **Severity:** Low
- **Evidence class:** source-verified (vs historical prompt)
- **Location:** prompt section 3/4 vs live `createSprayWorkOrder` (`tools/registry-work-orders.ts:1790`), `applySprayWorkOrder` (`engine/crop-operations.ts:1277`), `resistanceFactorAfterSpray` (`engine/application-constraints.ts:1805`)
- **Why it matters:** An audit that searches for `applySpray` finds nothing and could wrongly conclude the mechanic is missing.
- **Exact fix:** update the prompt/design note to the live handler names.
- **Positive regression:** the note links resolve to existing symbols.
- **Negative regression:** a doc test fails when a referenced symbol no longer exists.
