# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Verdict: the value is real (cash + standing + NAV), but no full-season direct-only evidence
exists in this checkout, and I did not run a 365-day season** (the operator forbids the test
suite and a full realism-grid year is not a lightweight probe). The evidence below is a seed-1
dispatcher probe plus the committed reference artifact.

## What settles, and where

- **Cash:** `sell_direct` -> `sellSpotLot` posts the sale proceeds to `cash` and credits
  inventory (`src/farmbench/engine/markets.ts#sellSpotLot`, lines 932-1100); packing labour posts
  `labor` debit / `cash` credit (`market-channels.ts`, lines 1280-1306 and 1065-1091).
  **runtime-probed (seed 1):** cash 10,000,000 -> 10,233,000 on a 255,500 c sale with 22,500 c
  labour; then 10,851,500 -> 10,898,500. The arithmetic is exact.
- **Standing:** `counterpartyStanding[channelId]` and reputation both persist
  (`market-channels.ts:1307-1336`; `src/farmbench/engine/buyer-standing.ts#recordBuyerSale`).
  **runtime-probed:** 50 -> 52 -> 54 -> 56 and the next premium moved with it.
- **NAV:** there is no direct-sale NAV bucket. Value moves through cash and inventory book value
  in `computeNav` (`src/farmbench/engine/scoring.ts#computeNav`), so a settled premium raises NAV
  by its post-labour net through the ledger. No receivable is created for a cash direct sale.
- **Receivables:** none on the direct path (settlement account is `cash`,
  `market-channels.ts:1259-1278`).

## What a full seed-1 year would need to show (and what exists)

The committed reference-year artifact is the main full-season money evidence in the tree. Per
`lat.md/validity-evidence.md#Baselines` and `docs/reference/scripted-year-baseline.json`, the
scripted 365-day run is unprofitable on all three published seeds (-23,045,970 / -27,508,202 /
-16,597,981 cents profit). That is the **spot/scripted** path, not the direct-channel path; it
shows the season is not broadly profitable, which makes a thin direct premium easy to swamp but
does not measure the direct channel itself.

There is no committed artifact, golden run or reference scenario that isolates a direct-channel
season. The 120 lens counterfactuals include a lens named for this very prompt -
`marketLens('38-direct-channel-farmer', 'market.corn direct price', 560, 300, ['direct',
'elevator-only'])` in `src/farmbench/runner/lifecycle-drivers-environmental.ts:1368-1371` - but
`marketLens` (lines 718-744) only stocks a corn lot and moves the **market price** between arms;
it never calls `sell_direct`, reads a channel or prices standing. The lens named "direct" is
therefore a spot-price proxy, not direct-channel evidence. The committed lens set is all recorded
on seed 3 and all reference attempts are unprofitable
(`lat.md/scoring.md#Evidence and counterfactual lanes`).

## Honest limits of this evidence

- `runtime-probed` covers day 1 only: one dispatcher session with injected lots, and the play
  probe with the opening farm. It proves the settlement mechanics and the capacity leak, not a
  season-long outcome.
- A 365-day direct-only claim would need a new reference scenario or a fixed-seed season run;
  neither exists today. That absence is itself a finding: the direct channel has no end-to-end
  regression evidence comparable to the spot/scripted reference year.
- The certification premium is additionally capped by the acreage/sale-unit proration (stage 6),
  so a season-level "certification pays" claim cannot be made from the current engine.

## How to fix

- Add a `direct-channel` reference scenario (or a sales lens) that plants a bushel crop, harvests
  it, sells it through `direct_csa` and `food_hub` across the season, and commits terminal cash /
  NAV / standing to `docs/reference/`. The existing `check-reference-year.ts` harness can verify
  it on fixed seeds.
- Once the capacity and labour-unit fixes land, regenerate the reference artifact (this is a
  comparability-sensitive hash change and needs the golden-update process).
- Publish the direct premium net of labour in the sale result (stage 4) so the season report can
  attribute the channel's contribution instead of only total cash.
