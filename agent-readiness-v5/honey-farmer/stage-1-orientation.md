# Stage 1 — Orientation

## Intent

The agent must be able to see colony strength, bloom/forage conditions, treatment risk, and buyer standing before acting. Design references: [[livestock#Livestock and apiary#Apiary]], [[enterprise-economics#Enterprise economics#Apiary quality]], [[tools#Agent tools#Observations]], and [[weather#Weather and climate#Daily weather]].

## Readiness matrix

| Dimension | Status | Evidence |
|---|---|---|
| Exposed | Works | `get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees inspect`, and `get_observation` are registered. Runtime-probed. |
| Reachable | Works | All four calls returned valid envelopes on a fresh seed-1 run; `inspect` and quality returned empty colonies before establishment. Runtime-probed. |
| Functional state read | Works | Quality/inspect expose health, population, honey, mites, queen, feed ETA, withdrawal, placement, grade, and chain audit. `observe-views.ts:1450`; `registry-livestock.ts` is not the bee handler, actual routing is `registry-livestock-bees.ts:35`. |
| Discovery | Partial | Provider schema exposes argument keys but not an action enum; `manage_bees` description omits many routes. HF-1/HF-19. |
| Prerequisites | Partial | Reads work without colonies; guard returns `NOT_FOUND` with `manage_bees action:establish`. But an existing no-honey colony is still skipped by the default guard lookup. HF-34. |
| Capacity | N/A | Reads consume phase rounds but do not mutate capacity. |
| State mutation | None by design | These are reads. `grade` and `forage` are also reads but are not marked `readOnly` in the registry; see Stage 5. |
| Night settlement | Works | Night runs `withDerivedApiaryStanding`, updates feed ETA, smoke/storage state, and winter fields later read by observations. `bees.ts:1384`. |
| Economics | Partial | Buyer band and grade are visible; no realized price, channel-cap remainder, or surplus-band quote is provided. |
| 365-day feasibility | Harmful gap | The full-year runs ended with all honey `processing`; alerts said smoke was 100% but did not provide a working recovery path. HF-24. |

## What works

### Colony and buyer state

`get_apiary_quality` delegates to `apiaryQuality()` at `src/farmbench/tools/registry/foundation.ts:536`. It returns live colony condition, extraction labor, buyer standing, split readiness, winter risk, withdrawal, and chain audit. `manage_bees inspect` filters by `colonyId` at `src/farmbench/tools/livestock/registry-livestock-bees.ts:35`.

`Observation.apiary` is built at `src/farmbench/engine/observe-views.ts:1450` and includes:

- health, population, honey, mites, queen status, feed ETA, withdrawal;
- buyer standing, placement, `inBloom`;
- smoke taint, siting/drift hazards, stored grade/loss/climate;
- winter-loss marker, survivors, starvation, syrup/deficit;
- Varroa season, split readiness, winter risk, contract overlap/delivery basis.

`apiaryAlerts()` at `src/farmbench/engine/bees.ts:598` is spread into observations at `observe-views.ts:1780`. Runtime-probed alerts covered bloom, water, mites, smoke, feed, queenlessness, withdrawal, and split readiness.

### Treatment guard

`get_bee_treatment_guard` reads live state by `colonyId` at `src/farmbench/tools/livestock/bees.ts:24`. It reports mite load, honey, supers condemnation, active withdrawal, remaining days, and the enabling action. This closes prior HF-18 for named or honey-bearing colonies.

### Buyer standing

Default standing is state-derived. A runtime call with `deliveredContracts:999`, `yearsTrading:99` returned score 54 / `watch`, `persisted:0`, and listed the caller fields as rejected. `sellLivestockProduct` independently derives authoritative standing and only honors a worse persisted band (`registry-livestock-sales.ts:616`). HF-10 is FIXED for pricing upgrades.

## Broken or misleading

### HF-1/HF-19 — action discovery is still weak

There is exactly one tool entry, but the exported schema has `action: {type:'string'}` and hundreds of generic properties. It does not enumerate:

`inspect`, `establish`, `place`, `feed`, `water`, `treat`, `requeen`, `split`, `reposition`, `plan_move`, `stand_upkeep`, `offers`, `accept_contract`, `inspect_contracts`, `harvest`, `grade`/`honey_grade`, `extraction`/`extraction_plan`, `storage`/`dry_storage`, `forage`/`forage_report`, `standing`/`buyer_standing`.

The description at `src/farmbench/tools/livestock/apiary.ts:38` names only a subset. A native tool caller cannot discover aliases, required per-action arguments, or the mutating `quantityKg` form from the schema. **Exact fix:** replace the generated schema with a hand-written `oneOf`/action-discriminated schema and enumerate all aliases in the description.

### HF-34 — default guard ignores live no-honey colonies

When no `colonyId` is supplied, `src/farmbench/tools/livestock/bees.ts:30` searches only for `honeyKg > 0`. A newly established colony with honey 0 therefore gets `NOT_FOUND` and an `establish` hint even though treatment planning is most relevant before honey appears. **Exact fix:** select the first live colony when no honey-bearing colony exists and report `supersOn:false`.

### HF-4 — bloom visibility is not a usable calendar

`inBloom` is a boolean from `apiaryBloomActive(day)`, and alerts say when the agent is outside calibrated windows. The agent cannot retrieve the actual four bloom windows or a forward bloom calendar from `get_apiary_quality`. `APIARY_BLOOM_CALENDAR` is source-visible at `calibrated-livestock.ts:251` but not published as structured forecast data. **Exact fix:** include the next bloom windows and days-until in the quality/observation readout.

### HF-24 — quality alerts have no effective recovery path

The smoke alert recommends `manage_bees action:store`, but the action does not reduce `smokeTaintPct`; the apiary tick only accumulates it. Floral purity is initialized once and then retained. This makes a 100%-tainted colony permanently `processing` unless the caller exploits harvest overrides. See Stage 5.

## Economics and feasibility

Orientation is rich enough to plan care, but not to price a lot before harvest or sale. The agent sees grade and standing, not channel capacity remaining, expected netback, storage weeks, or the calibrated 55–75 lb surplus band. That omission matters because the full-year honey lots all settled at a discounted `processing` price and the direct apiary subtotal was negative.

## Verdict

Orientation is **functional but incomplete**. Prior observation and treatment-guard fixes hold. The remaining blockers are discovery precision, no-honey guard selection, forward bloom visibility, and actionable quality recovery.
