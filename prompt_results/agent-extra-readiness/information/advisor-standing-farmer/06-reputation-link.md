# Stage 6 — Reputation link

## Question

Does standing feed a live price/trust effect analogous to `reputationPriceMultiplier`?

## Intended contract (docs)

`lat.md/community-welfare.md#Counterparty reputation` (lines 19–23) says reputation adjusts prices and terms per counterparty and is earned through sale behavior, naming `reputationPriceMultiplier` and `reputationTermsMultiplier`. The prompt asks whether the advisor standing band is a live settlement signal like this, or merely a label.

## What works

- `reputationPriceMultiplier` is genuinely live in settlement. `src/farmbench/engine/reputation.ts#reputationPriceMultiplier:61-64` returns 0.95–1.05 across the 0–100 score band (probe: score 0→`0.95`, 50→`1.0`, 100→`1.05`). It has three production callers:
  - `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:109-135` (line 129) applies it when `counterpartyScore` is supplied; reached from `tools/registry/markets.ts:440`, `market-channels.ts:523-530`, `logistics.ts:721-754`, `markets-specialty.ts:744`.
  - `src/farmbench/engine/market-system.ts#counterpartySalePriceCents:819-833` (line 831) prices a buyer quote from state; reached from `tools/registry/markets.ts:201`.
  - `src/farmbench/engine/reputation.ts#counterpartyReputationMultipliers:103-113` (line 110), reached from `marketing-contracts.ts:687`.
- Reputation scores are actually earned: `recordSaleReputation` / `recordDefaultReputation` (`reputation.ts:154-176`) move scores, and `reputationReport` (`observe.ts:1139`) surfaces them in `get_standing`. This part of the doc's intent holds.

## What is broken or missing for an AI agent

- **The trust price path does not consume advisor standing.** `reputationPriceMultiplier` takes a *reputation score* from `state.reputation`, never a `StandingBand` from `standingRating`. A good→poor standing change leaves every sale price untouched (Stage 4 probe shows no state coupling). Standing is therefore not "analogous" to reputation: one settles cash, the other is a label.
- **No per-advisor standing exists to price.** There is no advisor reputation record keyed by `sourceId`; `PUBLISHED_ADVICE_SOURCES` (`info-network.ts:48-129`) have static `accuracy`/`bias`, not earned scores. So there is nothing for `reputationPriceMultiplier` to read even if a link were added.
- **A different variable named `standing` is doing pricing work, which obscures the gap.** `src/farmbench/tools/registry/market-channels.ts:365` sets `standing = priorSales?.counterpartyStanding?.[channelId] ?? 70` and feeds it to `directSalePriceCents` (line 521) and `settledLotPriceCents` (line 530). That is a counterparty-direct-sales standing, not `standingRating` and not an advice source. An agent that sees "standing" in both `get_standing` and sale pricing will reasonably — and wrongly — assume they are connected.
- **Conflict-of-interest fidelity helpers are dead.** `src/farmbench/engine/info-network.ts#adviceQualityMultiplier:339-347` claims to fold source quality and conflict into the "sensor/subscription multiplier computed by callers," but it has no caller anywhere in `src/` or `scripts/` (and is not re-exported by the public barrels). Its dependencies `adviceBiasScore` (`:320-325`) and `adviceConflictDiscount` (`:328-331`) are likewise only called from it. `get_advice` publishes `conflictOfInterest` (`info-advice.ts:248`) but computes fidelity only from sensors × subscriptions (`info-advice.ts:151-165`), so an input-selling advisor gets the same error band as a clean source — contradicting `info-network.ts:333-347`.

## Fix

1. If the lens is to hold, add an advisor standing score to the information-network state, move it on advice accuracy/settlement, and pass it into `adviceQualityMultiplier` / the `get_advice` fidelity computation.
2. Fold `adviceQualityMultiplier(source.id)` into `fidelityMultiplier` at `info-advice.ts:162-165` so the published conflict-of-interest data changes the numeric error band.
3. Rename the direct-sales `standing` local in `market-channels.ts:365` to `counterpartyStanding` (and clarify `get_standing`'s description at `observe.ts:1124`) so the two trust concepts are not conflated.

## Evidence citations

`src/farmbench/engine/reputation.ts#reputationPriceMultiplier:61-64`, `#counterpartyReputationMultipliers:103-113`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:109-135`; `src/farmbench/engine/market-system.ts#counterpartySalePriceCents:819-833`; `src/farmbench/tools/registry/market-channels.ts:365,518-530`; `src/farmbench/engine/info-network.ts#adviceQualityMultiplier:339-347`, `#adviceBiasScore:320-325`, `#adviceConflictDiscount:328-331`; `src/farmbench/tools/registry/info-advice.ts:151-165,248`; `--seed 1` probe field `reputationPriceMultiplier`.
