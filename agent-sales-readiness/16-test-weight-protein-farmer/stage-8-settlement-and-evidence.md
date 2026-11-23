# Stage 8 — Settlement and evidence

The final question is whether quality-driven value lands in cash, receivables, NAV or buyer standing, or is cosmetic. For cash and NAV the answer is yes and traceable; receivables are a standard deferred-sale path; buyer standing is **not** affected by quality. The committed reference artifact shows a profitable seed 1 (+$4,359.67), but the crate's own driver cannot reproduce it here, and the lat.md validity note contradicts the artifact.

## What works

- **Cash:** `postSpecialtySettlement` posts `cash debit / crop_sales credit` and recomputes `finance.cashCents` from the ledger (`tools/registry/markets-specialty.ts:1051-1086`); `sell_spot` posts through `sellSpotLot` and likewise refreshes cash (`tools/registry/markets.ts:575-608`, `engine/markets.ts#sellSpotLot:376-436`). [[lat.md/finance#Ledger]]
- **Receivables:** `sellSpotLot` accepts `settlementAccount: 'receivables'` (`engine/markets.ts:386,424-428`), and deferred collection is settled by `settleDueCollections` with a buyer-default haircut (`marketing-contracts.ts`; [[lat.md/marketing-channels#Forward contracts and collections]]).
- **NAV:** `computeNav` uses the inventory bucket at raw haircut 1 (`scoring.ts#computeNav:477-482`, `RAW_HAIRCUTS` at `:518-520`), and `lotNavLines` totals lot `valueCents` (`zone-observability.ts:261-288`). The malting `valueFactor` embedded in `valueCentsPerUnit` (`crop-completion.ts:1071,1102-1104`) therefore reaches NAV; `get_nav` exposes both the per-lot lines and the total to the agent. [[lat.md/scoring#Rankability and validity gates]]
- **Artifact:** `docs/reference/scripted-year-baseline.json:16-23` records seed 1 profit +435,967¢, opening NAV 21,166,000¢, terminal NAV 21,601,967¢, `profitable:true`, one harvested crop lot; seeds 2/3 are also profitable (`:25-44`). This is reproducibility evidence in the committed tree.
- The four-phase/365-day clock is confirmed live by the no-op seed-1 probe (1460 steps, `navCents` 20052656, exit 0). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **Buyer standing is not grade-linked.** `sell_spot` calls `recordSaleReputation(result.state, 'elevator', result.revenueCents)` on every sale (`tools/registry/markets.ts:539`), but that helper awards a flat +1 or +2 based only on whether revenue ≥ 50,000¢ (`src/farmbench/engine/reputation.ts#recordSaleReputation:154-161`); no grade/protein term exists. Missed delivery windows separately debit standing (`markets.ts:616-651`), and reputation flows back to price one-way (`reputationPriceMultiplier` in `market-sale-paths.ts:123-135`). [[lat.md/marketing-channels#Direct channels]]
- **The quality-year cannot be reproduced from this tree.** Two runs of `bun run farmbench run --driver scripted_farm_year --seed 1` failed after `run started` with `Canonical JSON does not allow values of type undefined` (exit 1, no score/hash), while the no-op run succeeded — a driver-state canonicalization defect, not an EIO. Profit conclusions therefore rest on the committed artifact. [[lat.md/validity-evidence#Baselines]]
- **Doc drift:** `lat.md/validity-evidence.md:11` says the regenerated reference is unprofitable on all three seeds and `scripts/check-reference-year.ts` enforces no profit floor; the committed artifact shows all three profitable. An agent reading the docs cannot trust the published economics narrative. [[lat.md/validity#Publication gates]]
- **Settlement evidence is incomplete for the persona:** no tool echoes the final `proteinPct`/`testWeight` that produced the price, and `settledValueFactor`/`qualityIndex` never exist on lots (`state/storage-state.ts:27-48`), so an audit trail from N rate to paid cents must be reconstructed from source.

## How to fix

- Fix the scripted driver's canonicalization crash (find the `undefined` field written to state before hashing) so `bun run reference:year` reproduces the committed baseline; add a quality-year scenario that reports low-vs-high protein cash.
- Add a bounded `deliveryQualityStandingDelta(grade)` to `sell_spot` so in-spec malting deliveries raise and feed/low-test-weight deliveries lower buyer standing, persisting through `counterpartyStanding` (`markets.ts:646-649`).
- Reconcile `lat.md/validity-evidence.md:11` with the artifact and add a profitability-floor check once calibration is settled; persist `proteinPct`/`settledValueFactor` on the lot so cash can be traced to the band.

## Evidence

Source-verified: `tools/registry/markets-specialty.ts:1051-1086`; `tools/registry/markets.ts:575-608,616-651`; `engine/markets.ts#sellSpotLot:376-436`; `scoring.ts:477-482,497-520`; `zone-observability.ts:250-288`; `market-sale-paths.ts:123-135`; `state/storage-state.ts:27-48`; `docs/reference/scripted-year-baseline.json:14-44`; `lat.md/validity-evidence.md:11`. Probe outputs reported verbatim in F-09 and the folder README.
