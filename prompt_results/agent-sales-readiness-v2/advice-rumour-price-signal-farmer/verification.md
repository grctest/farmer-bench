# Verification - advice-rumour-price-signal farmer

## Fixed evidence setup

- Seed 1 (`--seed 1`), current ruleset, standard opening scenario, horizon
  365 days. Runtime **not re-probed**: this batch is source-only, so no
  dispatcher probe, app run or live model provider was used.

## Verified in source

- `PUBLISHED_ADVICE_SOURCES` has real accuracy/bias/lag/cost/hour values
  (`src/farmbench/engine/info-network.ts:54-96`); `adviceSource` throws on
  unknown ids (`:138-146`).
- `adviceObservation` applies accuracy/bias and publishes a coarse error
  scale (`info-network.ts:445-484`); callers are `market-advice.ts:384`,
  `info-advice.ts:597`, `:776`.
- `RUMOUR_RELIABILITY` bands 0.35-0.75 (`info-network.ts:173-190`);
  `seededBriefingRumours` is called by `get_observation`
  (`src/farmbench/tools/registry/observe.ts:347-353`) and nowhere else.
- `infoAdviceToolEntries` (`info-advice.ts:234`) and `infoValueToolEntries`
  (`info-value.ts:46`) are registered; `get_advice` is `readOnly: false`
  because it charges cash and hours (`info-advice.ts:242-243`).
- Lag flows into `dueAt` (`market-advice.ts:317-355`,
  `info-advice.ts:538`, `info-subscriptions.ts:194-208`).
- A delivered price signal reaches `sell_spot` within the 100 bps cap
  (`market-advice.ts:68`, `:526-548`,
  `markets-tool-sell-spot.ts:697-715`); no other sale tool imports it.
- `lat` knowledge-graph CLI/search was unavailable in this environment (no
  index/embedding key), so grounding is direct source reading plus the
  non-test `lat.md` docs listed in the prompt.

## Could not verify

- Any net cash/NAV effect of the advice edge at seed 1 over 365 days (needs
  the harness).

## Commands / queries used

- `grep -rn "PUBLISHED_ADVICE_SOURCES|RUMOUR_RELIABILITY|seededBriefingRumours|adviceObservation|adviceSalePriceMultiplier" src`
- `grep -rn "lagDays|capBps|ADVICE_SALE_PRICE_CAP_BPS" src`
- Direct reads of `info-network.ts`, `info-advice.ts`, `info-value.ts`,
  `market-advice.ts`, `markets-tool-sell-spot.ts`, `info-subscriptions.ts`,
  `observe.ts`, `observe-views.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
