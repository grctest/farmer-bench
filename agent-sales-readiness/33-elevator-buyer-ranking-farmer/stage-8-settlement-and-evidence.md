# Stage 8 — Settlement and evidence

The fixed-seed question is whether a 365-day year shows the value landing in cash, receivables, NAV or buyer standing. Source-verified settlement is real — graded lots reduce inventory, post cash/receivables and flow into NAV — and the committed reference year is profitable on all three seeds. But the intended `--seed 1` probe could not produce a runtime result in this environment, the reference driver sells through `sell_spot` rather than the ranked-buyer elevator path, and the docs describing that reference no longer match the artifact.

## What works

- `sellSpotLot` (`src/farmbench/engine/markets.ts:376-...`) marks the engine quote to lot value, reduces the exact lot's quantity and book value, and posts a debit to `cash` or `receivables` plus a debit for the drying fee (`markets.ts:419-445`); `settle_elevator` posts through it (`logistics.ts:858-869`).
- NAV includes both buckets: `collectRawSums` reads `pricers.accountBalance(state, 'receivables')` (`src/farmbench/engine/scoring.ts:357-359`) and `cash: state.finance.cashCents` (`:372`), returned as NAV buckets at `:381`. [[lat.md/validity-evidence#Baselines]]
- Buyer standing is a real state mutation via `recordSaleReputation` → `adjustReputation` (`src/farmbench/engine/reputation.ts:119-161`), though credited to the generic `'elevator'` id in these paths (F-01).
- The committed artifact `docs/reference/scripted-year-baseline.json:14-45` records `outcome: completed`, 365 days, one harvested lot, and profitCents **+435,967 (seed 1)**, **+1,521,078 (seed 2)**, **+1,860,325 (seed 3)**, all `profitable:true`. The scripted driver dries wet grain and sells with `scheduleHaul:true` (`src/farmbench/runner/scripted.ts:578-609`), so a full-season sale does settle. [[lat.md/validity#Publication gates]]

## What is broken or missing for an AI agent

- **No runtime confirmation.** The single attempted probe — `bun run farmbench run --driver scripted_farm_year --seed 1` — logged `run started` and exited 1 with `Canonical JSON does not allow values of type undefined` (`src/farmbench/core/canonical.ts:89-92`); the brief additionally records `EIO reading .../src/farmbench/core/rng.ts` and intermittent 9p I/O errors. No seed-1 dispatcher transcript, ranked-offer list, settlement cash delta or NAV delta was observed, and none is fabricated here. No live provider was used.
- **The reference path is not the audited path.** The scripted driver invokes `sell_spot` (`scripted.ts:604-609`), whose ranking use is only for `deliveryDest` (`markets.ts:243-265`) and whose price is the engine spot quote with reputation to `'elevator'` (`markets.ts:539-543`). It never calls `settle_elevator` or relies on the ranked buyer's basis/premium, so the artifact cannot evidence the persona's edge.
- **Docs drift from the artifact.** [[lat.md/validity-evidence#Baselines]] says the shipped script is "profitable on one of the three seeds" and later that the regenerated reference is "unprofitable on all three seeds", while the committed JSON shows all three profitable; profitability evidence therefore cannot be trusted from prose alone.
- **No counterfactual exists.** Nothing compares NAV/cash for a ranked-buyer strategy against a naive nearest-elevator strategy, and `elevatorBuyerAlternatives`' `netRevenueCents` is not reconciled with `settlementTicket.netCents` (`elevator.ts:472-503`; `logistics.ts:923-934,1007-1010`), so even a live probe could not prove the ranking changed the score. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## How to fix

1. Fix the seed-1 canonical-JSON failure so `bun run farmbench run --driver scripted_farm_year --seed 1` completes; capture a transcript that shows `rankedDestinations`, the chosen `dest`, `revenueCents` and opening/terminal NAV, and commit it as a ranked-buyer reference artifact.
2. Add a dedicated driver/scenario that uses `schedule_delivery` → `haul_load` → `settle_elevator` with `dest:'best'`, and assert the ranked winner's `buyerId` equals the settlement `dest` and that its premium/basis appear in cash.
3. Reconcile prose with `docs/reference/scripted-year-baseline.json` (or regenerate it) and add a counterfactual asserting identical NAV when buyer basis/premium are zeroed, then non-identical NAV once F-01/F-02 land.

## Evidence

Source-verified: `markets.ts:376-445,539-543`; `logistics.ts:858-869,923-934,1007-1010`; `scoring.ts:357-359,372,381`; `reputation.ts:119-161`; `scripted.ts:578-609`; `canonical.ts:89-92`; `docs/reference/scripted-year-baseline.json:14-45`. Probe outcome: logged `run started`, exit 1, canonical-JSON undefined error — no runtime result. See folder README.
