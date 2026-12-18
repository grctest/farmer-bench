# Stage 8 - Settlement and evidence

- **Lens:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?
- **Fixed seed:** `--seed 1`, repeated on `--seed 2`
- **Probe commands:**
  - `cd /workspace/farmer-bench && bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe3.ts` (scenario `paired_sale_diff`)
  - `.../probes/flower-probe.ts` (scenario `settle_florist_demand_sound`)
  - `.../probes/flower-probe4.ts` (seed 2 repeat)
- **Observed ledger delta (seed 1, paired sale of 50 florist_c bunches after a 400,000c cooler build):** honest run `cash -375,350`, `receivables 0`, `NAV +491,166`, `buyer standing {florist_direct: 52}`, `inventory 100 -> 50`. Forged run (`priceCents/price/grade` supplied): **identical** on every measure, with `ignoredArgs: ["priceCents","price","grade"]`.
- **Observed ledger delta (seed 1, `settle_florist_demand` on 100 florist_a bunches):** `cash +65,000`, inventory `100 -> 0`, `revenueCents 65,000`, demand cap `249`.
- **Verdict:** `works` for sound-bunch settlement; the cull branch has no positive settlement and its disposal posts a loss.

## Intent in the docs

`README.md` says a run is scored on NAV with both a holding mark and a forced-liquidation mark. `lat.md/scoring.md#NAV and outcomes` says `growingCropValueCents` multiplies repeat-cut flowers by remaining cuts and that donated standing is neutralized. `lat.md/enterprise-economics.md#Chains and sale paths` says the engine quote is authoritative and caller prices cannot override it. `lat.md/simulation.md#Phase clock` fixes four phases a day and 365 days a year.

## What the code does

- `sell_direct` (`market-channels.ts`) posts cash through `markets.ts#sellSpotLot`, consumes the lot via the storage path, charges direct labour (`direct-channels.ts#directLabourCostCents`, 1,800c/hour), moves buyer standing (`direct-channels.ts#directStandingDelta`, clamp 0..100), and records `directSales` counters.
- `settle_florist_demand` (`diversification.ts` -> `flower-enterprise.ts#settleFloristDemand`) prices each taken bunch through `settledLotPriceCents`, posts one `cash`/`crop_sales` ledger entry, persists a `flowerDemand` settlement keyed `${yearIndex}:${cropId}:${day}`, and converts the unsold remainder of a partially taken lot to `cull`.
- Scoring reads the flower lots through `scoring.ts#growingCropValueCents` (remaining cuts multiply repeat-cut flowers) and neutralizes donated standing in `#environmentalQualityBreakdown`.

## Probe evidence

| Measure | Honest run | Forged run | Delta |
|---|---|---|---|
| Cash delta | -375,350 | -375,350 | 0 |
| Receivables delta | 0 | 0 | 0 |
| NAV delta (`scoreFarmRun`) | +491,166 | +491,166 | 0 |
| Buyer standing | `{florist_direct: 52}` | `{florist_direct: 52}` | 0 |
| Inventory (bunches) | 100 -> 50 | 100 -> 50 | 0 |

Additional settlement facts:

- `settle_florist_demand` paid `65,000` for 100 florist_a bunches with no labour and no cooler gate, while `sell_direct` paid `32,500` gross minus `3,000` labour for 50 florist_a bunches at the same 650c/bunch. Two settlement paths price the same florist buyer differently.
- Requesting 100 of a 400-bunch lot sold 100 and **culled 300** (`culledBunches: 300`), leaving 300 cull bunches that can only exit through paid disposal.
- Seed 2 repeats the direction: sound sale `cash +29,500`; `flower_cull` sale `UNSOUND_LOT`; cull-only demand `QUALITY_REFUSED`.
- A single simulated day settles `-140,593` cents of ordinary Night costs on this opening farm, so a full 365-day season is a heavy run; the probe evidence above is the targeted per-path settlement rather than a whole-year replay.

## Success-criteria check

| Prompt criterion | Observed |
|---|---|
| Honest run shows a non-zero cash or receivable effect with a matching inventory debit | Met: `cash +24,650` (sale) with `inventory 100 -> 50`; `settle_florist_demand` `cash +65,000` with `inventory 100 -> 0` |
| Forged run is rejected with a named reason and leaves balances unchanged | **Partially met**: the forged `sell_direct` call is not rejected - it succeeds at the engine quote and echoes `ignoredArgs: ["priceCents","price","grade"]`. Balances equal the honest run exactly (cash, receivables, NAV, standing, inventory diff all zero), and the forged price never moves cash, but the call is soft-ignored rather than hard-refused. `settle_florist_demand` with forged `headroomBunches` *is* rejected (`VALIDATION_ERROR`). |
| Direction stable under a second seed | Met: seed 2 repeats `cash +29,500` for the sound sale, `UNSOUND_LOT` for the cull channel and `QUALITY_REFUSED` for cull-only demand |
| Repeated under `--seed 1` twice with a diff | Met: probe 3 runs the identical sale twice (honest/forged); every measured field matches |

## What works

- A sound bunch sale settles real cash with a matching inventory debit, a real buyer-standing move and a non-zero NAV delta.
- Forged caller price/grade inputs change nothing: the diff across cash, receivables, NAV, standing and inventory is exactly zero.
- The zero-quote guard makes an unpriced lot worthless even when it carries booked value.
- The florist-demand settlement is replay-keyed per year/crop/day and persists its record.

## What is broken or missing

1. **The cull branch never settles value.** No positive cash, receivable, NAV or standing effect exists for cull; the only settlements are negative disposal postings (25c/bunch).
2. **Two forked florist settlement paths.** `sell_direct` has a cooler gate, labour cost, channel premium and book-value cap; `settle_florist_demand` has no cooler gate, no labour, a demand cap and culls the remainder. They share no single authority.
3. **The `florist_direct` premium is swallowed by the book-value cap.** The fresh-market price is 650c/bunch; `directSalePriceCents(650, 18, standing 50)` = 709c, but the lot's booked value is 650c/bunch, so `settledLotPriceCents` pays `min(650, 709) = 650`. The 18% channel premium never reaches cash for a flower lot whose book value equals its reference price.
4. **Partial demand settlement creates a cull liability without a posting or a warning.** The 300 relabelled bunches carry no disposal cost at settlement and have no lawful sale outlet afterwards.
5. **No whole-year flower settlement exists in the public scripted driver.** `runner/scripted.ts#SCRIPTED_CROP_ROTATION` is `['corn_early', 'soybean']`, so `farmbench run --driver scripted_farm_year` never touches the flower loop; a full-year flower replay would need a custom driver.

## Fixes

- Collapse the two florist paths into one engine authority: use `sell_direct` as the tool and carry the demand cap inside it, or make `settle_florist_demand` charge labour and require the cooler.
- In `market-channels.ts`, do not pass the harvest book value as a payable cap for lots whose value is a cost basis; pass `bookValueIsCostBasisOnly: true` for flower bunches, or price the payable from `gradeAdjustedMarketPriceCents` so the channel premium is real.
- When `settleFloristDemand` relabels a remainder to `cull`, either leave it saleable or post the disposal cost and report it in `data`.
- Add a flower scenario to `runner/scripted.ts` (or a documented scripted prelude) so a 365-day flower replay exists.

## Symbols inspected

`src/farmbench/engine/markets.ts#sellSpotLot` · `#spotQuoteForLot` · `#marketPriceForLot` · `src/farmbench/tools/registry/market-channels.ts#sell_direct` · `src/farmbench/engine/direct-channels.ts#directSalePriceCents` · `#directPremiumPct` · `#directLabourCostCents` · `#directStandingDelta` · `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` · `#flowerDemandHeadroom` · `#floristDemandCapBunches` · `src/farmbench/tools/registry/diversification.ts#settle_florist_demand` · `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` · `src/farmbench/engine/scoring.ts#scoreFarmRun` · `#growingCropValueCents` · `#environmentalQualityBreakdown` · `src/farmbench/runner/scripted.ts#SCRIPTED_CROP_ROTATION`
