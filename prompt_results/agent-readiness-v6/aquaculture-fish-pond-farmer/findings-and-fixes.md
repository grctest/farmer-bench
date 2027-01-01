# Findings and fixes

Re-derived source-first on **2026-12-28** for `prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md`.
Header: seed not executed (intended `--seed 1`); ruleset `realism_v1`; opening scenario default `buildStartingState`; horizon 365 days.
All findings are `source-verified` unless marked otherwise; no `runtime-probed` claim is made.

Severity: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

| Id | Severity | Finding (current source) | Classification |
|---|---|---|---|
| F14-04 | Medium | `sell_fish` ignores the caller `lotId` and sells FIFO across fish lots | confirmed open (prior note) |
| F14-07 | High | Scheduler consumes a fish harvest work order without minting a fish lot | new |
| F14-17 | Medium | `harvest_fish_pond` completes the order itself, bypassing scheduler fuel/wear/crew cost | new |
| F14-08 | High | `get_fish_pond_status` advertises `repairCentsPerPoint: 400`; actual repair costs `ceil(fullValue/100)` (160,000c/pt for 40 ac) | new |
| F14-09 | High | Nightly pond wear writes off the full pond capital within ~50 stocked nights while repair costs the full capital per cycle | new (economic) |
| F14-10 | Medium | `get_field_status` `pondBuildable` and `get_profit_levers` `pond` availability ignore parcel ownership (true on the opening leased field) | new |
| F14-11 | Medium | `manage_fish_pond` drops rejection `enablingTool`; unknown `action` silently becomes `care`; `points` rejected by schema so repair cannot be scoped | new |
| F14-12 | Medium | `get_enterprise_status` has no aquaculture/pond row | new |
| F14-13 | Low | `sell_product` on fish redirects to `['sell_spot']` instead of `sell_fish` | new |
| F14-14 | Low | Stocking `livestock` ledger asset is never cleared by harvest/sale (balance-sheet drift; NAV unaffected) | new |
| F14-15 | Low | Docs say `pondStructureConditionCents` prices the pond write-down; it has no internal caller (generic `structureWriteDownCents` does) | new |
| F14-16 | Low | `buildFishPond` skips the owned check when `parcel === undefined`; `fishPondFieldBuildBlock` never checks tenure | new |
| F14-18 | Low | `build_fish_pond` has no required `fieldId` schema; a missing field returns `UNKNOWN_FIELD` instead of `VALIDATION_ERROR` | new |

Historical (not re-probed): prior implementation notes record F14-01/02/03/05/06 as closed; this source-only pass does not re-verify them.

---

## F14-04 — `sell_fish` ignores the requested lot (Medium, confirmed open)

- **Where:** `src/farmbench/tools/registry/crop-animal-expansion.ts` (`sell_fish` handler) and `src/farmbench/engine/animal-enterprises.ts#sellFish`.
- **Reality:** the provider schema declares `lot_id`/`lotId`, `validateToolArgs` accepts it, and the handler comment says "the caller-supplied lot id is ignored". `sellFish(state, quantityLb, clock)` has no lot parameter and loops `state.inventory` in array order.
- **Fix:** add an optional `lotId` to `sellFish` (or a `preferredLotId` argument), filter `lots` to that id when supplied, return `NO_SUCH_LOT` when absent, and let remaining quantity spill only into other fish lots when explicitly desired; read `stringArgAny(input,'lotId','lot_id')` in the `sell_fish` handler and pass it.
- **Positive regression:** two fish lots (grade A and grade C); `sell_fish(lotId=grade-C-lot, quantityLb=…)` consumes the C lot first and reports cash at the C grade; the A lot is untouched.
- **Negative regression:** `sell_fish(lotId='missing')` returns `NO_SUCH_LOT` and leaves every lot and cash unchanged.

## F14-07 — Scheduler completes the fish harvest order without producing a fish lot (High, new)

- **Where:** `src/farmbench/engine/scheduler/index.ts` (the `isFishHarvest` skip around L2688) and `runScheduler`'s active-order dispatch.
- **Reality:** `createFishHarvestWorkOrder` creates an active-capable order; after `activate_work_order`, the next scheduler tick advances and completes it because `acres / areaRateAcH = 1` hour. The scheduler deliberately skips `applyCropWorkOrderCompletion` for `cropId === 'fish'`, so nothing mints a lot. `harvestFishPond` then refuses `WORK_ORDER_NOT_ACTIVE`; the pond stays stocked.
- **Fix:** treat fish harvest like `herd_work` in `runScheduler` (leave it `active` and out of machine/crew progress; only `harvestFishPond` may complete it), or have the scheduler's completion branch call the fish-harvest settlement. Add a check that a completed fish harvest order always produced a lot.
- **Positive regression:** activate a fish harvest order, end the phase, advance a day; the order stays `active` and `harvest_fish_pond(workOrderId)` succeeds and mints a lot.
- **Negative regression:** a fish harvest order cannot be marked complete by the scheduler, and a completed fish harvest order with no corresponding `fish` lot fails an invariant/test.

## F14-17 — Tool-side completion bypasses scheduler cost/capacity (Medium, new)

- **Where:** `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` (marks the order complete without any scheduler pass).
- **Reality:** if the agent calls `harvest_fish_pond` in the same phase as activation, no fuel, machine wear or crew hours are posted; operator/machine qualification is not re-checked at completion.
- **Fix:** route the completion through the scheduler's progress/cost pass (or post the same fuel/wear/crew costs and re-run `machineCapabilityVerdict` + operator qualification inside `harvestFishPond`).
- **Positive regression:** harvesting a fish pond charges the same fuel/wear/crew cost as an equivalent scheduler-completed crop harvest.
- **Negative regression:** a harvest attempt after the bound operator becomes exhausted/injured is refused or re-bound rather than completing on a stale activation.

## F14-08 — Advertised pond repair price is off by ~400× (High, new)

- **Where:** `src/farmbench/tools/registry/crop-animal-expansion.ts` (`get_fish_pond_status` economics: `repairCentsPerPoint: POND_REPAIR_CENTS_PER_POINT`) vs `src/farmbench/engine/animal-enterprises.ts#pondRepairCentsPerPoint` (L157).
- **Reality:** for a 40-acre pond at 16,000,000c the actual charge is `max(400, ceil(16,000,000/100)) = 160,000c` per condition point; the status tool publishes 400.
- **Fix:** in `get_fish_pond_status`, compute per-pond `repairCentsPerPoint` from the matching `state.structures[]` entry via `pondRepairCentsPerPoint`, and rename the flat constant to `POND_REPAIR_CENTS_PER_POINT_FLOOR` so the readout cannot be mistaken for the price.
- **Positive regression:** after one night of wear, `get_fish_pond_status.economics.rollup` and each pond row show `repairCentsPerPoint === ceil(fullConditionValue/100)` and `repairCostCents === missingPoints × that value`.
- **Negative regression:** a pond with no structure (or at condition 100) never advertises a 0 or negative repair price.

## F14-09 — Pond capital is consumed by wear and repair costs the full capital per cycle (High, economic)

- **Where:** `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` (wear `2 + healthWear + shortageWear`, max 10/night) and `pondRepairCentsPerPoint` (`ceil(fullValue/100)`).
- **Reality (source-derived):** over 120 stocked nights the pond loses 240+ condition points (condition hits 0 after ~50 nights); restoring 100 points costs `16,000,000c` on a 40-acre pond — the capital cost again. A max-stocked cycle's gross margin is ~`3,025,000c` (see stage 7), so one grow-out's NAV write-down exceeds the gross margin by ~5×.
- **Fix:** re-rate the mechanic: reduce base nightly wear to a fraction of a point (or make wear proportional to stocking density only), and price repair as a fraction of restored resale (e.g. `restore × fullValue/100 × repairShare`) with the anti-mint guard `repairShare ≥ 1 / expected_remaining_uses`. Re-calibrate with a reference-year aquaculture lens.
- **Positive regression:** a carefully managed 40-acre pond finishes a 120-night cycle with structure NAV loss well below one cycle's gross margin, and a two-cycle season scores positive net of capital.
- **Negative regression:** repair still cannot mint NAV (charged value ≥ restored NAV) and an unmanaged pond still degrades visibly.

## F14-10 — Pre-build availability ignores land ownership (Medium, new)

- **Where:** `src/farmbench/tools/registry/w3-read-tools.ts#aquacultureForField` (`pondBuildable: buildBlock === null && field.acres > 0`) and `src/farmbench/engine/profit-opportunities.ts` (`opportunityAvailable` case `'pond'`: `state.fields.length > 0 && state.finance.cashCents > 0`).
- **Reality:** on the opening leased field both report "buildable/available", while `buildFishPond` refuses `FIELD_NOT_OWNED`.
- **Fix:** include the parcel tenure check in both: `aquacultureForField` should set `pondBuildable: false` with `pondBuildBlocker: { reason, enablingTool: 'buy_land' }`, and `opportunityAvailability` for `pond` should require an owned field and enough cash for at least a 1-acre... actual field-sized pond or point at the enabling tool.
- **Positive regression:** on a leased field, `get_field_status.aquaculture.pondBuildable` is false and `get_profit_levers` reports `pond` unavailable with `enablingTool: 'buy_land'`; after `buy_land` both flip true.
- **Negative regression:** on an owned field with no cash, `pondBuildable` is false and the availability reports `borrow_operating_line`.

## F14-11 — `manage_fish_pond` recovery and schema drift (Medium, new)

- **Where:** `src/farmbench/tools/registry/crop-animal-expansion.ts` entry 152.6 and `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (no `manage_fish_pond` entry), plus provider schema generation.
- **Reality:** every refusal returns `data: {}` (drops `hire_worker` / `borrow_operating_line` / `get_lifecycle_chain`); `points` is not in the provider schema, is absent from `VALIDATION_ARG_KEYS`, and is rejected by `validateToolArgs`; an unknown `action` silently performs `care`.
- **Fix:** spread `result.enablingTool` into failure data; reject unknown actions with `VALIDATION_ERROR` listing `['care','aerate','treat','repair']`; add `points` to `TOOL_ARG_KEYS_BY_NAME['manage_fish_pond']` (or drop the parameter and document full repair).
- **Positive regression:** `manage_fish_pond(action='aerate')` with no hired worker returns `WORKER_UNAVAILABLE` + `enablingTool: 'hire_worker'`; `action='repair', points=5` validates and restores exactly 5 points.
- **Negative regression:** `action='typo'` is rejected with a validation error, not silently treated as `care`.

## F14-12 — Generic enterprise status omits aquaculture (Medium, new)

- **Where:** `src/farmbench/tools/registry/diversification.ts` (`get_enterprise_status` handler, L460).
- **Reality:** the response has diversified, apiary, energy, digester blocks only.
- **Fix:** add an `aquaculture` block (pond count, per-pond id/field/acres/fingerlings/health/growthDays/harvestReady, cumulative capital) read from `extendedSystems.aquaculture` and `fishPondStatus`, with a `enablingTool: 'get_fish_pond_status'` hint when empty.
- **Positive regression:** a farm with a stocked pond sees its pond row in `get_enterprise_status`, consistent with `get_fish_pond_status`.
- **Negative regression:** a pond-free opening returns an empty aquaculture section without crashing.

## F14-13 — `sell_product` fish redirect points at the wrong outlet (Low, new)

- **Where:** `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` / `src/farmbench/tools/registry/markets.ts` (`sell_product`).
- **Reality:** a `fish` lot hits `hasHarvestLot` and returns `VALIDATION_ERROR` with `redirect: ['sell_spot']`; `sell_spot` has no fish quote and refuses.
- **Fix:** in `sell_product`, if `product === 'fish'` return `VALIDATION_ERROR` with `{ redirect: ['sell_fish'], reason: 'fish sells only through sell_fish' }` (and keep the lien/grade authority there).
- **Positive regression:** `sell_product(product='fish')` returns a redirect naming `sell_fish`; calling `sell_fish` then succeeds.
- **Negative regression:** the redirect never advertises `sell_spot` or `sell_direct` for a fish lot.

## F14-14 — Ledger `livestock` asset persists after harvest/sale (Low, new)

- **Where:** `src/farmbench/engine/animal-enterprises.ts#stockFishPond` (debits `livestock`) vs `#harvestFishPond` (no posting) and `#sellFish` (credits only `livestock_sales`).
- **Reality:** the ledger keeps the stocking debit as a standing asset; NAV uses state, so the score is fine, but the balance sheet overstates assets.
- **Fix:** post a reclassification at harvest (`inventory` debit / `livestock` credit at the original cost basis) or credit `livestock` and debit `cost_of_goods_sold` at sale.
- **Positive regression:** after a full build→stock→harvest→sell cycle, the balance sheet shows no residual fish `livestock` asset.
- **Negative regression:** the reclassification entry is balanced and `cash` (hence NAV) is unchanged.

## F14-15 — Pond write-down helper has no live caller (Low, new)

- **Where:** `src/farmbench/engine/scoring.ts#pondStructureConditionCents` (L497) vs `environmentalQualityBreakdown` (which sums `structureWriteDownCents` for all structures).
- **Reality:** the function is exported through public barrels but never called inside `src/`; `lat.md/livestock-systems.md` says pond structures "write down through `pondStructureConditionCents`".
- **Fix:** either call it from `environmentalQualityBreakdown` (and subtract it from the generic loop to avoid double counting) or correct the doc to name the generic structure write-down.
- **Positive regression:** a pond with 50 condition contributes exactly `−full/2` to `environmentalQualityBreakdown.structureConditionCents` in one place.
- **Negative regression:** a pond-free farm's structure condition bucket is unchanged.

## F14-16 — Ownership check is skipped for parcel-less fields (Low, new)

- **Where:** `src/farmbench/engine/animal-enterprises.ts#buildFishPond` (the `parcel !== undefined && parcel.tenure !== 'owned'` guard) and `#fishPondFieldBuildBlock` (no tenure check).
- **Fix:** require a defined parcel with `tenure === 'owned'` in `buildFishPond`, and move the ownership test into `fishPondFieldBuildBlock` so siting preview and handler agree (fixes F14-10 for the preview too).
- **Positive regression:** a field whose parcel is missing or leased is refused `FIELD_NOT_OWNED` with `enablingTool: 'buy_land'`.
- **Negative regression:** an owned parcel's field still builds with the correct capital posting.

## F14-18 — Missing required `fieldId` clauses for `build_fish_pond` (Low, new)

- **Where:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (no `build_fish_pond` entry).
- **Reality:** `build_fish_pond({})` passes validation and returns `UNKNOWN_FIELD` from the handler.
- **Fix:** add `build_fish_pond: [['field_id', 'fieldId']]` to `REQUIRED_TOOL_ARGS` (and consider `stock_fish_pond` fingerlings + pondId).
- **Positive regression:** `build_fish_pond({})` returns `VALIDATION_ERROR` naming the required argument.
- **Negative regression:** a valid `{ fieldId, acres }` call still reaches the handler.

---

## Implementation status (2026-12-30)

All 13 findings in this report are **Implemented and verified** by targeted regression tests; no item is blocked or deferred. The principal intentional behavior changes are: fish-harvest work orders stay `active` for tool-side completion (with the harvest fuel/wear charge posted by the tool), pond wear is re-rated from integer points-to-zero to `POND_BASE_WEAR_PER_NIGHT = 0.02` scaled by stress, and the pre-build pond signals now require owned land.

| Id | Severity | Status | Files / symbols changed | Test evidence |
|---|---|---|---|---|
| F14-04 | Medium | Implemented and verified | `engine/animal-enterprises.ts#sellFish` (optional `lotId`, `NO_SUCH_LOT`, scoped lien/consumption); `tools/registry/crop-animal-expansion.ts` (`sell_fish` reads `lotId`/`lot_id`, propagates `enablingTool`) | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-04: sell_fish honours a requested lot id and refuses a missing one" |
| F14-07 | High | Implemented and verified | `engine/scheduler/index.ts#runScheduler` leaves active fish-harvest orders unchanged (like `herd_work`) instead of completing them without a lot | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-07: the scheduler leaves an active fish harvest order for harvest_fish_pond" |
| F14-08 | High | Implemented and verified | `tools/registry/crop-animal-expansion.ts` (`get_fish_pond_status` per-pond `repairCentsPerPoint`, `missingConditionPoints`, `repairCostCents`; economics `repairCentsPerPoint`, `repairCentsPerPointFloor`, `repairRollup`) | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-08: get_fish_pond_status publishes the per-pond repair price and rollup" |
| F14-09 | High | Implemented and verified | `engine/animal-enterprises.ts` (`POND_BASE_WEAR_PER_NIGHT = 0.02`, stress-scaled wear, fractional-safe `repairFishPond`); `git`-friendly repair cost still NAV-neutral | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-09: a managed grow-out leaves pond capital intact; unmanaged still degrades"; `animals-fish-pond.test.ts` FP-01/FP-14/FP-22 |
| F14-10 | Medium | Implemented and verified | `engine/animal-enterprises.ts#fishPondFieldBuildBlock` tenure; `tools/registry/w3-read-tools.ts#aquacultureForField` cash/tenure blocker; `engine/profit-opportunities.ts` `pond` availability requires owned free field + cash; `engine/observe.ts#fullOpportunityReport` dynamic `enablingTool` (`buy_land` / `borrow_operating_line`) | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-10 + F14-16: pond availability and build eligibility require ownership"; `crop-animal-expansion.test.ts` discovery test updated to the new contract |
| F14-11 | Medium | Implemented and verified | `tools/registry/crop-animal-expansion.ts` (`manage_fish_pond` rejects unknown actions with `VALIDATION_ERROR`; propagates `enablingTool`); `tools/input-schema-fallbacks.ts` (`points` in `TOOL_ARG_KEYS_BY_NAME['manage_fish_pond']`) | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-11: manage_fish_pond rejects unknown actions and preserves enablingTool" |
| F14-12 | Medium | Implemented and verified | `tools/registry/diversification.ts` (`get_enterprise_status` aquaculture block incl. `pondCount`, per-pond row, `cumulativeCapitalCents`, empty `enablingTool`) | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-12: get_enterprise_status exposes the aquaculture block" |
| F14-13 | Low | Implemented and verified | `tools/registry/markets.ts` (`sell_product` returns `VALIDATION_ERROR` with `redirect: ['sell_fish']` for fish) | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-13: sell_product redirects fish to sell_fish" |
| F14-14 | Low | Implemented and verified | `engine/animal-enterprises.ts` (`stockedCostCents` on `FishPondState`; harvest posts `inventory` debit / `livestock` credit reclassification and clears the field) | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-14: harvest reclassifies the stocking asset out of livestock" |
| F14-15 | Low | Implemented and verified | `engine/scoring.ts#environmentalQualityBreakdown` calls `pondStructureConditionCents` once and skips pond structures in the generic loop (no double count) | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-15: pond write-down is priced once through pondStructureConditionCents" |
| F14-16 | Low | Implemented and verified | `engine/animal-enterprises.ts#buildFishPond` requires a defined owned parcel; `fishPondFieldBuildBlock` carries the same tenure gate | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-10 + F14-16: pond availability and build eligibility require ownership" |
| F14-17 | Medium | Implemented and verified | `engine/animal-enterprises.ts#harvestFishPond` re-validates the bound operator (`OPERATOR_EXHAUSTED`) and machine (`machineCapabilityVerdict`), posts harvest fuel/wear (`{order.id} costs`) through the ledger | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-17: tool-side harvest charges fuel/wear and re-checks the operator" |
| F14-18 | Low | Implemented and verified | `tools/registry.ts#REQUIRED_TOOL_ARGS` adds `build_fish_pond: [['field_id', 'fieldId']]` | `tests/unit/v6-aquaculture-implementation.test.ts` → "F14-18: build_fish_pond without fieldId fails boundary validation" |

No golden/reference artifacts were regenerated. `api-manifest.json` was not regenerated per instructions; the exported symbol surface shape (`POND_REPAIR_CENTS_PER_POINT`, existing tools) was kept stable, and `POND_BASE_WEAR_PER_NIGHT` is an added export in `animal-enterprises.ts` that does not invalidate the report's existing findings.
