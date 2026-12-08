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
- source-verified: TMR-01 … TMR-05, NEW-01.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Fixed setup for any future runtime probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

### Re-verified (source-verified)
- TMR-01: bare-label path still passes `['tmr-ration']` as `mixedComponents` (`registry-livestock.ts:582-600,626-631`) and the dairy early return treats it as complete (`livestock-ration.ts:268-279`); the nightly caller omits the argument (`livestock-husbandry.ts:291-295`).
- TMR-02 (corrected): there are now five `evaluateRation` call sites besides the definition; four omit `mixedComponents` - `livestock-husbandry.ts:291`, `livestock-nutrition.ts:1056`, `livestock-processing.ts:316`, `livestock-ration.ts:1549` - while the feed handler passes it (`registry-livestock.ts:626`). The original "three of four" count is stale. The husbandry caller receives the expanded mix through `feedLot.components` (`registry-livestock.ts:952`).
- TMR-03: `tmr-ration` still has `supplier_id: null`, an on-farm note and a 45c/kg price (`src/farmbench/catalog/data/products/feed.json:100-115`); `mix_tmr` still mints the same product id (`inputs.ts:1102-1108`).
- TMR-04: `deriveMilkComponents` and `milkSettlementMultiplier` remain `volume-only` (`dairy-operations.ts:1047-1080,1089-1100`).
- TMR-05: catalog provenance remains `estimate/low` (`feed.json:111-114`); no fixed-seed season exists.

### New
- NEW-01 (Medium): a mixed TMR lot fed with caller-declared components debits both the TMR lot and the named component lots (`registry-livestock.ts:582-589,826-869`), contradicting the comment at `:590-593`.

### Not re-verified
- Runtime success of a full dairy feeding cycle (no authorized probe).
- Economic margin of TMR feeding (needs a fixed-seed season).
- Fat/protein response beyond the source-declared `volume-only` basis.

### Queries used
- `grep` over `src/farmbench` for: `evaluateRation(`, `TMR_COMPONENTS`, `SPECIES_RATIONS`, `tmr-ration`, `mixedComponents`, `fedTMRUntil`, `tmrMix`.
- Direct reads of `livestock-ration.ts`, `registry-livestock.ts`, `livestock-husbandry.ts`, `livestock-nutrition.ts`, `livestock-processing.ts`, `dairy-operations.ts`, `inputs.ts`, `feed.json`.

### Evidence-class summary (enhancement pass)

| Class | Count |
|---|---|
| source-verified | TMR-01..TMR-05 and NEW-01 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Counts: 4 confirmed / 1 corrected / 0 invalidated / 1 new.
