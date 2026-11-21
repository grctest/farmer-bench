# Stage 6 — Harvest and sale

**Question:** do rotation/amendment effects reach grade and yield, and can the agent actually dry, deliver and sell the cash crop through the public tool surface?

## Intended behavior (design docs)

- `lat.md/crops.md#Yield and harvest` — yield is potential reduced by stress factors; grade/moisture from `harvestGrade`/`drydownMoisture`; moisture discounts price wet grain. Harvest settlement now derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` instead of a drifting accumulator.
- `lat.md/crop-operations.md#Crop operations#Hauling and storage`, `#Quality grading`, `#Valuation and moisture` — drying, safe storage, freight.
- `lat.md/events-markets.md#Markets and prices` — `sell_spot` settles the explicitly graded lot by id through `sellSpotLot`.
- `lat.md/marketing-channels.md#Elevator and freight` — scale tickets, drying gates, freight, moisture dockage.

## What works now (verified, seed 1)

- Harvest is a real work-order path (`src/farmbench/tools/registry/field-work.ts` → `createHarvestWorkOrder`, settlement in `src/farmbench/engine/crop-completion.ts` and `src/farmbench/engine/harvest.ts`). Rotation quality reaches `managementQuality` via `refinedRotationQualityFactor` × `zonedRotationPenaltyFactor` (`src/farmbench/engine/agronomy.ts:968-975`); amendment uptake reaches `physicalQuality` (`:833,854`); water factor reaches `waterQuality` (`:956-961`). So the regenerative stack does reach yield/grade arithmetic.
- **Harvest-yield fix landed:** biological yield is settled from `yieldPotentialPerAcre × cumulativeQuality` (`implementation-status.md:57-60`), and harvest nutrient export is capped by the available pool (`src/farmbench/engine/crop-nutrients.ts:302`).
- **Premium-to-cash fix landed:** `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` applies an extended grade table; `sell_spot`/`settle_elevator` settle the settled lot value and reject caller price overrides (`lat.md/enterprise-economics.md#Chains and sale paths`).
- `sell_spot` is registered once, phase `E` only (`src/farmbench/tools/registry/markets.ts`), and settles a `lotId` by id (`:243-255`), preventing cross-lot drift. If the lot is wet above the severe-moisture gate it returns `ELEVATOR_REJECTED` (`:347-365`); if delivery is not arranged, `DELIVERY_REQUIRED` with a recovery hint naming `haul_load`/`settle_elevator`/`scheduleHaul` (`:267-284`).

## What is broken / missing now

- **RN-3 / NEW RN-15 (High, still-open):** the shipped driver **still books zero crop revenue**. `runScriptedFarmYear('1')` probe → `profitCents: -5,549,834`, `harvestedCropLots: 1`, `soldCropLots: 0`, `rejectedCropLots: 1`, `cropSaleRevenueCents: 0`. Cause: `src/farmbench/runner/scripted.ts:548-554` calls `sell_spot({ crop, quantity })` with no `lotId`, no `manage_storage dry_batch`, and no `scheduleHaul`; the lot is rejected as wet. `grep` confirms no `dry_batch`/`scheduleHaul` anywhere in `src/farmbench/runner/`. This contradicts `implementation-status.md:43-47` (F2 claims the driver now dries/delivers and books crop revenue on all three seeds) and `CHANGELOG.md:8`. It also contradicts `lat.md/runner-scripts.md#Scripted farm driver:11`, which now says the driver dries and delivers. This is a NEW doc-versus-code finding (RN-15) and the still-open half of RN-3.
- The sale path itself works when driven correctly: v1's harness could settle a 40-acre corn lot (~`592,016¢` of crop sales) by moving `sell_spot` to the evening and passing `{ crop, lotId, quantity, scheduleHaul: true }` after drying. The knowledge is in the prompter (`lat.md/providers.md`), not surfaced as a composed tool.
- `sell_spot` is evening-only and reads/calls consume scarce per-phase rounds, so a text-only agent must batch carefully. No `sell_lot` helper composes dry → haul → sell, and inventory observations do not carry `requiresDrying`/`deliveryStatus` so the agent cannot see why a lot would be rejected before calling.

## Exact fixes

1. Fix `src/farmbench/runner/scripted.ts:548-554`: dry a wet harvest lot (`manage_storage { action:'dry_batch', lotId }`), then `sell_spot({ lotId, crop, quantity, scheduleHaul: true })` in the evening; regenerate `docs/reference/scripted-year-baseline.json` (`bun run reference:year`) and assert `soldCropLots > 0`, `cropSaleRevenueCents > 0` in `scripts/check-reference-year.ts`. Correct `implementation-status.md` F2 and `CHANGELOG.md` to match reality.
2. Add a composed `sell_lot` tool (or `requiresDrying`/`deliveryStatus` fields in the inventory observation) and include recovery hints naming `dry_batch`, `haul_load`, `settle_elevator` in `ELEVATOR_REJECTED`/`DELIVERY_REQUIRED` data (`src/farmbench/tools/registry/markets.ts:267-284,347-365`).
3. Add a persona regression scenario that plants → tends → terminates → harvests → dries → sells and asserts non-zero crop revenue.
