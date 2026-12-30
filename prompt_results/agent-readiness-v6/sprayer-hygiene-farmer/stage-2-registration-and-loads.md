# Stage 2 — Registration and loads

**Goal:** `manage_sprayer action=register` / `inventory` (`M/A/E`) for machine and pesticide records — mode-of-action mapping, duplicate/cap handling, quantity/shelf-life units, and the link between stored pesticide and actual spray inventory.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1`; opening — canonical catalog opening; horizon — 365 days; no dispatcher probe. Evidence class: `source-verified`.

## Public surface trace

| Gate | Tool / schema | Registration & availability | Handler | Engine mutation | Persisted / invariants | Observation | Ledger / NAV |
|---|---|---|---|---|---|---|---|
| Register sprayer | `manage_sprayer action=register`; schema `{action, machineId/machine_id, legal, fieldId/field_id, apiaryId/apiary_id, productId/product_id, quantityL, shelfLifeDays}` | `sprayerHygieneToolEntries` order 93.1, `field_work`, `M/A/E`; always admitted | `registerSprayer(state, machineId, clock)` | appends `{machineId}` to `hygiene.machines` (creates seam when absent) | `assertSprayerHygieneState`: ≤12 machines, unique ids, non-empty id, known `PRODUCT_MODE` when residue present | `sprayerHygieneAlerts` for residue only; status lists machines | none |
| Mode-of-action map | `PRODUCT_MODE` | constant | `productMode(productId)` | static | — | — | — |
| Inventory pesticide | `manage_sprayer action=inventory` | same entry | `inventoryPesticide(state, productId, quantityL, shelfLifeDays, clock, unitCost)` | appends `{productId, quantityL, expiryYearIndex, expiryDay, storedYearIndex, storedDay}` | ≤24 storage records (FIFO slice); `quantityL > 0`, `expiryDay` 1..365; no cap on `quantityL`/`shelfLifeDays` | expired record → `sprayerhygiene:expired:<product>`, enabling `manage_sprayer inventory` | `crop_protection` debit / `cash` credit, `quantityL × unitCost` |

## Behaviours verified

| Check | Result | Evidence |
|---|---|---|
| Machine must exist and be delivered | yes — `MACHINE_NOT_FOUND` / `MACHINE_NOT_DELIVERED` | `source-verified` |
| Machine must be spray-capable | yes — `equipmentId?.includes('sprayer')`, else `VALIDATION_ERROR` | `source-verified` |
| Duplicate registration | refused with `ALREADY_CONTAINED` (semantically wrong code, SH-13) | `source-verified` |
| 12-machine cap | `RECORD_CAP_EXCEEDED` | `source-verified` |
| Registration opt-in / effect on gate | **gate is opt-in**: with no machine record `changeoverReason` returns `undefined`, so an unregistered sprayer skips the changeover gate entirely (SH-03) | `source-verified` |
| Pesticide mode/units | `productMode(productId)` required; `quantityL` finite and > 0; `shelfLifeDays` `Math.max(1, Math.floor(...))` | `source-verified` |
| Shelf-life absolute-day arithmetic across year rollover | yes — `expiryOrdinal = year*365 + day + shelfDays`, then decomposed; invariant requires `expiryDay` 1..365 | `source-verified` |
| Pricing source | tool resolves `catalog.products[productId].base_price.amount_cents`; falls back to `PESTICIDE_STORAGE_CENTS_PER_L = 1200` when absent | `source-verified` |
| Storage ↔ real inventory link | **absent**: `inventoryPesticide` never creates/consumes an `inventory` lot; `applySprayWorkOrder` consumes `state.inventory` only; `storageEfficacyFactor` is global per product id | `source-verified` |
| Caller controls quantity / shelf life | yes — `quantityL` and `shelfLifeDays` are caller numbers; no upper bound, no verification against purchases (SH-02) | `source-verified` |
| Deeper `provenance-integrity` check | hygiene state sits in `extendedSystems`, included in canonical state hash/snapshot, no external file | `source-verified` |

## Stage verdict

**Partially functional.** Registration and the mode/cap handling are correct and bounded, and the shelf-life arithmetic is year-rollover safe. The pesticide-storage half is a decorative record: it is not linked to the inventory lots that sprays actually consume, and the caller supplies quantity and shelf life freely (SH-02). A sprayer that is never registered skips all hygiene gates (SH-03).

## Relevant source symbols

`src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` · `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE` · `#productMode` · `#registerSprayer` · `#inventoryPesticide` · `#PESTICIDE_STORAGE_CENTS_PER_L` · `#MAX_SPRAYER_MACHINES` · `#MAX_STORAGE_RECORDS` · `#STORAGE_EFFICACY_HALF_LIFE_DAYS` · `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState`
