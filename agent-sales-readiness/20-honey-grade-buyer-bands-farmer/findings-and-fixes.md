# Findings and fixes — honey-grade-buyer-bands farmer

Severity-ranked findings from a source-verified audit of the honey grade / buyer band operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher routes, grade and standing settlement, capacity gating, NAV and the apiary simulation system were checked. One fixed-seed probe was attempted and aborted before any season state (F-10); no live model provider was used. Profit/baseline claims rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `BuyerStanding.premiumPct` is computed then discarded; no production reader, and the gate hardcodes a 1.06 preferred bonus. | 3, 4 |
| F-02 | **High** | `manage_bees action:standing` lets a caller force the preferred band and sticky 2000 lb cap without any settlement. | 3, 6, 7 |
| F-03 | Medium-High | Honey grade is caller-declared at harvest, not earned by hive health; `manage_bees action:grade` is notice-only. | 2 |
| F-04 | Medium-High | Grade multiplier is applied twice at sale and split across three duplicate tables; C pays 0.52, processing floors at 0.25. | 2, 5 |
| F-05 | Medium | Band-derived channel cap is real but rejects instead of partially filling, and is a handler literal invisible to observation. | 1, 6 |
| F-06 | Medium | Observation omits grade, capacity and sale terms; `get_apiary_quality` discards the premium and carries no enabling tool. | 1 |
| F-07 | Medium | `HoneyQuality.priceMultiplier` and `inspectionFrequency` are published dead fields, read only by tests. | 2, 4 |
| F-08 | Medium | Oversupply/bumper discount is advisory-only and `action:extraction` can consume supers without minting a saleable lot. | 2, 8 |
| F-09 | Info (works) | Live grade→cash chain, real buyer gate, caller-price rejection, cash/NAV settlement, registered tools and fallback keys. | all |
| F-10 | Low (Info) | Fixed-seed probe unreproducible: scripted driver aborts with a canonical-JSON error; no honey-sale driver or artifact exists. | 8 |

---

## F-01 — Critical — `BuyerStanding.premiumPct` is computed then discarded

- **Evidence:** `BuyerStanding.premiumPct` is declared and computed at `src/farmbench/engine/apiary-quality.ts:221,264-275` (preferred 6, reliable 2, watch 0, suspended −15). A repo-wide `.ts` caller trace finds only one reader outside the file: `tests/unit/engine/apiary-depth-e.test.ts:125`. The persisted `ApiaryBuyerStandingState` has no such field (`src/farmbench/engine/bees.ts:100-109`), `derivedApiaryBuyerStanding` drops it (`:140-171`), both writers store only score/band/counters (`registry-apiary-harvest.ts:209-220`; `registry-livestock-bees-actions.ts:1357-1363`), and `get_apiary_quality` rebuilds `{score, band}` (`registry/foundation.ts:395-405`). The gate instead uses `priceMultiplier: input.band === 'preferred' ? 1.06 : 1` (`apiary-quality.ts:550`), which is the only standing-to-price term in `baseRevenueCents` (`registry-livestock-sales.ts:551-557`). [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- **Effect:** standing is cosmetic for three of four bands: a reliable seller's +2% and a suspended seller's −15% never reach cash, and editing `premiumPct` cannot change any price. The persona's core claim — "standing bands set price" — is only true as a binary preferred flag. [[lat.md/marketing-channels#Direct channels]]
- **Fix:** add `premiumPct` (and `inspectionFrequency`) to `ApiaryBuyerStandingState` (`bees.ts:100-109`) and persist them in all three writers; replace the `1.06` literal at `apiary-quality.ts:550` with a bounded function of `premiumPct`; pass the persisted premium into the sale gate (`registry-livestock-sales.ts:466-486,551-557`) and echo it in result data; add a four-band seeded sale test asserting cash order.

## F-02 — High — caller-forgeable buyer standing unlocks the best band and cap

- **Evidence:** `manageBeesStanding` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStanding:1336-1385`) accepts caller `deliveredContracts`, `missedContracts`, `residueViolations`, `yearsTrading` (`:1348-1355`), computes `buyerStanding(effective)` (`:1356`) and persists the result onto every colony (`:1364-1369`) with no settlement check; `source: 'caller override'` is merely reported (`:1374-1378`). Harvest copies the forged counters forward (`registry-apiary-harvest.ts:212-218`). The sale then trusts `entry.buyerStanding.band` for a 2000 lb cap and 1.06 price (`registry-livestock-sales.ts:467-486,551-557`). Dispatch accepts the keys via the broad per-domain validation schema built from `ALL_TOOL_ARG_KEYS` (`src/farmbench/tools/registry.ts:214-230,294-303`); the generated provider schema omits them (`input-schema-fallbacks.json tools.manage_bees`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a caller can mint the preferred band without delivering a contract, defeating the standing gate and capacity limit. Even where the provider schema hides the keys, the dispatcher path accepts them, so the invariant is not enforced at the source of truth.
- **Fix:** ignore caller standing counters in `manageBeesStanding`, deriving all values from `derivedApiaryBuyerStanding` (`bees.ts:140-171`); if a scenario harness needs injection, gate it behind a non-agent-only flag and label the standing as untrusted so `buyerChannelGate` refuses it.

## F-03 — Medium-High — honey grade is caller-declared, not a hive-health outcome

- **Evidence:** `honeyGrade` inputs are moisture, purity, crystallization and residue only (`apiary-quality.ts#honeyGrade:45-50`); at harvest `moisturePct` (default 17.5), `floralPurityPct` (default 92) and `crystallized` come from tool arguments (`registry-apiary-harvest.ts:157-159`), with only `colony.chemicalResidueViolation` state-derived (`:171,189`). `manageBeesGrade` (`registry-livestock-bees-actions.ts:1117-1143`) returns grades in `data` but the same `state` (`:1142`), i.e. notice-only. [[lat.md/livestock#Apiary]]
- **Effect:** the agent's hive-health work (feeding, treating, requeening) cannot improve the grade that prices honey; declaring 17%/95% at harvest can. The documented "manage hive health to improve grade" edge is not implemented.
- **Fix:** persist moisture/purity on colony state from apiary-tick forage, health and storage conditions (`bees.ts#createApiarySystem:595-606`), make harvest read those values, and either wire `action:grade` to mutate them or delete the action. Add a seeded careful-vs-neglect test asserting a higher sale `revenueCents`.

## F-04 — Medium-High — grade multiplier applied twice and split across three tables

- **Evidence:** `honeyQualityMultiplier` (`registry-livestock-sales.ts:113-125`) takes the worst `gradeMultiplier` across all colonies; `lotQualityMultiplier` (`:231-245`) applies the lot's grade again; both multiply into `productQualityMultiplier` (`:246-254`) and `baseRevenueCents` (`:551-557`). `gradeMultiplier` lives in `market-sale-paths.ts:199-221`; `honeyGrade.priceMultiplier` (`apiary-quality.ts:74-79,86`) has no production reader; `HONEY_GRADE_FACTORS` (`scoring.ts:191-197`) is a third copy. Worst-colony selection ignores honey quantity and lot provenance (`registry-livestock-sales.ts:114-124`).
- **Effect:** a C-grade lot settles at ≈0.52× base and a processing lot at the 0.25 clamp rather than 0.72× / 0.4×; one stale bad colony reprices every lot; a table retune in one file desyncs cash from NAV. [[lat.md/events-markets#Markets and prices]]
- **Fix:** use the lot's persisted grade as the single price input (drop the apiary-wide term at `:246-254`), consolidate all three tables onto `GRADE_MULTIPLIERS` (`market-sale-paths.ts:199-214`), and add an A-vs-C sale ratio test.

## F-05 — Medium — capacity binds by rejection only and is invisible pre-sale

- **Evidence:** `buyerChannelGate` caps and returns `BUYER_CHANNEL_CAP` (`apiary-quality.ts:527-556`); the sale handler rejects the entire lot when `saleableLb < quantity` (`registry-livestock-sales.ts:499-511`). Tier values are handler literals (`:480-486`) distinct from the gate's 500 lb default (`apiary-quality.ts:544`); observation publishes only the band (`observe.ts:749-763`) and `get_apiary_quality` no cap (`foundation.ts:381-424`). The helper test `tests/unit/engine/labour-verification-apiary.test.ts:1008-1015` never invokes the sale tool. [[lat.md/marketing-channels#Direct channels]]
- **Effect:** an agent cannot size a lot from reads and must burn a rejected call to learn the cap; one suspended colony blocks all honey sales because the worst band across the apiary is used (`registry-livestock-sales.ts:467-479`).
- **Fix:** persist `channelCapacityLb` on the standing state, expose it in observation/read tools, support `fillToCap` instead of all-or-nothing, scope band selection to the lot's source colonies, and add a dispatcher-level cap test.

## F-06 — Medium — orientation omits grade, capacity and sale terms

- **Evidence:** `ApiaryObservation` (`observe.ts:212-225,749-763`) contains no grade, multiplier, cap or sale terms; `get_apiary_quality` (`foundation.ts:381-424,574-580`) returns grade and score/band but discards `premiumPct` (`:405`); `apiaryAlerts` (`bees.ts:513-579`) emits no sale/capacity/grade alerts despite being merged at `observe.ts:959`. The four-item opportunity slice does not rotate to newly active domains ([[lat.md/agent-readiness#V3 scenario sweep (current implemented state)]]). [[lat.md/tools#Observations]]
- **Effect:** the agent can see colony condition and a band label but cannot plan a profitable graded sale from observation alone; it must guess at tools and argument values.
- **Fix:** enrich the apiary observation and read tool with grade, grade multiplier, channel cap, premium and catalog base price; add an `apiarySaleAlerts()` source with `enablingTool: 'sell_product'`.

## F-07 — Medium — two published standing/quality fields are dead

- **Evidence:** `HoneyQuality.priceMultiplier` (`apiary-quality.ts:40,86`) is read only by `tests/unit/engine/apiary-depth-e.test.ts:38-42`; `BuyerStanding.inspectionFrequency` (`apiary-quality.ts:222,276-283`) is read only by `tests/unit/engine/apiary-depth-e.test.ts:126-127`. Neither has a production consumer across `src/`. [[lat.md/validity#Calibration and performance]]
- **Effect:** the apiary-quality module advertises economic/inspection outputs that are pure decoration; reviewers may assume grade premium and inspection cadence are enforced when they are not (compounding F-01).
- **Fix:** either wire both fields into settlement/inspection scheduling or remove them from the published interfaces and unit tests so the contract matches behaviour.

## F-08 — Medium — bumper discount is advisory and extraction can orphan honey

- **Evidence:** `resolveHoneyOversupply` (`src/farmbench/engine/bees.ts:258`) is called through `honeyStorageEconomics` (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts#honeyStorageEconomics:278-308`) by `manageBeesStorage` (`registry-livestock-bees-actions.ts:1227-1284`). The discount is computed from a **caller-supplied** `priceCentsPerLb` (default 650, `registry-apiary-upkeep.ts:298-301`) and only storage cost is posted to the ledger (`registry-livestock-bees-actions.ts:1256-1284`); no discounted revenue ever settles. `manageBeesExtraction` without `quantityKg` returns `note: 'advisory only'` (`:1164-1173`), and with it draws down supers (`:1182-1216`) without creating a graded inventory lot (compare `registry-apiary-harvest.ts:257-266`). [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- **Effect:** the documented "bumper honey is discounted" signal cannot change cash, and an agent that extracts rather than harvests destroys saleable honey with no lot to show for it.
- **Fix:** derive bumper pricing from the catalog base price and apply the discount on the sale path (or delete the advisory output); route `action:extraction` through `harvestApiaryHoney` so extraction always mints a graded lot, or clearly reject extraction as not-a-sale-path.

## F-09 — Info (verified working, no fix required)

- **Evidence:** (a) `honeyGrade` is called on the harvest path and its grade is persisted to colony and lot (`registry-apiary-harvest.ts:160-181,206,257-266`); (b) `honeyQualityMultiplier` has one live caller (`registry-livestock-sales.ts:227-228`) and reaches cash via `:551-557,643-686`; (c) `buyerChannelGate` is a genuine sale gate (`apiary-quality.ts:527-556`; `registry-livestock-sales.ts:457-512`); (d) caller prices are rejected by `PRODUCT_PRICE_ARGS` (`:100-110,156-168`) with no price key in the generated `sell_product` schema (`input-schema-fallbacks.json`); (e) `sell_product` / `sell_direct` are registered and routed to the shared handler (`markets.ts:1030-1044,1117-1124`; `market-channels.ts:205-214,376-383`); (f) cash, reputation and NAV settle (`registry-livestock-sales.ts:643-686`; `scoring.ts:298-315,321-322,387`); (g) all other named apiary helpers have live callers (`harvestCapacity`, `extractionLabour`, `dryStorageSuitability`, `geographyForageFactor`, `assessHiveSiting`, `bloomBonusForField`, `beekeeperFallout`, `resolveHoneyOversupply`). [[lat.md/tool-plumbing#Tool plumbing#Bees and apiary]]
- **Effect:** the honey value flow is reachable, observable in part, and settles real state despite the defects above — hence "Partly agent-ready", not "Not agent-ready".
- **Fix:** none; preserve these mechanics while fixing F-01–F-08.

## F-10 — Low (Info) — fixed-seed probe unavailable; no honey-sale artifact

- **Evidence:** one attempted probe, `/workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1` (only available bun binary), echoed `run started` for `scripted_farm_year` and then failed with `Canonical JSON does not allow values of type undefined`, exit code 1. The brief's predicted `EIO reading .../src/farmbench/core/rng.ts` did not reproduce; no second probe was run and no result was fabricated. `docs/reference/scripted-year-baseline.json:14-44` is profitable on seeds 1/2/3 but its driver sells eggs (`scripted.ts:618-630`), and `apiary_season_loop` only inspects (`lifecycle-drivers.ts:101-106,803-810`). [[lat.md/validity-evidence#Baselines]]
- **Effect:** no fixed-seed runtime evidence shows grade or standing changing cash; every value-flow claim here is source-verified plus unit-test/artifact evidence, not an observed honey sale.
- **Fix:** diagnose the driver-start canonical-JSON failure, then add and publish a honey-band lifecycle driver and seed-1 artifact (stage 8) so the flow is reproducible.

## Recommended fix order

1. **F-01, F-02** — make `premiumPct` real and stop caller forging of standing; without these, band-driven price is not trustworthy.
2. **F-04, F-03** — collapse the duplicate grade tables and remove the double count, then tie grade to state rather than declarations so the settled price matches the published ladder.
3. **F-05, F-06** — expose caps, grade and sale terms before the sale and make capacity observable/partial-fill so an agent can plan a lot instead of probing.
4. **F-07, F-08** — delete or wire the remaining dead fields/advisory outputs so the documented contract matches behaviour.
5. **F-10** — fix the probe/driver failure, add a honey-band lifecycle driver and reference artifact, and only then assert end-to-end agent readiness.
