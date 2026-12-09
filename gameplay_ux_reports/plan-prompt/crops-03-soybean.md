# Soybeans - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-03-soybean.md` against the current FarmBench dashboard.

## Verdict

Partially supported - soybean planting, spraying, harvesting and selling work through the generic field chores, but the legume-credit ledger, rotation-memory panel, pollination note, shatter warnings and specialty identity gates are not shown anywhere.

## What the prompt asks for

- Teach the legume credit concretely: soybeans leave nitrogen and a quality bonus for the next crop, shown where earned and where spent.
- Make light pollination dependence legible at flowering without a hidden penalty.
- Show soybean-specific harvest dangers: late shatter, wet-autumn sprouting, cracked seed.
- Make the 70 bu/ac ceiling and high ¢/bu price feel like a different economic shape from corn.
- Reward rotation and punish soybean-after-soybean through visible pathogen pressure.
- Provide a soybean guide, rotation before/after panel, Field card chips, harvest readiness panel, lot card with protein/oil gates, market desk and empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the soybean guide | no | partial | no | `get_crop_guide` is a tool-browser entry; its output is free text in `InboxCard`; `RecordsDialog` lists ids only |
| Plan a rotation with credit and pathogen preview | no | no | no | Records may list crops but there is no rotation view; no rotation data in `TurnContext` |
| Plant with low starter N, inoculant and window | partial | partial | no | Generic `plant` chore (`action-catalog.ts:44-52`) and `SchemaForm`; window is not rendered |
| Pollination note at flowering and spray hazard | no | no | no | No flowering state or hive context in the UI; `spray` is a generic chore (`action-catalog.ts:72-81`) |
| Harvest with shatter/moisture preview | no | partial | no | `harvest_field` form only (`action-catalog.ts:101-110`); no shatter or drydown preview |
| Store dry with spoilage clock | no | partial | no | Storage tools exist in the Manual tool browser only |
| Sell with protein/oil gates and net check | partial | partial | no | Generic `Sell product` (`action-catalog.ts:311-316`); specialty contracts via `sign_specialty_contract` in the tool browser |
| Show carried N credit next season | no | no | no | No cross-season field plan in the UI |
| Consecutive-soybean pathogen pressure | partial | partial | no | Disease alerts can appear in the journal (`journal-panel.tsx:243-259`) without a cause or rotation explanation |

## Gaps

- No rotation-memory panel and no carried-credit line, even though the engine models rotation quality and nitrogen credit.
- The planting dialog does not explain intentional low starter N; a student is likely to read it as a missing fertilizer line.
- No flowering pollination chip, no hive adjacency warning and no shatter-risk chip.
- The lot card does not exist: test weight (60 lb/bu), moisture, grade, cracked seed, protein/oil gates and the carried N credit have no surface.
- No market desk separating commodity channels from food-grade/high-oleic contracts with their identity gates.
- No empty state with a "why rotate?" lesson.

## Proposed UX

- **Soybean guide**: season ribbon, a legume-credit explainer with a simple "this year → next year" diagram, a pollination note and a late-season shatter warning.
- **Rotation memory panel** (spring plan board): "Soybeans here last year → +2% quality and 40 lb/ac N credit for the next crop; soybeans again → pathogen pressure up", using the same visual language everywhere rotation appears.
- **Field card**: stage timeline, stand count, pollination chip at flowering, water/N stress, disease pressure and a shatter-risk chip once pods mature.
- **Harvest readiness panel**: moisture against the 13% market band and 11-13% storage band, an 18% severe warning, the 0.5 bu/ac shatter warning for a late harvest and a drydown forecast.
- **Lot card**: test weight, moisture, grade, cracked-seed dockage, protein/oil where a specialty channel cares, and the carried N credit.
- **Market desk**: commodity channels beside a food-grade/high-oleic card with identity gates, premium and required thresholds.
- Primary flow: rotation view → pick field and variety → plant with credit and low-N explanation → flowering note → harvest with shatter preview → store → specialty or commodity sale → next season's credit line.

## Data and server needs

- `TurnContext`: rotation history per field, legume N credit carried forward, quality bonus, pathogen pressure, pollination state, shatter risk, lot quality (test weight, protein, oil, cracked seed), specialty contract gates and carried credit in the field plan.
- Protocol: `RotationMemoryView`, `SoybeanLotView`, `PollinationStatusView`, `SpecialtyChannelView`.
- Routes: `GET /api/sessions/:id/fields/:fieldId/rotation`, `GET /api/sessions/:id/market/channels`, `GET /api/sessions/:id/storage`; existing preview covers planting and harvest dry runs.
- Redactions: `records.ts` skips market and evidence (`records.ts:15-29`); `redactSeeds` strips any key containing "seed" (`observation.ts:22-36`), so inoculant/seed data needs explicit safe keys.

## Accessibility

- The rotation diagram has a text equivalent and reads in a screen reader.
- Pollination and shatter warnings pair color with icon and wording.
- Channel tables sort by net price and announce the unit for every number.
- Reduced motion turns the rotation diagram into a static before/after card.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain what the legume credit is and where it went after one soybean season.
- [ ] The planting dialog shows low starter N, the credit and the pollination flag before commitment.
- [ ] Shatter and moisture losses appear as bushels and dollars on the harvest and sale screens.
- [ ] Consecutive soybean plantings visibly raise pathogen pressure, and next season's field plan shows the carried credit.

## Core dependencies (out of scope)

- Nitrogen-credit accounting, rotation quality bonus and pathogen pressure in the engine.
- Pollination modeling for a light-dependent crop.
- The calibrated drydown/equilibrium-moisture model and the 60 lb/bu oilseed profile.
- Specialty buyer terms and protein/oil thresholds in the catalog.
- The market price simulation.
