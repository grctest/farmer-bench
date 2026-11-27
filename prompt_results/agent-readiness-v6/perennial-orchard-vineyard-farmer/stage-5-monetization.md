# Stage 5 — Monetization

Stage verdict: **Not functional** for a block established in the scored season. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified** (arithmetic impossibility; dispatcher success not probed).

## Scope

`harvest_perennial_block` → `sell_perennial_fruit`: fruit-lot grade/value, caller-price rejection, lien gate, inventory consumption, cash posting, and rejection before bearing or after the annual harvest.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` orders 150.5/150.55 | both `field_work`, `M/A/E`, one each |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS` | `fieldId`, `lotId/lot_id` admitted; no price arg |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | no caller price reaches `sellPerennialFruitLot` |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` sell invoke | passes only `lotId` and clock |
| Engine mutation | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#isPerennialCropId` | price = `lot.valueCents / lot.quantity`; calls `sellSpotLot`; filters consumed lot |
| Scheduler / Night caller | none (synchronous sale) | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | integer quantity/price guard via `Number.isSafeInteger` |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | sale result exposes grade, revenue, price |
| Ledger / NAV / scoring | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` | cash debit / crop-sales credit once |

## Positive path (reachable only on a pre-bearing or multi-year block)

`sellPerennialFruitLot` finds a lot whose `productId` is an orchard id and `quantity > 0`, checks `lienSaleGuard`, derives `priceCentsPerUnit` from the recorded book value (no caller mark), calls `sellSpotLot` at full lot quantity, and removes the consumed lot. Returns `grade` and `revenueCents`.

## Negative / guard path

`NO_SUCH_LOT` for missing/non-perennial/zero-quantity lots, `SALE_REQUIRES_LIEN_RELEASE` under lien, `INVALID_SALE` for non-safe-integer or non-positive price. **Horizon blocker:** `harvestBlock` returns `NOT_BEARING` for `age < bearingAgeYears`; `age = yearIndex - establishedYearIndex + 1` is at most 1 within a single 365-day run while every profile requires 3–5, so no lot exists to sell for this persona.

## Findings

- **F17-01 (High, shared with stage 7):** bearing ages 3–5 make the advertised harvest/sale stage unreachable within one season. Fix is a product decision (fast-bearing profile or multi-year scoring), not a dispatcher change.
