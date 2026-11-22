# Findings and fixes — honey-humidity-storage farmer

Severity-ranked findings from a source-verified audit of the honey-quality-and-storage loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the `manage_bees` dispatcher router, the tool registry, the provider-facing schema fallbacks, and simulation systems. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Input/output error` failures on many `src/**` files and every available `bun` binary fails with `error loading current directory` or `error: Script not found "farmbench"`; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `manageBeesStorage` calls `dryStorageSuitability` but only echoes the result; no grade/lot/price mutation, and the default call is a no-op. | 3, 6, 7 |
| F-02 | **Critical** | Weather humidity never reaches storage: `relativeHumidityForDay` has one caller (`dailyWeather`); storage temp/humidity are caller defaults. | 3, 4, 7 |
| F-03 | **High** | Grade is caller-supplied at harvest (`moisturePct` 17.5, `floralPurityPct` 92, `crystallized` false); grade A is the null action and crystallization never reaches a stored grade. | 1, 3, 6 |
| F-04 | **High** | Provider-facing `manage_bees` schema omits every storage/quality argument (`tempC`, `humidityPct`, `days`, `floralPurityPct`, `crystallized`, `residueViolation`, `storageBookedLb`, `unsoldLb`, `weeksCarried`, `channelCapLb`). | 1, 3, 4 |
| F-05 | Medium-High | `ApiaryObservation` and `get_apiary_quality` expose withdrawal/standing but no storage conditions, keepability, or humidity risk. | 1, 4 |
| F-06 | **High** | Residue hold blocks harvest/treat/split only; honey is not in `RESIDUE_TESTED_PRODUCTS`, so no lot-level hold or buyer test ever pauses a honey sale. | 5 |
| F-07 | Medium | `HONEY_EXTRACTION_KG_PER_WORKER_DAY` prices labour rather than gating volume; `CAPACITY_EXCEEDED` still harvests; `extraction` and `harvest` are duplicate paths. | 2 |
| F-08 | Medium | `manageBeesStanding` persists caller-supplied counters, letting an agent self-declare `preferred` band (2000 lb cap, +6 %) or erase a `suspended` residue hold. | 6 |
| F-09 | **Critical** | No fixed seed is profitable; storage play has no reward gradient and no honey-specific driver exists. | 7 |
| F-10 | Info (works) | Router/registry coverage, real harvest settlement and grade→cash, `buyerChannelGate`, withdrawal harvest block, forage-weather linkage, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — storage quality is notice-only

- **Evidence:** `manageBeesStorage` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStorage:1227-1285`) computes `suitability = dryStorageSuitability(...)` at `:1233-1238` and returns it in `data` at `:1246,1283`, but the only state it writes is the carryover `storage`/`cash` ledger entry (`:1256-1284`). No `gradeAfterDays`, `lossPct`, `keepable`, or crystallized flag reaches `state.apiary` or `state.inventory`. `dryStorageSuitability` (`src/farmbench/engine/apiary-quality.ts#dryStorageSuitability:120-175`) computes warm/humid loss (`:143-155`) and crystallizes at `tempC < 10 && days > 90` (`:159`) — but its only production caller is this tool.
- **No-op by default:** `honeyStorageEconomics` (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts#honeyStorageEconomics:278-309`) defaults `storageBookedLb` to 0 (`:302-306`); `resolveHoneyOversupply` (`src/farmbench/engine/bees.ts#resolveHoneyOversupply:258-305`) then yields `storageCostCents = 0` (`:274-287`), so `manageBeesStorage:1242-1248` returns the unchanged `state`.
- **Effect:** warm/humid storage cannot downgrade honey and cool storage cannot crystallize it in the simulation; price is unaffected. [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- **Fix:** persist `storageTempC`/`storageHumidityPct`/`storageDays`/`storageBookedLb` and a `storedGrade`/`storageLossPct` on the apiary entry or a seam; in `manageBeesStorage`, write `gradeAfterDays` to the relevant inventory lot(s) and apiary entry, recompute `valueCents` from `gradeMultiplier(gradeAfterDays)`, and set a crystallized flag at the cold branch. Replace the independent caller-supplied `storageBookedLb` with the seam `storageCapacityKg` written by `stand_upkeep` (`registry-apiary-upkeep.ts:384-391`). Add a seeded metamorphic test asserting a lower realized price for hot/humid storage than cool/dry with identical colonies.

## F-02 — Critical — weather humidity never reaches storage

- **Evidence:** a caller trace of `relativeHumidityForDay` (`src/farmbench/engine/weather.ts#relativeHumidityForDay:157-189`) across all 222 non-test TS source files finds exactly one call: `dailyWeather` at `weather.ts:142`, which stores `DailyWeather.relativeHumidityPct`. No tool or system reads that field for honey. `manageBeesStorage` uses `tempC:20`, `humidityPct:55`, `days:180` defaults (`registry-livestock-bees-actions.ts:1235-1237`).
- **Contrast:** `createApiarySystem` (`src/farmbench/engine/bees.ts#createApiarySystem:595-1113`) does use `weatherForRunDay` → `forageIndex` (`:614-619,737-760`), and `manageBeesForage` (`registry-livestock-bees-actions.ts#manageBeesForage:1287-1334`) falls back to `dailyWeather` (`:1303-1318`). The bridge exists for production but not storage. [[lat.md/weather#Weather and climate#Daily weather]]
- **Fix:** advance a bounded per-season storage-condition log in `createApiarySystem` from `weatherForRunDay(...).relativeHumidityPct` and a documented ambient→storage temperature transfer; default `manageBeesStorage` args from that log and accumulate loss per day rather than a single `days` exponent. Add a fixed-seed humid-spell-vs-control test.

## F-03 — High — grade is caller-selected, not storage-derived

- **Evidence:** `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney:157-190`) reads `moisturePct` (default 17.5), `floralPurityPct` (92) and `crystallized` (false) from input and passes them to `honeyGrade` (`apiary-quality.ts#honeyGrade:45-89`); those defaults satisfy grade A. `manageBeesGrade` (`registry-livestock-bees-actions.ts:1117-1143`) does the same read-only. The only crystallization rule (`apiary-quality.ts:159`) lives inside `dryStorageSuitability` and never writes a stored grade.
- **Effect:** the agent never earns grade A through drying/storage; the persona's cool-storage edge is inert. [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- **Fix:** derive moisture/purity from colony, field and a drying process instead of caller defaults; expose derived values read-only; apply persisted post-storage grade at sale (F-01).

## F-04 — High — provider schema hides the storage arguments

- **Evidence:** `manage_bees` provider-facing keys come from `input-schema-fallbacks.json` plus `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:115-233`, `#fallbackArgKeysFor:240-246`); the generated `fallbackInputSchema` is `additionalProperties:false` (`src/farmbench/tools/registry.ts#fallbackInputSchema:234-245`). `moisturePct`, `quantityKg`, `crewSize`, `site` are present; `tempC`, `humidityPct`, `days`, `floralPurityPct`, `crystallized`, `residueViolation`, `storageBookedLb`, `unsoldLb`, `weeksCarried`, `channelCapLb`, `extraExtractionKg`, `extraStorageKg` are not. Dispatch-time `validationSchemaFor` is permissive for this domain (`registry.ts:214-230`), so raw dispatcher calls work but native tool-calling agents cannot send them. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **Fix:** add all listed keys to `COMMON_TOOL_ARG_KEYS` and regenerate `input-schema-fallbacks.json`; keep `validationInputSchema` aligned. Add a schema test asserting the keys are exposed.

## F-05 — Medium-High — storage quality is not observable

- **Evidence:** `ApiaryObservation` (`src/farmbench/engine/observe.ts#ApiaryObservation:212-224`, built at `:749-763`) has no grade/storage/humidity/residue fields; `apiaryQuality` (`src/farmbench/tools/registry/foundation.ts#apiaryQuality:382-427`, tool at `:93-100`) reports grade and withdrawal but no storage slice. `apiaryAlerts` (`bees.ts#apiaryAlerts:513-592`) has no humidity/storage alert. [[lat.md/tools#Agent tools#Observations]]
- **Fix:** add a `storage` slice and `honeyGrade`/`residueViolation` to `ApiaryObservation`, and a `storageAlerts()` source to `buildObservation` with `enablingTool:'manage_bees'` and exact action args once F-01/F-02 persist the data.

## F-06 — High — no lot-level residue hold; honey not residue-tested

- **Evidence:** `RESIDUE_TESTED_PRODUCTS` (`src/farmbench/engine/food-safety.ts#RESIDUE_TESTED_PRODUCTS:14-24`) omits `honey_extracted`, so `residueTestRequired` (`:41-43`) and `residueTestOutcome` (`:98-115`) return a pass for honey. The sale-side check (`src/farmbench/tools/livestock/registry-livestock-sales.ts:266-348`) is therefore inert for honey. `honeyWithdrawalUntilTick` is checked only by `harvestApiaryHoney:45-67`, `manageBeesTreat:399-407`, and split `:826-834` — never at sale. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]
- **Additional:** a non-forced treatment sets the withdrawal clock but not `chemicalResidueViolation` (`registry-livestock-bees-actions.ts:538-540`), and that residue flag is never cleared once set.
- **Fix:** add honey to the residue-tested set with an apiary residue source; add `lotHoldUntilTick` to honey lots set from `honeyWithdrawalUntilTick` at harvest and reject sale while active; decide/document whether the residue flag decays after a passed test. Keep the harvest block, which is the one real pause.

## F-07 — Medium — misleading harvest capacity mechanics

- **Evidence:** `HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200` (`src/farmbench/engine/apiary-quality.ts:12`) is used only in `extractionLabour` (`:107`); `harvestCapacity` (`:477-509`) has no worker-day term. `harvestApiaryHoney` returns `CAPACITY_EXCEEDED` but still mints the capped lot (`:284-302`). `manageBeesExtraction` (`registry-livestock-bees-actions.ts:1145-1225`) removes honey and books labour without minting a lot — a duplicate, partially advisory path. `extraExtractionKg`/`extraStorageKg` booking keys are absent from the provider schema (F-04).
- **Fix:** apply the throughput constant as a hard crew-day cap in `harvestCapacity`; return `PARTIAL` with `harvestedKg`/`lotsMinted`; consolidate `extraction` into the harvest lot path or add an `enablingTool` hint; expose booking keys.

## F-08 — Medium — caller-controlled buyer standing

- **Evidence:** `manageBeesStanding` (`registry-livestock-bees-actions.ts#manageBeesStanding:1336-1385`) accepts overrides for `deliveredContracts`/`missedContracts`/`residueViolations`/`yearsTrading` (`:1348-1355`) and, when present, writes the computed band/score to every apiary entry (`:1364-1381`). The band sets `channelCapacityLb` (2000/500/100) and the 1.06 preferred multiplier at sale (`registry-livestock-sales.ts:467-486,555`). Nothing consumes the `source: 'caller override'` marker (`:1375-1377`). [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- **Fix:** make overrides advisory-only (no `state` mutation) or remove them entirely; require a state-backed action to change standing; never let a caller set the band that gates the sale.

## F-09 — Critical — no profit gradient and no profitable seed

- **Evidence:** `docs/reference/scripted-year-baseline.json` profitCents −5,634,594 / −5,100,325 / −4,928,778 (seeds 1/2/3), all `profitable:false`; `README.md:3-7` and [[lat.md/validity-evidence#Validity evidence#Baselines]] confirm calibration is incomplete and no profitability floor is enforced. Because F-01–F-03 sever storage from price, cool/dry and hot/humid arms realize identical revenue. No honey-specific driver exists. [[lat.md/runner-scripts#Runner scripts]]
- **Fix:** land F-01–F-04, add a `honey_storage` deterministic driver publishing cool/dry, warm/humid and crystallized arms, add counterfactual assertions on realized price and NAV, then rebalance fixed costs/yields with a published profitability floor.

## F-10 — Info — verified working, no fix required

- `manageBees` router (`src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees:24-95`) reaches every section-4 action; `manage_bees` is registered M/A/E (`src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries:31-43`); `get_apiary_quality` is a registered read tool (`foundation.ts:93-100,574-580`).
- `harvestApiaryHoney` is catalog-backed, evening-gated, capacity-gated, and settles a graded lot plus balanced ledger entries (`registry-apiary-harvest.ts:24-315`).
- `harvestCapacity` (`apiary-quality.ts:477-509`) and priced capacity booking (`registry-apiary-upkeep.ts:312-431`) are live; `extractionLabour` charges real cash (`apiary-quality.ts:92-114`).
- Grade→cash is real via `productQualityMultiplier` (`registry-livestock-sales.ts:224-254,551-557`) with consistent multipliers (`market-sale-paths.ts#GRADE_MULTIPLIERS:200-214`).
- `buyerChannelGate` (`apiary-quality.ts:527-556`) enforces suspended bands and channel caps at sale (`registry-livestock-sales.ts:466-512`).
- `createApiarySystem` (`bees.ts:595-1113`) produces honey from weather-driven forage and settles pollination contracts; apiary is in the standard system set (`systems.ts:128,167-168`).
- Four-phase/365-day clock (1460 ticks: `clock.ts:20`, `calendar.ts:8`) and dual-basis scoring (`scoring.ts#scoreFarmRun`, [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]).

## Recommended fix order

1. **F-01, F-02** — persist storage conditions from weather and make `gradeAfterDays` mutate lot grade and value. Without a storage→price edge, this scenario has nothing to measure.
2. **F-03, F-04** — stop letting caller defaults select grade, and expose the driver keys through the provider-facing schema so an agent can actually choose a storage regime.
3. **F-05** — surface grade, storage conditions and humidity risk in observation and alerts so the agent can perceive the state it is meant to manage.
4. **F-06, F-08** — close the residue/sale and standing vulnerabilities: add a lot hold, test honey for residues, and remove caller-controlled standing.
5. **F-07** — consolidate extraction/harvest and make the throughput constant a real cap so capacity reporting is honest.
6. **F-09** — add the honey-storage driver and counterfactual, rebalance economics, and enforce a profitability floor; only then treat fixed seeds as a playable benchmark.
