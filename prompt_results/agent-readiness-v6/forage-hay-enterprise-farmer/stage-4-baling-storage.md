# Stage 4 - Baling and storage

Verdict: **Partially functional**.

Goal: schedule `bale_forage` with maturity/salvage gates, storage cost, quantity/value, a provenance lot plus an ordinary `hay` inventory lot, unique ids and Night spoilage synchronization.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Bale scheduling | `manage_forage action=schedule operation=bale_forage` (`src/farmbench/tools/registry-work-order-forage.ts:53`) with a forage plan requirement | source-verified |
| Maturity/salvage | `forageBaleQualityFactor` (`src/farmbench/engine/forage.ts:982`), `forageCutBlockReason` | source-verified |
| Storage | `FORAGE_STORAGE` profiles, capacity `FORAGE_STORAGE_CAPACITY_KG` (`:1090`) | source-verified |
| Lots | forage lot record with `inventoryLotId` plus the ordinary hay lot (`availableForageKg` binds them, `:1535`) | source-verified |
| Unique ids | forage lot ids from persisted allocation; `MAX_FORAGE_LOTS` 24 | source-verified |
| Night spoilage | `advanceForageNight` (`:773`) draws on the `forage.spoilage` stream and consumes inventory (`consumeInventoryQuantity`, :48-49) - **without** a ledger loss posting | source-verified |
| Combustion loss | the combustion branch posts a balanced `losses`/`inventory` entry (`:65-98`) | source-verified |
| Test revaluation | inventory lot revalued from RFV (`:154-159`) | source-verified |

## Gate Results

- Exposed/reachable/executed: pass.
- Effective: **partial** - spoilage reduces feed but leaves the books carrying the lost value (F23-A), so NAV is overstated after spoilage.
- Observable: pass - loss shown in the forage record.
- Settled/durable: **partial** - only combustion losses settle.
- Repeatable: pass.

Finding: F23-A (Low).
