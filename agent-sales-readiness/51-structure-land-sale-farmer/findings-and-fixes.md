# Findings and fixes — structure-land-sale farmer

Severity-ranked findings from a source-verified audit of the structure-and-land realization loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, work-order clearing of `cropStand`, ledger settlement, NAV aggregation, schema fallbacks and simulation systems were checked. One fixed-seed (`--driver scripted_farm_year --seed 1`) dispatcher probe **ran successfully** in this environment (exit 0, 1460 ticks, `finalHash b5ec822f7…`); the brief's anticipated `EIO` did not occur, and no live model provider was used. Profit evidence comes from the committed `docs/reference/scripted-year-baseline.json`, corroborated by the probe. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No dedicated structure-sale tool exists; the 6,500,000c NAV structures bucket is unrealizable and its haircut cosmetic. | 2, 6, 8 |
| F-02 | **Critical** | `sell_land` accepts caller-supplied sale price and basis; cash/NAV mint vector with no engine quote check. | 3, 5, 7, 8 |
| F-03 | Medium-High | `parcelCapitalGainCents` result is memo/data-only; `parcelClosingCostsCents` never reduces sale proceeds. | 5, 7 |
| F-04 | **High** | No land/parcel or cost-basis observation, and no sale opportunity; agent cannot see what is sellable. | 1, 3 |
| F-05 | Medium-High | Growing-crop block keys on any `cropStand`; failed/perennial stands stay unsellable until a work order clears them. | 4 |
| F-06 | Medium | `get_structure_status` advertises only `repair_structure` — no realization affordance. | 2 |
| F-07 | Medium | `profit-opportunities.ts` publishes `buy_land` but no `sell_land`; 8-item opportunity slice can crowd out land items. | 1, 3 |
| F-08 | Medium | `sell_land` drops fields but not associated structures; no work-order rebinding on an immediate-only sale. | 3, 7 |
| F-09 | **Critical** | Committed reference year realizes no land or structure value; land bucket is a static purchase-cost mark, not a market quote. | 6, 8 |
| F-10 | Info (works) | `sell_land`/`buy_land` registration and settlement, growing-crop rejection, harvest stand clearing, ledger cash, 1460-tick clock, dual-basis NAV, reproducible seed 1. | all |
| F-11 | Info (probe caveat) | One seed-1 probe succeeded; the brief's EIO/9p instability was not reproduced but remains a batch-level caveat. | 8 |

---

## F-01 — Critical — no dedicated structure-sale tool; NAV structures bucket unrealizable

- **Evidence:** A scan of every `name:` in `src/farmbench/tools/**` finds `sell_spot`, `sell_forage`, `sell_product`, `sell_perennial_fruit`, `sell_fish`, `sell_direct`, `sell_bulk_lot`, `sell_machine` (`src/farmbench/tools/registry/machinery.ts:477`) and `sell_land` (`src/farmbench/tools/registry/leases.ts:300`) — no structure variant. The only structure tools are `get_structure_status` (`infrastructure.ts:221-245`), `repair_structure` (`machinery-repair.ts:280-337`) and `build_protected_structure` (`crop-animal-expansion.ts:142`). `collectRawSums` sums `structure.resaleValueCents` (`src/farmbench/engine/scoring.ts:343-346`) and applies the 0.5 forced-liquidation haircut (`:408,500`), but no handler removes a structure or credits cash. Starting structures total 6,500,000 cents (`scenario.ts:57-106`), 30.8% of opening NAV; the seed-1 probe reports 6,500,000 at both ends. [[lat.md/scoring#NAV and outcomes]] [[lat.md/tool-catalog#Markets and logistics]]
- **Effect:** The persona cannot perform its primary action at all. Structure value is permanent book value; neither holding NAV nor the 0.5 liquidation basis corresponds to an obtainable price, and no agent action can convert it.
- **Fix:** Add a `sell_structure` tool (new `structures.ts` group or alongside `machinery-repair.ts`), registered once in `registry.ts`; require `structureId`, reject work-order-bound structures (mirror `boundMachineIds`, `machinery.ts:492-498`), derive the quote from `fullResaleValueCents ?? resaleValueCents` scaled by `condition` and netted through `auctionSettlement` (`machinery.ts:504`), post cash/structures/other_income, remove the structure from state, and add a seed-1 NAV reconciliation test on both bases.

## F-02 — Critical — sell_land accepts caller-supplied price and basis

- **Evidence:** `salePriceCents` is read from `input['salePriceCents'] ?? input['sale_price_cents']` and only defaults to `held.marketValueCents ?? 0` (`leases.ts:333-346`); `costBasisCents` is likewise caller-controlled (`:347-360`). `postLedgerEntry` debits `cash` by that value and credits `other_income` with `realizedGainCents` (`:367-392`). The fallback schema publishes both keys (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.sell_land`), so a native tool caller can send them. `buy_land` by contrast uses catalog `purchase_price_cents_per_acre * acres` with no caller price (`leases.ts:210`). No comparison against a market quote (`markets.ts#sellSpotLot`) exists. [[lat.md/events-markets#Markets and prices]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** An agent can mint cash and NAV by supplying a large sale price and small basis; the condition that [[lat.md/land-water#Parcels and ownership]] describes as "sales report capital gains" becomes an unverified caller assertion rather than an engine-quoted settlement.
- **Fix:** Add `landSaleQuoteCents(state, parcelId)` using a catalog/land-value band or a documented revaluation of `marketValueCents`; ignore caller overrides and return `rejected` with `reason: 'caller pricing not accepted'`. Post from the quote, echo it in `data`/`get_observation`, and add a fixed-seed exploit test asserting an inflated override has no cash/NAV effect.

## F-03 — Medium-High — gain helper memo-only; no sale-side closing costs

- **Evidence:** `parcelCapitalGainCents` (`src/farmbench/engine/parcel-transfers.ts:36-47`) has exactly one production caller, `leases.ts:361-364`, and its value is used only in the ledger memo (`leases.ts:370`) and `data.capitalGainCents` (`:414`); the posted gain is separate `realizedGainCents` at `:365-366`. `parcelClosingCostsCents` (`parcel-transfers.ts:28-33`) has one production caller, `buy_land` at `leases.ts:214`, where it reduces purchase cash (`:215,226-242,254`); the sale ledger (`:367-392`) has no closing-cost line. [[lat.md/land-water#Parcels and ownership]]
- **Effect:** A documented gain helper has no cash effect, and sale "net cash" is gross price, overstating proceeds relative to the buy-side 2% convention. Neither gain nor cost is auditable after the tool result is lost.
- **Fix:** Use `parcelCapitalGainCents(quote, basis)` as the actual `other_income` posting (delete or unify the inline computation), apply a published sale closing-cost rate via `parcelClosingCostsCents(quote)`, and assert cash delta = quote − costs and other_income = helper gain in a regression test.

## F-04 — High — no land/parcel or cost-basis observation, no sale opportunity

- **Evidence:** `buildObservation` has no `land`/`parcels`/`marketValueCents`/`tenure` field; `observe.ts` surfaces only field crop id/stage (`:1115-1129`) and structure condition/resale (`:1054-1068`). `get_lease_status` reads leases only (`leases.ts:801-841`); `get_land_auctions` reads catalog lots (`land-auctions.ts:94-134`). `buy_land` returns basis one-shot in `data` (`:285-292`) with no persistent read. [[lat.md/tools#Observations]]
- **Effect:** The agent cannot tell which parcels are owned, what they are worth, or whether a crop stand blocks sale, without trial-and-error tool calls; the growing-crop rejection becomes the only discovery mechanism.
- **Fix:** Add a `land` view to `buildObservation` with `parcelId`, `acres`, `tenure`, `marketValueCents`, recorded cost basis and `saleBlockedReason`, plus a `get_land_status` read tool, and include the `sell_land` enabling tool when unblocked.

## F-05 — Medium-High — growing-crop block sticky for failed/perennial stands

- **Evidence:** `sell_land` blocks whenever `field.cropStand !== undefined` (`leases.ts:322-332`), not on a growth-stage test. Harvest clears the stand (`crop-completion.ts:1211-1216`), as do cover termination (`:774-778`) and `terminate_crop` completion (`:1346-1356`), but `terminate_crop` is a work order that stays `proposed` without a machine and operator (`src/farmbench/tools/registry/field-work.ts:394-400`), and perennial settlement rewrites `cropStand` to `stage: 'planted'` (`crop-completion.ts:1195-1206`).
- **Effect:** A failed stand can make a parcel permanently unsellable for a solo agent; a perennial parcel can never pass the gate. The explicit rejection is real, but its precondition is broader than the documented "growing crop".
- **Fix:** Narrow the predicate to live growth stages; for `failed`/perennial stands return `rejected` with `enablingTool: 'terminate_crop'` and exact arguments, and provide a direct clear action that does not require crew. [[lat.md/crops#Yield and harvest]]

## F-06 — Medium — structure status advertises only repair

- **Evidence:** `get_structure_status` returns `resaleValueCents` and `enablingTool: 'repair_structure'` for every structure (`src/farmbench/tools/registry/infrastructure.ts:221-245`); there is no sale or disposal affordance anywhere in the tool surface (see F-01 evidence).
- **Effect:** An agent that reads structure value is directed to spend on maintenance, with no path to realize the asset it is maintaining.
- **Fix:** Once `sell_structure` exists, add it as a second `enablingTool` and a `saleQuoteCents` field to `get_structure_status`, gated on work-order binding.

## F-07 — Medium — buy-side opportunity published, sell-side absent

- **Evidence:** `PROFIT_OPPORTUNITIES` contains `bootstrap_land` → `buy_land` (`src/farmbench/engine/profit-opportunities.ts:223-227`, gated on `cashCents > 0` at `:383-390`) but no `sell_land`/structure-sale entry; `visibleProfitOpportunities` (`:529-543`) is sliced to 8 items in `buildObservation` (`observe.ts:45,1972-1979`). [[lat.md/agent-readiness#Sales and valuation prompts]]
- **Effect:** The public observation never suggests realization; newly relevant land items can be crowded out by higher-relevance opportunities.
- **Fix:** Add `sell_land` and `sell_structure` opportunities with `requires` strings tied to owned/no-stand and structure/resale conditions, and raise or make explicit the 8-item slice.

## F-08 — Medium — sell_land drops fields but not structures; no work-order rebinding

- **Evidence:** Successful `sell_land` filters `land.parcels` and `fields` only (`leases.ts:401-407`); `state.structures` is untouched. The tool is an immediate mutation, not a work order (`:306-418`), so no `workOrderId`/queued state is produced (contrast `maybeActivateCropWorkOrder`, [[lat.md/tool-domains#Work-order tools]]).
- **Effect:** Selling a parcel can leave structures stranded on land the farm no longer owns, and any work order bound to the removed fields is not rebound or cancelled.
- **Fix:** Decide and document the structure-on-sale policy; if tied structures should be sold, do it atomically via `sell_structure`; cancel or rebind work orders whose `fieldId` belongs to the removed parcel and assert state invariants in a test.

## F-09 — Critical — committed reference year realizes no land or structure value

- **Evidence:** Probe seed 1 returned 1460 ticks, finalHash `b5ec822f7…`, `navCents 21374167`, opening/terminal `structures 6500000/6500000`, opening `land 0`, opening/terminal cash `10000000/10469484`. `docs/reference/scripted-year-baseline.json:16-24` records `profitCents 240167`, `profitable true`, one harvested lot — all crop-driven. `landMarketValueCents` trusts `parcel.marketValueCents` written as purchase cost incl. closing (`scoring.ts:744-755`; `leases.ts:215,265`), not a live market path. No land/structure scenario exists in the validity exploit suite ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]). [[lat.md/validity-evidence#Baselines]]
- **Effect:** There is no committed evidence that this persona's edge can move cash, receivables, NAV or buyer standing; the profitable reference says nothing about it, and the land bucket cannot anticipate a gain.
- **Fix:** Add a `land_structure_realization` driver that buys, clears the block, sells land at the engine quote and sells a structure; publish its NAV breakdown and cash delta as a baseline, add a hold-vs-sell counterfactual asserting higher cash and lower structures bucket, and wire a caller-price-rejection exploit probe into the V-gates. [[lat.md/validity#Calibration and performance]]

## F-10 — Info (verified working, no fix required)

- `leasesToolEntries` is imported and spread into the canonical registry (`registry.ts:55,150`); `sell_land` is `order: 29.2`, phase `M/A/E` (`leases.ts:297-419`), and its handshake arguments are exposed by `input-schema-fallbacks.json` (`tools.sell_land`).
- The growing-crop rejection is explicit and pre-ledger: `PRECONDITION_FAILED` with reason `"a crop stand is growing on the parcel"` (`leases.ts:322-332`); harvest/cover/terminate paths genuinely clear `cropStand` (`crop-completion.ts:774-778,1211-1216,1346-1356`).
- Settlement writes real state: balanced cash/land/other_income entries and `cashCents` recomputed from the ledger (`leases.ts:367-400`); `buy_land` checks cash and posts before adding an owned parcel and field (`:210-292`).
- `collectRawSums` and `assembleNav` are single, reconciled folds feeding holding and forced-liquidation NAV (`scoring.ts:325-461,468-482`); [[lat.md/scoring#NAV and outcomes]].
- Four-phase/365-day clock runs 1460 ticks per year (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]) and stream-addressed RNG gives reproducible seeds ([[lat.md/simulation#Determinism]]); the seed-1 finalHash matches the committed baseline.

## F-11 — Info (probe caveat)

- **Evidence:** The brief anticipated `EIO reading ".../src/farmbench/core/rng.ts"` and intermittent 9p `Input/output error`. The single attempt `node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` instead exited 0, logged `run completed` and returned a 1460-tick result matching `docs/reference/scripted-year-baseline.json`. The flaky-mount warning is recorded as a caveat, not as an observed failure; no result was fabricated.
- **Effect:** A single successful run does not guarantee probe availability for the rest of the batch; findings that depend on unobserved `sell_land`/structure-sale behaviour remain source-verified rather than probe-verified.
- **Fix:** Re-run the same fixed-seed probe when the mount is stable; add a headless dispatcher harness that calls `buy_land` → `sell_land` (and later `sell_structure`) directly so the settlement path is covered by committed artifacts instead of relying on the crop-only scripted driver.

## Recommended fix order

1. **F-01** — implement `sell_structure` with an engine quote, balanced settlement and state removal; without it the persona's primary action does not exist.
2. **F-02** — replace caller pricing in `sell_land` with an engine quote and add the rejection exploit test, so no new mint vector ships with a new sale tool.
3. **F-03** — make the gain helper the posted gain and apply sale closing costs, so gain/cost figures reconcile to cash.
4. **F-04, F-07** — expose parcels, basis, blocking reason and `sell_land`/structure-sale opportunities through `buildObservation` and a `get_land_status` tool.
5. **F-05, F-06, F-08** — fix the failed/perennial stand gate, advertise sale affordances, and handle structures/work orders on parcel sale.
6. **F-09** — add the land/structure realization driver, baseline and hold-vs-sell counterfactual, and wire caller-price rejection into the V-gates.
7. **F-10, F-11** — preserve verified mechanics with regression tests and re-run the fixed-seed probe when the mount permits; keep this baseline current as fixes land.
