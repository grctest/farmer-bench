# Stage 8 — Settlement and evidence

The lens asks whether standing-scaled premium net of labour reaches cash, receivables, NAV or buyer standing in a fixed-seed year. In code the premium, labour debit and standing state are real; the committed artifact contains no direct-channel sale and no counterfactual isolates the premium.

## What works

- `sellSpotLot` (`src/farmbench/engine/markets.ts`) posts the direct-sale proceeds to cash and consumes the lot; `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-194`) carries the channel premium and standing multiplier into that price. `scoring.ts:404,490-511` counts cash in NAV. [[lat.md/events-markets#Markets and prices]]
- Labour is a balanced `labor`/`cash` ledger posting (`market-channels.ts:594-620`), so the net-of-labour cash effect is real even though the crop-branch result reports gross (stage 4).
- Standing is persisted in `extendedSystems.marketSalePaths.counterpartyStanding` (`:638-641,655-658`) and read back on the next sale (`:568,578`), so a direct sale changes buyer standing as observable state. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- `FINISHED_GOOD_PRICE_ARGS` are echoed in `ignoredArgs` (`:683`), so a hostile caller price cannot inflate the posted cash.

## What is broken or missing for an AI agent

- No committed fixed-seed direct-channel evidence: `docs/reference/scripted-year-baseline.json:47-334` lists 13 mechanic scenarios and none uses `sell_direct`; `src/farmbench/runner/scripted.ts` settles grain with `sell_spot` only (`:721,1019,1093,1117`). The year profits (`:14-44`: −470,673 / +883,993 / +1,511,275) cannot be attributed to this persona's edge. [[lat.md/validity-evidence#Baselines]]
- No direct-vs-spot NAV counterfactual exists in `src/farmbench/validity/counterfactual.ts`, so the summed premiums minus labour are not proven to reach NAV.
- Standing is a sale counter, not a fulfilment measure (stage 5), so any cash uplift attributed to "on-time fulfilment" is actually automatic.
- Three `--seed 1` probes were EIO-blocked before dispatch, so no runtime cash delta was observed.

## How to fix

1. Add a `direct_channel` driver publishing per-sale `priceCentsPerUnit`, `labourCents`, `revenueCents`, `standing` and `cashCents` on seed 1.
2. Add a counterfactual asserting `NAV(direct) − NAV(spot) === Σ(premium − labour)` and that a caller price cannot change it.
3. Fix standing to reflect real fulfilment (stage 5) and re-run the probe when the mount permits. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## Evidence

`market-channels.ts:568-620,638-641,655-685`; `market-sale-paths.ts:109-194`; `markets.ts` `sellSpotLot`; `scoring.ts:404,490-511`; `docs/reference/scripted-year-baseline.json:14-44,47-334`; `src/farmbench/runner/scripted.ts:721,1019,1093,1117`. Source/artifact-verified; probe unavailable. [[lat.md/validity-evidence#Baselines]]
