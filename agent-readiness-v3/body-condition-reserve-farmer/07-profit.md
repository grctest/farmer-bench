# Stage 7: Profit - does a 365-day year reward vigilance?

## Intended behavior

A fixed-seed 365-day season should reward the condition watcher with survival and
sale-condition value and punish neglect, so monitoring is economical rather than
cosmetic. The design ties condition/survival to welfare premiums and sale grading
(`lat.md/livestock-systems.md#Welfare and husbandry`, `#Genetics and breeding`;
`src/farmbench/engine/livestock-depth.ts#contractQualityGrade`), and the root `README.md`
cautions that the shipped scripted driver is not reliably profitable across seeds.

## What works now (seed 1)

- Survival is strongly rewarded in kind: the watched herd held 56 head / condition 5
  while the neglected herd reached 0 head by day 10. Egg output scales with live head
  (`enterpriseDailyOutput`, livestock-depth.ts:382-393: 60 layers x 0.85 eggs/day), so
  collapse removes the production base for the remaining ~355 days. Monitoring is
  therefore not cosmetic with respect to survival.
- Condition does enter sale/welfare paths: `contractQualityGrade` weights BCS at 0.5
  (livestock-depth.ts:329-344), welfare premium uses the derived index
  (`get_welfare_report`, probe returned `premiumMultiplier:1.034` at score 80),
  and `manage_livestock action=auction|processor_delivery` settle real ledger entries.
- NAV is queryable via `snapshot` and the season clock advances through all four phases
  (probe reached day 21, ticks 80, without a crash).

## What is broken or missing now

- **F-07 (Medium, advisory/by design/external): the reward is weakly calibrated to the
  watched edge.** `auctionBookValueCentsPerHead`
  (`src/farmbench/tools/livestock/registry-livestock-depth.ts:94-116`) prices from catalog
  meat price x live weight x 0.74 dressing share - it never reads condition score or
  BCS trend. So keeping condition at 5 rather than 3 does not directly raise sale value;
  the only profit lever the watcher pulls is "keep the herd alive." Probe NAV barely
  moved across collapse (26.41M -> 26.34M cents): the herd's 48000-cent book value is a
  rounding error against whole-farm NAV, and no egg collection/sale was performed in the
  probe, so the realized production loss is not visible in NAV either.
- Feed economics are shallow for this strategy: the starting 2000 kg layer-ration lot at
  0.11 kg/head/day x 60 head lasts ~303 days, so "reserve management" is mostly a binary
  don't-let-it-hit-zero task, not a genuine cover-optimization game. With F-01 the cover
  tool cannot even express the tradeoff.
- The season score does not attribute profit to condition vigilance: there is no
  `herd profit` or `survival value` line an agent can read to confirm the edge paid off.
- Per README.md, the published scripted-year baseline is evidence, not a profitability
  claim; full 365-day profitability for this narrow strategy is not established by these
  short probes.

## Exact fixes

1. Add condition to sale pricing: extend `auctionBookValueCentsPerHead`
   (registry-livestock-depth.ts:94-116) with a BCS/condition multiplier (e.g. read
   `bodyConditionScore`/`herd.conditionScore` and grade via `contractQualityGrade`), and
   pass it through `auctionSale`/`processorDeliveryAcceptance` so a watched herd realizes
   a premium over a neglected survivor.
2. Surface a per-herd season attribution in `buildObservation` or a read tool
   (`get_profit_levers` already exists as the pattern): feed cost, head-days survived,
   production units collected, and survival/condition premium, so the agent can verify
   vigilance paid.
3. Calibrate forage/reserve economics (F-01 fix plus a feed-price/yield band) so cover
   projection is a meaningful optimization rather than a binary survives/dies switch.
4. Publish a fixed-seed 365-day reference run for this narrow strategy (extend the
   `scripted_farm_year` driver or add a condition-watcher driver) and record survival,
   condition, and NAV, per the README.md caveat that current baselines are not
   profitability claims.
