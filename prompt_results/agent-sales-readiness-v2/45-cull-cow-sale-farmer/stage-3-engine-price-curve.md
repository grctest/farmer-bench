# Stage 3 — Engine price curve

The persona expects `defaultCullPriceCentsPerHead` and `cullPriceCurve` to drive a real quote at settlement. They do on `sellLivestock`, but the second cull outlet uses only the default price, so the same animal can realise different cash depending on the tool chosen.

## What works

- `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:136`) is called by `cullQuoteForHerd` (`registry-livestock.ts:1220-1229`), directly by `sellLivestock` (`:1277`) and by the `cull_livestock` outlet (`src/farmbench/tools/registry/animal-care.ts:749`). [[lat.md/livestock-systems#Genetics and breeding]]
- `cullPriceCurve` is called at `registry-livestock.ts:1232,1313` (quote and settlement) and `registry-livestock-followups.ts:1010-1014` (now-vs-late advice), so class/lateness discounts genuinely reach the settlement price on `sellLivestock` (`:1313-1320`).
- Caller price marks are rejected: `priceCentsPerHead`/`priceCentsPerKg` are collected into `ignoredArgs` (`registry-livestock.ts:1260-1272`) and never used; the same is true for `cull_livestock` (`animal-care.ts:747-759`). [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## What is broken or missing for an AI agent

- `cull_livestock` (the outlet exercised by the reference scenario) prices every cull at `defaultCullPriceCentsPerHead` only (`animal-care.ts:749-762`) — it never calls `cullClassForHerd`/`cullPriceCurve`, so an open cow or spent hen is not discounted there.
- The two outlets also differ in gates (`livestockSaleGate` vs duplicated standstill/withdrawal checks), book-value handling and reputation (stage 7/8).
- `cullAdviceFollowup` requires caller `basePriceCentsPerHead` (`registry-livestock-followups.ts:1002-1008`), so the timing curve cannot be queried state-derived.

## How to fix

- Make `cullQuoteForHerd` the single pricing function for both outlets, with class/lateness derived from state, and make `cull_advice` call it with no caller base price.
- Add a parity test that both tools pay the same for the same herd state.

## Evidence

- `src/farmbench/engine/livestock-breeding.ts:136`; `src/farmbench/engine/livestock-ration.ts#cullPriceCurve`; `src/farmbench/tools/livestock/registry-livestock.ts:1213-1237,1260-1320`; `src/farmbench/tools/registry/animal-care.ts:620-812`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:994-1033`. [[lat.md/livestock-systems#Nutrition and growth]]
- Probe availability: `--seed 1` blocked by EIO; caller-price rejection is source-verified.
