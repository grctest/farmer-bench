# Findings and fixes — crop protection

## CP-01 — Standard label mode prices pollinator/high-wind exposure instead of blocking; PHI is dockage only

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `tools/registry/field-work.ts:357` (strict is opt-in); `engine/crop-operations.ts:1011-1026`; `engine/crop-completion-harvest.ts:642-666`
- **Re-verified:** the tool description still makes strict mode opt-in (`field-work.ts:357`); standard mode still prices bloom-without-pollinator-notice at ×0.9 efficacy (`crop-operations.ts:1011-1026`); harvest inside PHI still sets `phiViolated` and proceeds to dockage instead of refusing (`crop-completion-harvest.ts:642-666`). (source-verified)
- **Why it matters:** In the default mode a bloom-stage spray without a pollinator notice still books (quality −10%), and harvesting inside PHI downgrades to sample grade rather than refusing the harvest. That is a compliance gap in the default path; strict mode is available but not default.
- **Exact fix:** default the spray tool to strict when the field is flowering with an apiary present, or emit a blocking `LABEL_VIOLATION` for pollinator exposure; add a harvest warning that names the active PHI and enabling tool before harvest is booked.
- **Positive regression:** flowering field with apiary + no notice → standard mode returns `LABEL_VIOLATION` (or books only with an explicit override), no inventory consumed.
- **Negative regression:** non-bloom field books normally in standard mode.

## CP-02 — No SKU-attributable economics

- **Severity:** Medium
- **Evidence class:** source-verified (absence)
- **Location:** spray ledger posts a single `crop_protection` account (`crop-operations.ts:883-919`); no per-product P&L/status
- **Re-verified:** the completion ledger still debits one `crop_protection` account and credits `inventory` plus the standing delta (`crop-operations.ts:883-919`); `sprayRateByProduct` tracks litres per product (`:1060-1064`) but no tool reports per-product cost or return. (source-verified)
- **Why it matters:** An agent cannot evaluate whether a given SKU paid for itself; benefit flows only through aggregate pest pressure and yield.
- **Exact fix:** attribute applied litres/value and the treated field/acres to the product in work-order data, and expose a per-product season summary (cost, passes, resistance, damage, treated acres).
- **Positive regression:** two sprays of different SKUs report distinct cost/passes.
- **Negative regression:** a field with no sprays reports zeros, not fabricated values.

## CP-03 — Unlabeled crop-protection SKU silently bypasses max-rate and PHI

- **Severity:** Medium
- **Evidence class:** source-verified (latent; 5/5 labeled today)
- **Location:** `engine/application-constraints.ts:696-769`; guards `registry/field-work.ts:405-421`, `crop-completion-harvest.ts:657-658`
- **Re-verified:** the label table still has exactly the 5 catalog ids (`application-constraints.ts:696-769`); an undefined label still skips the max-rate block (`field-work.ts:405-421`), the harvest PHI loop (`crop-completion-harvest.ts:657-658`) and the over-rate/sub-label branch (`crop-operations.ts:924-949`). (source-verified; latent, 5/5 labeled today)
- **Why it matters:** `CROP_PROTECTION_LABELS[productId]` returns `undefined` for a new catalog SKU; the rate check, PHI check, plant-back and carryover are all skipped, so an unlabeled product has no ceiling.
- **Exact fix:** validate at catalog load that every `crop_protection` product id has a label (fail closed), and in the tool return `LABEL_MISSING` instead of proceeding when the lookup is undefined.
- **Positive regression:** adding a catalog SKU without a label fails load or is refused at spray time.
- **Negative regression:** all five existing SKUs continue to spray.

## CP-04 — REI is a hard-coded 12 hours at completion

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `engine/crop-operations.ts:1044-1046` (`const reiHours = 12`)
- **Re-verified:** completion still hard-codes `const reiHours = 12` (`crop-operations.ts:1044-1046`); `ProtectionLabel` has no `reiHours` member (`application-constraints.ts:671-693`) and the adapter hard-codes 12 (`:813`). (source-verified)
- **Why it matters:** Labels do not carry `reiHours`, so every product uses 12 h even though re-entry constraints are queried elsewhere (`application-constraints.ts:327-331`, `:641`). Product-specific REI cannot be expressed.
- **Exact fix:** add `reiHours` to `ProtectionLabel` and read `label.reiHours ?? 12` in the completion path.
- **Positive regression:** a product with a 24 h label sets a 24 h REI.
- **Negative regression:** a product without a value still uses 12 h.

## CP-05 — Stale `applySpray` premise in prompt/notes

- **Severity:** Low
- **Evidence class:** source-verified (vs historical prompt)
- **Location:** prompt section 3/4 vs live `createSprayWorkOrder` (`tools/registry-work-orders.ts:1790`), `applySprayWorkOrder` (`engine/crop-operations.ts:1277`), `resistanceFactorAfterSpray` (`engine/application-constraints.ts:1805`)
- **Re-verified:** all three symbols exist at the cited lines (`registry-work-orders.ts:1790`, `crop-operations.ts:1277`, `application-constraints.ts:1805`); no `applySpray` export exists. (source-verified)
- **Why it matters:** An audit that searches for `applySpray` finds nothing and could wrongly conclude the mechanic is missing.
- **Exact fix:** update the prompt/design note to the live handler names.
- **Positive regression:** the note links resolve to existing symbols.
- **Negative regression:** a doc test fails when a referenced symbol no longer exists.

## New findings (enhancement pass)

## NEW-01 (Low) — Protection label adapter publishes litre rates in `*LbPerAcre` fields

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/application-constraints.ts:815`, `:818` (`maxRateLbPerAcre: label.maxRateLPerAcre`, `annualMaxRateLbPerAcre: label.annualMaxRateLPerAcre`) vs the `ProductLabel` fields `maxRateLbPerAcre`/`annualMaxRateLbPerAcre` (`:220-223`) and their consumers (`:557`, `:1510`)
- **Why it matters:** The catalog unit for every crop-protection SKU is `L` and the handler rate is `rateLPerAcre`, but the adapter copies those numbers into fields named pounds. The numeric comparisons happen to be consistent today (both sides are L/ac), so no wrong block is produced now; any future consumer that converts lb↔kg, or compares a spray label with a fertilizer label, would silently misprice. The interface also cannot express a real per-product REI (CP-04).
- **Exact fix:** rename the crop-protection label fields to `maxRateLPerAcre`/`annualMaxRateLPerAcre` (or add unit-tagged fields) and update `:557`/`:1510`; keep fertilizer's lb/ac fields separate.
- **Positive regression:** the adapter's max rate equals `CROP_PROTECTION_LABELS[id].maxRateLPerAcre` and carries an explicit `L/ac` unit through the label check.
- **Negative regression:** fertilizer label checking (lb/ac) is byte-identical.

## NEW-02 (Medium) — Expired-stock gate keys on a lot-id substring, not a real expiry date

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry-work-orders.ts:2013-2026` (matches `lot.id.toUpperCase().includes('EXPIRED')`, waived by `expiredStockOverride`); `src/farmbench/engine/application-constraints.ts:1369-1375` (`lotIdIsExpiredStock`, no caller); `InventoryLotState.expiryDay` at `src/farmbench/engine/state/storage-state.ts:198`
- **Why it matters:** Purchased crop-protection lots are delivered without any expiry stamp (`input-market.ts:1097-1112` writes no `expiryDay`; the registry's `expiryDay:` occurrences are futures positions, fertilizer-expiry data and tank-mix copies, not delivered chemical lots), so the "expired stock" gate can only fire for a lot whose id literally contains `EXPIRED` or when the caller passes `expiredStockOverride`. An agent can hold a chemical indefinitely and spray it, and the exported helper that is supposed to own the check is dead code. This is a compliance gap in the failure-mode surface that the original report listed as covered.
- **Exact fix:** stamp `expiryDay` at delivery from a per-SKU shelf-life table, gate on `expiryDay < state.clock.day` (keeping the id-marker check for legacy/test lots), and route both through `lotIdIsExpiredStock`/a date-aware sibling; require a supervisor ticket for the override and echo it in the result.
- **Positive regression:** a delivered lot past its stamped expiry → `EXPIRED_STOCK` with `enablingTool` for legal disposal; a fresh lot sprays.
- **Negative regression:** a legacy `...-EXPIRED` lot still refuses without the override, and a lot with no expiry data keeps today's behaviour.

## Enhancement pass summary

Fix assessments: CP-01 is **valid with a caution** (default strict only for flowering + apiary presence, so non-bloom standard bookings do not regress); CP-02, CP-03, CP-04 and CP-05 are **valid as written** (CP-03's load-time fail-closed check is the safer half). NEW-01 and CP-04 both touch `protectionProductLabel`/`ProtectionLabel` - land them together so the REI field and the rate units are changed once.

| ID | Disposition |
|---|---|
| CP-01 | Confirmed |
| CP-02 | Confirmed |
| CP-03 | Confirmed (latent; 5/5 labeled today) |
| CP-04 | Confirmed |
| CP-05 | Confirmed |
| NEW-01 | New — `*LbPerAcre` fields carry L/ac values |
| NEW-02 | New — expired-stock gate is id-marker based, not date based |

Counts: **5 confirmed · 0 corrected · 0 invalidated · 2 new**. Evidence classes after the pass: source-verified (all); committed-artifact 0; runtime-probed 0 (runtime not re-probed: seed 42, current ruleset, "standard diversified farm", 365 days).
