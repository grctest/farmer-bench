# Stage 8 — Sale and outlet gates — Grape vineyard block

Verdict: **Fully functional (source-verified)**. Entity: `grape`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Handler | `sellPerennialFruitLot` (`engine/perennial-blocks.ts:555-645`) rejects non-perennial, empty or zero-quantity lots (`NO_SUCH_LOT`) and applies `lienSaleGuard` (`SALE_REQUIRES_LIEN_RELEASE`, `:586-589`). | source-verified |
| Price authority | `priceCentsPerUnit = round(lot.valueCents / lot.quantity)` (`:590`); no caller quote argument exists in the tool (`tools/registry/perennial-blocks.ts:360-372`). | source-verified |
| Settlement | One `cash` debit and `crop_sales` credit; inventory consumed via `consumeInventoryQuantity` (`:602-629`). | source-verified |
| Other outlets | `sellSpotLot` requires `marketPrice > 0`; `marketCrop('grape')` maps to `grape` and `marketPrice` returns 0 for unpriced fruit, so spot/graded outlets throw `UNPRICED_CROP` and cannot bypass the lien gate. | source-verified |
| Money mint | Caller-supplied price is impossible through the public tools; the only price is the recorded book value. | source-verified |

## Findings touching this stage

- No open finding specific to this stage.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.
