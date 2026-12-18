# Findings and fixes — flower enterprise budget (re-run)

Re-derived from current source (working tree at HEAD `4c62961e3`). Every finding is **source-verified** unless stated. Prior report in this folder was used as a historical lead only.

Severity key: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

---

## FBE-01 — High — the annual demand cap is enforced at one outlet only

- **Where:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`/`#flowerDemandHeadroom` are called only by `src/farmbench/tools/registry/diversification.ts#settle_florist_demand`. The other flower sale outlets (`market-channels.ts#sell_direct` → `markets.ts#sellSpotLot`, `sell_spot`, `sell_product`, forward-contract settlement) never read `flowerDemandHeadroom`; they use channel capacity (e.g. `florist_direct` 2,400 bunch/day) only.
- **Why:** a buyer can sell arbitrarily many bunches through a direct channel, so the 120–480 bunch/crop/year "demand headroom" published in `flowerEnterpriseBudget` is not a market bound. The enterprise can realise far more revenue than the cap while the observation still reports headroom, and the cap cannot force cull on over-supply.
- **Exact fix:** add one shared demand-consumption gate — e.g. `consumeFloristDemand(state, cropId, bunches, yearIndex)` called by `settledLotPriceCents` entry points for every flower outlet (`market-channels.ts`, `markets-tool-sell-spot.ts`, `markets.ts#sellSpotLot`, contract settlement) as well as `settleFloristDemand`; refuse `CAPACITY_EXCEEDED` and return `enablingTool` when headroom is exhausted, and record the sale in `extendedSystems.flowerDemand.settlements` with the same `${yearIndex}:${cropId}:${day}` key. If the cap is intended only for the held-bunch channel, rename it to `heldFloristDemandCapBunches` and remove it from the enterprise budget/observation so it is not read as a market bound.
- **Positive regression:** selling `cap + 1` bunches of `cut_flowers` via `sell_direct`, `sell_spot` and `settle_florist_demand` each returns the same `CAPACITY_EXCEEDED` with the same enabling tool, and `flowerDemandHeadroom.settledBunches` advances by exactly the sold count on every path.
- **Negative regression:** a below-cap sale at each outlet settles, posts cash once, and leaves headroom equal to `cap - sold` regardless of which outlet was used.
- **Evidence class:** source-verified (call-site grep across `src/`).

## FBE-02 — High — budget postings are not year-scoped

- **Where:** `flower-enterprise.ts#salePostings` (memo `endsWith(': cropId')`), `#cullLossPostings` (memo prefix `Flower disposal: cropId (`), `#labourLedgerPostings` (memo prefix `Flower cut labour (`) and `#coolerPostingCostCents` filter only memo text, never posting year. `cropRevenueCents(state, cropId)` takes no year; `flowerEnterpriseBudget` passes `yearIndex` only to the labour *state* seam and headroom, while `revenueCents`, `cullLossCents`, `labourLedgerCents` and `coolerCents` are all-year.
- **Why:** prior-season revenue, disposal and labour leak into the current margin; a year-2 budget can look profitable from year-1 sales, and year-1 costs can suppress a genuinely profitable year 2. The `yearIndex` argument on `flowerEnterpriseBudget`/`flowerEnterpriseObservation` and on `get_flower_enterprise_budget` is therefore misleading.
- **Exact fix:** give `postLedgerEntry` callers a year-stamped memo (or read `posting.day`/clock year persisted on each posting) and filter each posting reader by `yearIndex`; e.g. `salePostings(state, cropId, yearIndex)` filters `posting.yearIndex === yearIndex`, and persist per-year aggregate seams for revenue/cooler/cull/labour that `flowerEnterpriseBudget` sums. `cropRevenueCents` must take `yearIndex` and be called with it at `flower-enterprise.ts:853`.
- **Positive regression:** year-2 `revenueCents` equals the sum of year-2 `crop_sales` credits only; a year-1 sale posting does not change year-2 `marginCents`.
- **Negative regression:** with no year-2 activity but year-1 postings present, year-2 revenue/costs/margin are all zero and the observation publishes an empty-by-crop view.
- **Evidence class:** source-verified.

## FBE-03 — High — cooler capital build is expensed in every year's margin

- **Where:** `flower-enterprise.ts#coolerPostings` matches both `Build flower cooler` and `FLOWER_COOLER_OPERATING_MEMO_PREFIX`; `#coolerPostingCostCents` sums the `cash` credit of both. `infrastructure-assets.ts#buildFlowerCoolerStructure` posts the one-time 400,000c build (debit `structures`, credit `cash`) and creates the NAV asset; `#postFlowerCoolerOperatingCost` posts nightly operating cost. `flowerCoolerAllocation`/`coolerCostCents` spread the whole historical pool across crop-years.
- **Why:** the 400,000c capital basis is simultaneously capitalised as a structure/infrastructure asset (NAV) and re-expensed in every annual budget; all prior years' operating nights are also re-expensed. The reported net margin is not an annual operating result, and the cooler is counted on both sides of the books.
- **Exact fix:** split `coolerPostings` into `build` and `operating`; include only `operating` postings whose clock year equals `yearIndex` in `coolerCostCents(state, yearIndex)`, and add a separate `coolerDepreciationCents` line derived from the capital basis over its service life (never the full build). `flowerCoolerAllocation` should allocate the year's operating/depreciation pool, not `coolerCostCents(state)`.
- **Positive regression:** a year-2 budget never contains the year-1 `Build flower cooler` posting; its cooler line equals that year's operating nights plus one year of depreciation.
- **Negative regression:** replaying the same Night twice does not increase the cooler line (the `onceKey` already prevents the posting), and a second season does not re-expense the build.
- **Evidence class:** source-verified.

## FBE-04 — High — the cost stack omits seed/plug, fertility and cutter hire

- **Where:** `flower-enterprise.ts#FlowerCostProvenance.line` is exactly `'labour' | 'cooler' | 'packing' | 'cullLoss'` and `flowerEnterpriseBudget` builds `costStack` with only those four rows (`flower-enterprise.ts:871-896`). `catalog/economics.ts#seedCostCentsPerAcre`/`#nitrogenCostCentsPerAcre` are catalog indicators consumed by `tools/registry/observability.ts#cropEconomicIndicators`, never by the budget. `equipment-acquisition.ts#leaseMachineCostCents` is consumed only by `tools/registry/machinery.ts` (lease tool) and its memos are not matched by `labourLedgerPostings`. `lat.md/machinery-labor.md` explicitly defers cutter hire to the flower enterprise, which has not implemented it.
- **Why:** the headline "net margin" excludes seed/plug, fertility and Machine-hire costs that the prompt requires and that exist as real ledger paths elsewhere; margin overstates profitability.
- **Exact fix:** extend `FlowerCostProvenance.line` with `'seedPlug' | 'fertility' | 'hire'`; in `flowerEnterpriseBudget`, sum seed/plug and fertilizer postings scoped to `cropId`/`yearIndex` (e.g. memos stamped `Planting seed: <cropId>` / `Nutrient application: <cropId>`), and add a hire line reading `lease_machine`/contractor postings whose work order carries `effectData.cropId === cropId`. Preserve per-line `ledgerPostingIds`. If any input is genuinely absent, publish it as an explicit zero-cost line with a provenance flag rather than silently omitting it.
- **Positive regression:** a planted flower acre with catalog seed/fertility costs and a leased `flower_cutter` shows three additional cost rows and a strictly lower `marginCents` than the same run without them.
- **Negative regression:** a caller-supplied `seedCostCents: 0`/`fertILITY: 0`/`priceCents` argument on any tool is ignored and does not reduce the cost stack (economics stay state/ledger-derived).
- **Evidence class:** source-verified (literal `costStack`, call-site greps).

## FBE-05 — High — `settle_florist_demand` published schema omits the arguments its handler reads

- **Where:** `tools/registry/diversification.ts#settle_florist_demand` has no hand-written `inputSchema`; its public schema is generated by `tools/registry.ts#fallbackInputSchema` → `#mutationToolArgKeys`, which keeps only keys whose words appear in the tool description. The handler reads `cropId`/`crop`/`crop_id` and `quantity`/`qty` (`diversification.ts:608-618`), but the generated schema (committed artifact `docs/reference/tools/markets-18.json`, modified in working tree) lists only `action`, `verb`, `allowCapacityRegression`, `animal_unit_capacity`, `capacityBuPerHour`, `incorporated_within_24h_same_date`, `priceCentsPerBu`, `price_basis`, `seed_lot_id`, `unsoldLb`, `dry_run` — none of the real arguments.
- **Why:** an agent following the published tool surface cannot supply a crop or a bunch quantity; invoking the tool with schema-valid args yields `cropId === ''`, `requestedBunches === 0`, and `settleFloristDemand` returns `UNKNOWN_ID`. The only demand-cap caller is therefore unusable through the advertised schema (the permissive `validationInputSchema` would accept guessed args, but the agent cannot see them).
- **Exact fix:** add an explicit closed `inputSchema` on the tool with `properties: { action, cropId, crop_id, crop, quantity, qty }` (all optional; `additionalProperties: false`), mirroring `get_flower_enterprise_budget`'s explicit fallback row in `tools/input-schema-fallbacks.json`. Alternatively, rewrite the description to contain the words `crop`, `quantity` and `qty` so the generator keeps them, and add the missing keys to the fallback bank. Regenerate `docs/reference/tools/markets-18.json` via the sanctioned script.
- **Positive regression:** `exportToolSchemas()` for `settle_florist_demand` lists `cropId`/`crop` and `quantity`/`qty`, and an agent call `{crop_id: 'cut_flowers', quantity: 100}` settles within headroom.
- **Negative regression:** a caller `priceCents`/`capacityBunches` is still reported under `ignoredArgs` and never changes settlement.
- **Evidence class:** source-verified derivation + committed-artifact confirmation (`markets-18.json`). Runtime not re-probed.

## FBE-06 — High — the florist settlement outlet does not honour liens

- **Where:** `flower-enterprise.ts#settleFloristDemand` filters held lots only by product/unit/`isFlowerLot`/quantity and posts a sale; it never calls `lender.ts#lienSaleGuard` or `#lienSaleStatusForLot`. Every other consumed-lot sale outlet does (`market-channels.ts`, `markets.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `logistics.ts`, `perennial-blocks.ts`), returning `SALE_REQUIRES_LIEN_RELEASE` (`core/errors.ts`).
- **Why:** a pledged flower lot can be sold through `settle_florist_demand` without payoff or release — a compliance gap and an exploitable path that mints cash from encumbered collateral.
- **Exact fix:** in `settleFloristDemand`, before taking any bunch, filter candidate lots through `lienSaleStatusForLot(state, lot.id)`; if any candidate is `saleBlocked`, return a `fail('SALE_REQUIRES_LIEN_RELEASE', { enablingTool })` result with no state mutation and no settlement key written. Mirror the badge in `buildObservation`/lot views so the agent sees the same code.
- **Positive regression:** a pledged `cut_flowers` lot with no release is refused by `settle_florist_demand` with `SALE_REQUIRES_LIEN_RELEASE` and `enablingTool: 'pay_off_lien'|'release_lien'`; after release the same call settles.
- **Negative regression:** an unpledged flower lot settles unchanged, and a refused call leaves `flowerDemand.settlements`, inventory and ledger byte-identical.
- **Evidence class:** source-verified.

## FBE-07 — High — leftover bunches are regraded to cull but keep their original `valueCents`

- **Where:** `flower-enterprise.ts#settleFloristDemand` inventory `flatMap` (`flower-enterprise.ts:583-613`) returns `{...lot, quantity: leftover, grade: 'cull', storageQuality.…grade: 'cull'}` without scaling `valueCents`. The canonical `storage-logistics.ts#consumeInventoryQuantity` does scale it (`valueCents - round(valueCents * take / quantity)`), and `scoring.ts#collectRawSums` sums `lot.valueCents` into NAV `inventory`. No disposal cost is posted for these auto-culled leftovers (only `disposeFlowerLot` posts `losses`).
- **Why:** after a partial sale the remaining cull lot carries the pre-sale total book value at a reduced quantity, inflating NAV and the lot's cost basis; the "cull loss" line in the budget stays zero unless the agent separately pays disposal. This is stale-asset state corruption that survives the tick and year boundary.
- **Exact fix:** in the leftover branch compute `valueCents: Math.max(0, Math.round(lot.valueCents * leftover / lot.quantity))` (and scale any `weanedPremiumCents` similarly), then reprice the remainder to the cull-grade basis (e.g. `Math.round(leftover * unitPriceCents * (1 - GRADE_DISCOUNTS.cull))`). Optionally post the unsold-cull disposal cost through the shared `disposeFlowerLot` authority so `cullLossCents` reflects the real loss.
- **Positive regression:** selling 100 of a 400-bunch lot leaves a 300-bunch cull lot with exactly 3/4 of the original `valueCents`, and `computeNav` inventory falls by the sold+downgrade amount.
- **Negative regression:** a full-quantity sale removes the lot entirely (no stale zero-quantity row), and a replayed settlement key does not change `valueCents` again.
- **Evidence class:** source-verified.

## FBE-08 — Medium — demand cap is annual, far below cut yield, and documented as daily

- **Where:** `floristDemandCapBunches(state, cropId, yearIndex)` draws `uniform(seed, 'marketing', yearIndex, 'florist-demand:${cropId}', 0)` — keyed by year, not day — and `flowerDemandHeadroom` sums settlements for the whole year; `settleFloristDemand` keys once per `${yearIndex}:${cropId}:${day}`. `lat.md/flowers.md:51,61` call it "daily florist demand"/"daily florist cap". Catalog yields are 12,000 bunch/ac × 4 cuts (`cut_flowers`) and 5,400 bunch/ac × 3 cuts (`sunflower_flowers`); the cap is 120–480 bunches/crop/year.
- **Why:** source-derived arithmetic: even at one acre, one cut of `cut_flowers` yields 12,000 bunches versus a maximum annual cap of 480 — under 4% of a single cut. The capped channel cannot absorb the enterprise's output; with FBE-01 the cap is also bypassable. Published "daily" semantics mislead the agent about how much can be sold before cull.
- **Exact fix:** either key the draw by day (`florist-demand:${cropId}:${day}`) and reset headroom per day (matching the docs), or relabel the cap/cap constants as annual in `lat.md/flowers.md`, `diversification.ts#settle_florist_demand` description and `flowerEnterpriseBudget`, and set a cap derived from expected annual bunch yield rather than a fixed 120–480.
- **Positive regression:** observation `demandCapBunches` matches the number of bunches actually sellable in the period described by its label.
- **Negative regression:** a year with zero settlements still shows the full published cap and zero `settledBunches`, with no negative headroom.
- **Evidence class:** source-verified (doc/code mismatch and yield arithmetic).

## FBE-09 — Medium — `provenanceGaps` has no live caller

- **Where:** `src/farmbench/catalog/economics.ts#provenanceGaps` is exported by `public/catalog.ts` and `api-manifest.json` but has no engine/tool caller; `flowerEnterpriseBudget`/`flowerEnterpriseObservation` publish no provenance/confidence field even though both flower crops' entire economics provenance is `estimate`/`low` (`cut_flowers.json`, `sunflower_flowers.json`).
- **Why:** the agent cannot see from the budget or observation that the bunch prices/yields are provisional, so it may treat the headline margin as calibrated. A helper without a live caller does not implement the declared-provenance leg of stage 1.
- **Exact fix:** add `provenance: { source, confidence, gaps: CropProvenanceGap[] }` to `FlowerEnterpriseBudget`/`FlowerEnterpriseObservation`, populated via `provenanceGaps(catalogCrop)` for each flower crop, and surface it in `get_flower_enterprise_budget` output.
- **Positive regression:** the observation for a `cut_flowers` budget lists `estimate`/`low` gaps for yield/economics/nitrogen.
- **Negative regression:** a crop with fully sourced economics yields an empty `gaps` array and no fabricated confidence.
- **Evidence class:** source-verified.

## FBE-10 — Medium — cooler resale structure and registered infrastructure basis are both summed into NAV `structures`

- **Where:** `buildFlowerCoolerStructure` appends a structure (`fullResaleValueCents`/`resaleValueCents` = 500,000) and an infrastructure asset (`flower_cooler_asset`, basis `FLOWER_COOLER_CAPITAL_CENTS` = 400,000 via `infrastructure-service.ts#infrastructureRegistrationCostCents`). `scoring.ts#collectRawSums` computes `structures = sum(structureNavBasisCents(structure) for all structures) + infrastructureAssetNavValueCents + …`, so one physical cooler contributes 500,000 + 400,000. The inline comment ("priced here once … excluded from totals") is contradicted by `navAssetTotalCents`, which includes the whole `structures` bucket.
- **Why:** same asset valued twice; holding NAV overstates the cooler by the registration basis, and the forced-liquidation haircut (0.5) is applied to the inflated sum. The prompt's remediation note records FBE-05 as resolved, so this is a residual concern rather than a re-report of that finding.
- **Exact fix:** in `collectRawSums`, skip structures whose `infrastructureAssetId` resolves to a registered asset (or zero their `structureNavBasisCents`) so `infrastructureAssetNavValueCents` is the sole NAV mark; keep the resale value only as an advisory field in the structure recoil/observation. Update the comment at `scoring.ts:1004-1007` to match what `navAssetTotalCents` actually sums.
- **Positive regression:** building one cooler increases `computeNav().structures` by exactly one basis (400,000 at full condition, condition-scaled thereafter), not two.
- **Negative regression:** a farm with no infrastructure assets but with ordinary structures keeps an unchanged `structures` bucket.
- **Evidence class:** source-verified; needs runtime confirmation of the exact delta (not re-probed).

## FBE-11 — Low — revenue reader can miss an advised spot sale

- **Where:** `flower-enterprise.ts#salePostings` requires `posting.memo.endsWith(': ${cropId}')`. `markets-tool-sell-spot.ts` builds `saleMemo = 'Spot sale: ${crop}${saleMemoSuffix}'`; when an advice signal adds a suffix, the memo no longer ends with the crop id and the posting is excluded from `cropRevenueCents`.
- **Why:** a legitimate flower spot sale can be absent from the budget's revenue/margin (and its posting id) depending on an unrelated advice flag.
- **Exact fix:** stamp every sale posting with a year+crop tag on the posting object (see FBE-02) and filter on that instead of memo text; as an immediate guard, change `salePostings` to match `posting.memo.startsWith('Spot sale: ${cropId}') || …` for all known sale memo prefixes.
- **Positive regression:** a flower spot sale with an advice suffix appears in `flowerEnterpriseBudget.revenuePostingIds` and `revenueCents`.
- **Negative regression:** a non-flower crop sale never enters the flower budget.
- **Evidence class:** source-verified.

---

## Resolved since prior audit (not re-reported)

- Dated "no flower enterprise/no crop" premise: stale — bunch crops, grades and florist channels exist in current `src/`.
- Prior FBE-03 (margin in observation): live via `flowerEnterpriseObservation` → `observe-views.ts#flowerEnterpriseView` → `buildObservation` (gated on activity, which is reasonable).
- Prior FBE-05 (cooler in NAV once): `FLOWER_COOLER_CAPITAL_CENTS`, `COLD_STORE_FLOOD_*` and `infrastructureAssetNavValueCents` are present; residual NAV concern is FBE-10.
- Prior FBE-06 (demand cap live): present; coverage gap is FBE-01.
- Prior "FBE-02/FBE-04 helpers without live caller": `postFlowerCutLabour`, `flowerCoolerCapacityGate` and the cut-labour posting have live callers; only the incomplete cost stack (FBE-04) remains.
