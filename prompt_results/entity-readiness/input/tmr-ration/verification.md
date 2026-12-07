# Verification — TMR ration

## Fixed evidence setup
- Seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed** (no dispatcher probe; no test/check chain/model/lat CLI run).

## Verified (source-verified)
- `tmr-ration` catalog row and `RATION_PRODUCTS` membership (`feed.json:100-115`, `livestock-ration.ts:21-34`).
- `SPECIES_RATIONS.dairy_cow` requires `tmr-ration`; `TMR_COMPONENTS` = hay, silage, cattle-grain, mineral-mix (`livestock-ration.ts:90-103`).
- `evaluateRation` dairy branch: label-only TMR → 0.75; mixed list drives completeness (`livestock-ration.ts:255-295`).
- `mix_tmr` handler validates four component lots, consumes them, mints `TMR-…` lot with `components`/`tmrMix`, posts fuel/wear (`tools/registry/inputs.ts:606-1130`).
- Feed handler passes persisted mix as `mixedComponents` (`registry-livestock.ts:594-631`).
- Nightly husbandry consumes `outputMultiplier` for gain/milk/health (`livestock-husbandry.ts:288-325`).
- `deriveMilkComponents` is `volume-only` and feeds `milkSettlementMultiplier` (`dairy-operations.ts:1046-1099`).

## Not verified
- Runtime success of a full dairy feeding cycle.
- Economic margin of TMR feeding.
- Fat/protein response to ration beyond the source-declared `volume-only`.

## Queries used (rg patterns)
- `TMR_COMPONENTS|SPECIES_RATIONS|evaluateRation|switchDays`
- `tmr-ration|tmrMix|mixedComponents|components:`
- `mix_tmr|tmrMix|components:`
- `evaluateRation|outputMultiplier|deriveMilkComponents|dailyGainCeilingKg`
- `rationComponents`

## Evidence-class summary
- source-verified: TMR-01 … TMR-05.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.
