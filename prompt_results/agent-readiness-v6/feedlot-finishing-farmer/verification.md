# Verification — feedlot finishing farmer

## Evidence classes

- **source-verified** — read from a local mirror of current `src/farmbench` copied during this audit.
- **committed-artifact** — non-test `lat.md/` docs (`livestock-systems#Nutrition and growth`, `#Genetics and breeding`, `#Movement, processing, and reportables`, `plan-prompts#Animal entities`, `community-welfare#Animal care`, `remediation-state#Agent-readiness v4 wave 1`) and root README/CHANGELOG.
- **historical** — prior audit folders, not used as authority.
- **runtime-probed** — none. No seed/ruleset/opening/horizon committed; no test/check chain, CLI, dispatcher or live model.

## Symbol existence check (section 4)

| Cited symbol | Current owner and line | Status |
|---|---|---|
| `buyLivestock` | `tools/livestock/registry-livestock-sales.ts:1403` | present, exposed as `buy_livestock` |
| `FEEDLOT_PURCHASE_WEIGHT_KG` | `engine/livestock-growth.ts:45` | present, value `380` |
| `feedConversionAtWeight` | `engine/livestock-growth.ts:194` | present |
| `evaluateRation` | `engine/livestock-ration.ts:194` | present, live Night caller through `herdDiscipline` |
| `rationSwitchPenalty` | `engine/livestock-ration.ts:380` | present, called at `livestock-husbandry.ts:372` |
| `livestockSaleGate` | `engine/livestock-sale-gate.ts:274` | present, called by five sale outlets |

No cited symbol was stale or absent. Additional checked symbols: `sellLivestockProduct` (`registry-livestock-sales.ts:356`), `dailyGainCeilingKg` (`livestock-growth.ts:180`), `breedable` (`advanced-reproduction.ts:116`), `herdBreedingSpecies` (`livestock-breeding.ts:340`), `breedingSpeciesForHerd` (`registry-livestock-sales.ts:1342`), `RATION_TRANSITION_DAYS = 7` (`livestock-ration.ts:374`).

## Source-derived facts

- Feedlot growth curve: 380 kg placement, 650 kg market, 1.5 kg/day peak, FCR 6; catalog purchase price 120000 cents/head.
- `buyLivestock` ignores caller `ageDays`/`adult`/`bred`/`daysSinceBirth` and derives feedlot age from `WEAN_MIN_AGE_DAYS['feedlot']` and `ageFromWeightDays('feedlot', 380)`.
- `herdDiscipline` (Night caller `livestock-tick.ts:722`) applies `rationOutput` to `gainMultiplier` but adds `rationSwitchPenalty`'s 0.6 only to `healthPenalty`; `gainMultiplier` reaches liveweight at `livestock-tick.ts:506`.
- Both species mappers return `'cow'` for `feedlot`, so breeding tools accept finishers; `advanceHerdGestation` calve path is live at Night.
- `feedLot.phase` is written from `stringArg(input, 'phase')` at `registry-livestock.ts:534` and graded at `livestock-husbandry.ts:356`.

## Limits

No dispatcher path was executed and no 365-day season was run. Source reasoning establishes the three defects and the live gain/sale wiring, but cannot prove a feedlot cycle settles a profit or that a specific seed reaches terminal state.
