# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows structure/land value actually landing in cash, receivables, NAV or buyer standing, or whether the mechanic is cosmetic. **The probe ran successfully and shows a real, profitable year, but the profit comes from the scripted crop lifecycle: structures are byte-identical at 6,500,000 and no land sale occurs.** The land-sale settlement code path is real state mutation, but it is unexercised by the reference year and unsafe for caller pricing; the structure path is entirely unexercised because no tool exists.

## What works

- The single attempted fixed-seed probe succeeded: `node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` exited 0, logged `run completed`, and returned `ticks: 1460`, `finalHash: b5ec822f7f158b1ed41bf81a88461396f5da99689bbe68bcd128d7d9ebb74245`, `navCents: 21374167`. No `EIO reading .../src/farmbench/core/rng.ts` occurred on this attempt; see the README for the honest probe record.
- The committed artifact corroborates the probe: `docs/reference/scripted-year-baseline.json:16-24` records seed 1 `outcome: completed`, `profitCents: 240167`, `profitable: true`, `openingNavCents: 21134000`, `terminalNavCents: 21374167`, `harvestedCropLots: 1`. [[lat.md/validity-evidence#Baselines]]
- Cash really moved in the reference year: probe opening `cash: 10000000` → terminal `cash: 10469484`, so settlement into cash is functional for the scripted crop path.
- The seed-1 terminal hash matches the committed baseline exactly, i.e. the dispatcher run is reproducible for this seed; [[lat.md/simulation#Determinism]].

## What is broken or missing for an AI agent

- **F-09 — no structure or land realization in the reference year.** Probe opening and terminal `structures` are both 6,500,000 and opening `land: 0`; the reference year never calls `sell_land` and cannot call a structure sale (none exists). `docs/reference/scripted-year-baseline.json` has no field for either, so there is no committed evidence that this persona's mechanic ever lands value.
- **F-01/F-04 — even if invoked, the land path is not a trustworthy economic signal.** The quote would be caller-supplied (`leases.ts:333-360`) and the capital-gain helper is memo-only (`leases.ts:361-370`), so an agent could report profit without an engine-derived basis. A validity/exploit bot that exercises `sell_land` with an inflated price is absent from `src/farmbench/validity/exploits.ts` ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).
- **No profitability floor for this lens.** [[lat.md/validity-evidence#Baselines]] states the baseline is reproducibility evidence, not a guarantee; `scripts/check-reference-year.ts` does not enforce a profitability floor for land/structure realization ([[lat.md/validity#Calibration and performance]]). The seed-1 profit is crop-driven and says nothing about the persona's edge.
- **Buyer standing is untouched.** `sell_land` never calls `adjustReputation` (contrast `land-auctions.ts:562-568`), so "buyer standing" is not an observable outcome of a land sale.
- **Probe caveat (F-11):** the brief anticipated EIO on `src/farmbench/core/rng.ts` and intermittent 9p `Input/output error`; this run did not hit it, but a single successful run does not make the mount reliable across the batch.

## How to fix

- Add a `land_structure_realization` scripted-lifecycle driver/scenario that buys a parcel, plants and harvests to clear the block, sells the parcel at the engine quote, sells a structure, and publishes opening/terminal NAV breakdowns plus cash delta in a new committed baseline.
- Add an exploit probe asserting a caller-price override on `sell_land` is rejected and that NAV/cash do not change from an unaccepted quote; wire it into `runExploitBotSuite` and the V-gates.
- Add a counterfactual test comparing "hold structures" vs "sell structure" arms on seed 1, asserting the selling arm has higher cash and lower structures bucket on both NAV bases; document the result in [[lat.md/validity-evidence#Baselines]].

## Evidence

Probe (real, successful): `node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` → exit 0, 1460 ticks, finalHash `b5ec822f7…`, navCents 21374167, opening/terminal structures 6500000/6500000, opening/terminal cash 10000000/10469484. Artifact: `docs/reference/scripted-year-baseline.json:16-24`. Source: `leases.ts:333-370`; `land-auctions.ts:562-568`; `scenario.ts:57-106`. No live model provider was used. [[lat.md/simulation#Phase clock]]
