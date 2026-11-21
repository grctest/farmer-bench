# Stage 6 — Marketing

Spot sales, elevator settlement, contracts, limit orders, freight/dockage, and the crop-product redirect are present and wired. The `sell_product` redirect works exactly as documented, and premium/grade settlement now reaches cash. The main gaps are a documented haul tool that still does not exist (`scheduleHaulBooking`), the moisture-rejection hint, and the `dry_run` trap inherited from stages 4/5.

## Intended behaviour (design)

- `sell_spot` settles an explicitly graded lot by id through `sellSpotLot`, so grade, drying, and inventory math cannot split across two lots of the same crop (`lat.md/events-markets#Markets and prices`).
- Elevator settlement prices a load with freight, fees, queue time, and moisture dockage; the live grade path is rate-based `gradeDiscountFromPriceCents`, with the `elevator.ts` table helper a published legacy lookup (`lat.md/marketing-channels#Elevator and freight`).
- Crop products passed to `sell_product` return a helpful redirect rather than an opaque `NOT_FOUND` (`lat.md/tool-catalog#Markets and logistics`).
- Premiums (IP, malting, grade, honey) reach cash, and caller price overrides cannot mint revenue (`lat.md/enterprise-economics#Chains and sale paths`).

## What works now (verified, seed 1 / source)

- `sell_spot` is registered, phase `E`, and accepts both a `crop`+`quantity` form and a `lotId` form. It settles the graded lot via `sellSpotLot` with an effective price derived from the lot's settled value and grade (`src/farmbench/tools/registry/markets.ts:430-524`; `src/farmbench/engine/markets.ts#sellSpotLot:367`).
- **`sell_product` crop redirect works.** Probe: `sell_product({product:'corn_early',quantity:10})` → `VALIDATION_ERROR`, `data.redirect:['sell_spot','settle_elevator']`, `reason:'crop products are sold through the crop-sale tools'` (`src/farmbench/tools/registry/markets.ts`, `lat.md/tool-catalog#Markets and logistics`).
- **F-08 FIXED — premiums reach cash.** `settledLotPriceCents` resolves settled value and applies the extended grade table; certification premiums add on top, caller prices are ignored (`src/farmbench/tools/registry/markets.ts:427-470`; `src/farmbench/engine/market-sale-paths.ts#resolvedLotValue`, `#qualityAdjustedPriceCents`). Regression coverage: `tests/unit/tools/wave-b-premiums.test.ts`.
- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts`), `sign_marketing_contract`, `place_limit_order` (now honestly reports `fillSimulated:false` and zero cash effect), `get_elevator_slots`, `get_observation().deadlines` are registered and provider-visible. Forward-premium, shortfall, and buyer-default rules live in `src/farmbench/engine/marketing-contracts.ts` (`lat.md/marketing-channels#Forward contracts and collections`).
- Elevator throughput, fees, freight, and queueing are bounded (`src/farmbench/tools/registry/logistics.ts#ELEVATOR_DAILY_BU_CAP`, `#ELEVATOR_HANDLING_CENTS_PER_BU`, `#haulDistanceKm`, `#rankHaulDestinations`; `src/farmbench/engine/elevator.ts#elevatorQueueThroughput`, `#elevatorSettlementCents`).
- **F-16 FIXED (docs):** `lat.md/marketing-channels#Elevator and freight:41` now names `gradeDiscountFromPriceCents` as the live rate-based path and explicitly notes the `elevator.ts` table is a legacy lookup.

## What is broken or missing now

- **F-06 (High, still-open): `scheduleHaulBooking` is not a tool.** Both `scheduleHaulBooking` and `schedule_haul_booking` are absent from `TOOL_REGISTRY` (schema discovery) and a probe call returns `UNKNOWN_TOOL`. It exists only as internal helper `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking`, called from `markets.ts`. The prompt and older docs naming it are stale. Working alternatives: `haul_load` (`logistics.ts`), `schedule_delivery`, or `sell_spot` with `scheduleHaul:true`.
- **F-10 / N-01 (High, still-open):** wet grain above the severe moisture gate is rejected without a drying hint (`markets.ts:356-364`), and the scripted driver's grain is actually rejected on seed 1 (stage 5). So the headline "crop sales settle in the scripted driver" is not currently true through a full-year probe.
- **F-07 (High, still-open):** `markets` *is* a dry-run domain, so hand-written closed schemas there declare `dry_run` and `withDryRun` clones state; but generated market tools accept `dry_run` through the broad key set, and the dispatcher phase-gate bypass applies to all tools (`dispatcher.ts:824-828`). `sell_spot` is phase `E` only, so an agent must plan sales into the evening window.
- **N-05 (Low, still-open):** duplicate `gradeDiscountCents` alias (`elevator.ts:267` vs `market-sale-paths.ts:56`); the latter is now the canonical live helper and the former is a legacy alias.
- `sell_spot` selects the first positive lot of a crop rather than the largest; a quantity above that lot's balance can throw even when a later lot could cover it. Low severity.

## Exact fixes

1. **F-06** — Register a `schedule_haul_booking` tool entry in `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` wrapping `scheduleHaulBooking` (args: `lotId`/`fieldId`, `destination`, `day`), or correct the prompt and `lat.md/marketing-channels#Elevator and freight` to name `haul_load` / `schedule_delivery` / `sell_spot` with `scheduleHaul:true`.
2. **F-10** — Add the `manage_storage`/`dry_batch` recovery hint to `ELEVATOR_REJECTED` data (stage 2 fix).
3. **N-01** — Dry and haul before `sell_spot` in the scripted driver (stage 5 fix); verify `crop_sales` ledger balance is non-zero in the reference seeds.
4. **F-07** — Enforce `toolAcceptsDryRun` at the dispatcher boundary and never relax phase gating for previews (stage 4 fix).
5. **N-05** — Remove the duplicate alias and make `sell_spot` select lots by requested quantity (largest-first or aggregate).

## Evidence

Dispatcher probe `/tmp/opencode/probe-crops-marketing.ts` (sell_product redirect, scheduleHaulBooking → `UNKNOWN_TOOL`), schema discovery `/tmp/opencode/probe-crops-discover.ts` (both names NOT_REGISTERED), source citations above.
