# Verification - 24 welfare premium

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
No dispatcher probe or live model provider was run; runtime behaviour is **not re-probed**.

## What was verified

- `welfarePremiumMultiplier` is defined and consumed at settlement, transport and observation.
- `WELFARE_MINIMUM_STANDARD` (=50) is enforced at processor delivery and cull health.
- `sellLivestockProduct` rejects caller price args and ignores caller grade/quality labels.
- The welfare-adjusted revenue is posted to the ledger with inventory relief and standing update.

## What could not be verified

- The realised seed-1 welfare premium across a full year (no probe authorized).
- Catalog product prices were not read directly.

## Queries used

- `rg 'welfarePremiumMultiplier|WELFARE_MINIMUM_STANDARD|sellLivestockProduct' src/farmbench`
- `rg 'deliveryAcceptance\.|priceMultiplier' src/farmbench/tools/registry/markets.ts`
- `rg 'welfareScore|welfare:|premiumMultiplier' src/farmbench/tools/registry/observe.ts`

## Evidence-class summary

source-verified: all technical claims. committed-artifact: none. runtime-probed: none.
historical: none.

## Enhancement pass

Re-verified this pass against current source (no bun test, harness, dispatcher probe or lat
CLI):

- `welfarePremiumMultiplier` (`livestock-welfare.ts:77-93`) and `welfareBand` (`:67-74`) -
  reproduced; constants `WELFARE_PREMIUM_FLOOR = 65` (`:27`) and
  `WELFARE_MINIMUM_STANDARD = 50` (`livestock-constants.ts:7`, re-exported `livestock-welfare.ts:24`).
- Product sale multiplier (`registry-livestock-sales.ts:953-954`) folded into revenue
  (`:1102-1109`) - reproduced.
- Transport settlement applies the welfare premium once (`livestock-processing.ts:1136-1141`);
  processor acceptance builds `priceMultiplier` (`:1000-1016`) but `markets.ts:1712-1719` does
  not apply it; under/over-weight is refused (`:976-977`, `markets.ts:1649-1662`); the depth
  outlet only divides out the welfare term (`registry-livestock-depth.ts:764-766`) - F24-1
  corrected to Low.
- Processor delivery floor (`livestock-processing.ts:973-974`, `:481`), pickup outcome
  (`livestock-health.ts:398-454`) and depth floor (`registry-livestock-depth.ts:582-594`) -
  reproduced; the pickup path is a welfare refusal risk, not a cull reason.
- Observation view (`observe-alerts.ts:3099-3105`) publishes score/band/multiplier/eligible only
  - F24-3 reproduced.
- Processed-lot welfare authority (`registry-livestock-sales.ts:926-954`): the frozen
  `processingQuality.welfareScore` is used only when no live herd of the species exists -
  NEW-01.

What could not be re-verified: the realised seed-1 welfare premium across a full year (no
dispatcher probe authorized). Runtime remains **not re-probed** (fixed setup would be seed 42,
standard diversified farm, 365 days).

Queries used in this pass:

- `rg 'welfarePremiumMultiplier|WELFARE_MINIMUM_STANDARD|sellLivestockProduct' src/farmbench`
- `rg 'deliveryAcceptance\.|priceMultiplier' src/farmbench/tools/registry/markets.ts`
- `rg 'welfareScore|welfare:|premiumMultiplier' src/farmbench/tools/registry/observe.ts`
- `rg 'quarantin|withdrawal|clinicalSick|isClinicallySick' src/farmbench/tools/registry/markets.ts`
- `rg 'WELFARE_MINIMUM_STANDARD' src/farmbench`

Evidence-class summary for the pass: source-verified - all dispositions; committed-artifact -
none; runtime-probed - none; historical - none.
