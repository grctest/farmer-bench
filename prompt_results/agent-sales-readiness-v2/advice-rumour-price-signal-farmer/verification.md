# Verification - advice-rumour-price-signal farmer

## Fixed evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm",
  horizon 365 days. Runtime **not re-probed**.

## Verified in source

- `PUBLISHED_ADVICE_SOURCES` has 8 rows with accuracy/bias/cost/lag
  (`src/farmbench/engine/info-network.ts:54-135`) and `adviceObservation` folds
  bias and accuracy-scaled noise (`info-network.ts:431-470`).
- `RUMOUR_RELIABILITY` is applied in `rumourItem` (`info-network.ts:167-175`,
  `:222-248`) and `seededBriefingRumours` is called by `get_observation`
  (`src/farmbench/tools/registry/observe.ts:347-353`).
- `infoAdviceToolEntries` and `infoValueToolEntries` are registered
  (`src/farmbench/tools/registry.ts:140`, `:142`).
- Price advice changes a `sell_spot` price within `ADVICE_SALE_PRICE_CAP_BPS`
  (`src/farmbench/engine/market-advice.ts:68`, `:513-546`;
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:677-684`).
- Basis/HTA signals reach contract rails (`markets.ts:516`,
  `marketing-contracts.ts:756`).
- Caller supplies only `signalRef`; values resolve from persisted state
  (`market-advice.ts:475-498`).

## Could not verify

- Whether the 1% advice edge exceeds read cost at seed 42 over 365 days (needs
  the harness).
- Any rumour economic effect (none exists).

## Commands / queries used

- `rg "PUBLISHED_ADVICE_SOURCES|adviceObservation|RUMOUR_RELIABILITY|seededBriefingRumours|infoAdviceToolEntries|infoValueToolEntries" src`
- `rg "adviceSaleDecision|ADVICE_SALE_PRICE_CAP_BPS|adviceBasisLockDecision|adviceHtaDecision" src/farmbench`
- Direct reads of `info-network.ts`, `market-advice.ts`, `info-advice.ts`,
  `info-value.ts`, `markets-tool-sell-spot.ts`, `observe.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## Enhancement pass

Re-verified against current source on the same fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days). No runtime probe was run (not authorized; runtime not re-probed).

- **Re-verified:** `PUBLISHED_ADVICE_SOURCES` still has 8 rows with accuracy/bias/cost/lag (`info-network.ts:54-135`); `adviceObservation` still applies `truth*(1+bias) + noise*spread*|truth|` and a published-parameter error scale (`:431-470`); `RUMOUR_RELIABILITY` and `seededBriefingRumours` still emit `stateChange: false` items from `get_observation` (`:167-175, 222-248, 335-382`; `tools/registry/observe.ts:347-353`); `ADVICE_SALE_PRICE_CAP_BPS = 100` and `adviceSalePriceMultiplier` still bound the drift (`market-advice.ts:68, 513-546`); `get_advice` properties are still untyped (`info-advice.ts:246-270`); `get_value_of_information` is still descriptive only (`info-value.ts:80-85`).
- **Invalidated:** AR-3. The multiplier is `1 + bounded`, `|bounded| <= cap`, so applying it to any positive base cannot exceed the cap relative to that base (`market-advice.ts:525-546`; `markets-tool-sell-spot.ts:681-684`).
- **Corrected in place:** stage-6's AR-3 bullet and fix are struck through with the invalidation reason. No other stage verdict changed.
- **Could not verify:** whether the 1% advice edge exceeds the read cost at seed 42 over 365 days (needs the harness).
- **Queries used:** reads of `engine/info-network.ts`, `engine/market-advice.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/info-advice.ts`, `tools/registry/info-value.ts`, `tools/registry/observe.ts`, `tools/registry.ts`; grep `rumourRef|rumour_ref|RumourItem`, `signalDecision|signalRef|subjectId`, `advicePriceMultiplier|adviceSaleMemo|signal`.
- **Evidence classes:** source-verified for every disposition; runtime-probed none; historical none.
