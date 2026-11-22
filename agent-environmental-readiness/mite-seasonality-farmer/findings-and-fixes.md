# Findings and fixes — mite-seasonality farmer

Severity-ranked findings from a source-verified audit of the Varroa-seasonality operational loop. Every section-4 symbol was opened in real source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on most `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No seasonal Varroa term: `updateColony` adds a flat `daily_mite_growth/4` with no warm-month/brood/temperature input. | 2, 5 |
| F-02 | **Critical** | Mite growth is self-arresting: health +1/tick drives the growth multiplier to 0; mites stay ~0.10 all year and never reach alert/damage thresholds. | 2, 3, 5 |
| F-03 | **High** | Calibrated winter-loss and Varroa helpers (`apiaryWinterSurvivors`, `CALIBRATED_APIARY` Varroa/winter fields) are re-export-only; live winter loss is feed-driven. | 5 |
| F-04 | **High** | `get_bee_treatment_guard` is a stateless echo of `supersOn`, and `supersOn` is missing from the closed fallback schema, so the tool always returns `condemns:false`. | 1, 3, 6 |
| F-05 | Medium-High | No mite trend, predicted threshold date, or brood-season/treatment-window guidance in `Observation.apiary` or `get_apiary_quality`. | 1 |
| F-06 | Info (works) | `manage_bees treat` is routed to `manageBeesTreat`, charges a dose, applies 83%/92% efficacy over 2/42 days, sets a 56-day withdrawal, and blocks harvest. | 3 |
| F-07 | Medium-High | Forced treatment's explicit −5 standing hit is overwritten next tick by `derivedApiaryBuyerStanding`; the effective penalty is the −18 residue flag, a different constant. | 4, 6 |
| F-08 | Medium | "Condemned lot" is on-hive honey only; no stored honey lot is marked and apiary withdrawal is not a sale gate (`matchingWithdrawalActive` checks herds only). | 4, 6 |
| F-09 | **Critical** | All fixed seeds lose ~$49k–$56k; mites are cosmetic so no seasonal-mite strategy can move NAV; no counterfactual or driver proves the lens. | 7 |
| F-10 | Info (works) | Observation/alerts, `get_apiary_quality`, `manage_bees inspect`, clean-honey grading/settlement, buyer-band capacity, 1460-tick clock, dual-basis scoring. | 1, 6, 7 |
| F-11 | Medium | Apiary mite economics are low-confidence catalog estimates (`provenance: estimate/low`) with no seasonality test; no test drives treat or guard through the dispatcher. | 2, 3 |

---

## F-01 — Critical — no seasonal Varroa term anywhere in the growth path

- **Evidence:** `updateColony` (`src/farmbench/engine/bees.ts:183-208`) computes `miteLevel = min(1, miteLevel + update.miteGrowth * (1 - healthPct/100))` (`:197-200`). `BeeUpdate.miteGrowth` (`:173-179`) is a plain number. The only production caller passes `miteGrowth: rules.daily_mite_growth / 4` (`:754`) inside `createApiarySystem` (`:594`); `rules = catalog.colony` (`:596`) and `src/farmbench/catalog/data/apiary/apiary.json` pins `daily_mite_growth: 0.001`. No day, month, temperature, GDD, bloom, or brood parameter reaches mite growth. `[[lat.md/livestock#Livestock and apiary#Apiary]]` and `[[lat.md/weather]]` frame apiary outcomes as season-driven, which is untrue for mites.
- **Effect:** the persona's entire edge — warmer brood months driving Varroa — does not exist. A 365-day season is identical to 365 copies of the same day for mite pressure.
- **Fix:** add a seasonal multiplier at the `bees.ts:754` call site, e.g. `miteGrowth: rules.daily_mite_growth * varroaSeasonFactor(clock.day, wx.tMaxC) / 4`, with `varroaSeasonFactor` a warm-brood band (peak in late spring/summer, near-zero in winter) derived from the existing `weatherForRunDay` wx already computed at `bees.ts:610-618`. Extend `BeeUpdate` with an explicit `seasonFactor` or compute it inside `updateColony` from a passed day. Publish the factor through `Observation.apiary` (F-05) so the agent can plan. Add a seeded unit test asserting growth in July ≫ growth in January.

## F-02 — Critical — growth self-arrests; mites never reach a threshold

- **Evidence:** `updateColony` gives `healthPct = min(100, healthPct + 1)` while `miteLevel ≤ 0.5` (`bees.ts:201-206`) and `miteLevel > 0.5 ? health -5 : health +1`. Since the apiary system runs every tick (4/day), `starting_health_pct: 80` reaches 100 in ~5 ticks, after which `(1 - 100/100) = 0` and growth stops. From `starting_mite_level: 0.1` (apiary.json), cumulative growth ≈ `0.00025 × Σ(0.20…0.01) ≈ 0.0005`, so `miteLevel ≈ 0.1005` at year end. Alert at `>0.4` (`bees.ts:552-557`) and damage at `>0.5` (`bees.ts:204-205`) are unreachable.
- **Effect:** neglect is free; treatment has no benefit; the `apiary:mite` alert (and its `manage_bees action:treat` enabling hint) never fires in a real season. Tests that show `miteLevel: 0.9`/`1` hand-inject the value (`tests/unit/agent-readiness-v2-crossfile.test.ts:37`, `tests/unit/agent-readiness-wave-h.test.ts:75`).
- **Fix:** recompute the health feedback so it slows but never zeroes growth (e.g. floor the multiplier at 0.15), and raise/scale `daily_mite_growth` in the warm band so an untreated hive crosses 0.4 by roughly day 120 and 0.5 (with health loss) by late summer. Keep immediate/cumulative efficacy (0.83/0.92) meaningful against that curve. Add a 365-day seeded neglected-vs-treated counterfactual asserting a threshold crossing and lower final health/honey in the neglected arm.

## F-03 — High — calibrated winter-loss and Varroa helpers are dead

- **Evidence:** `apiaryWinterSurvivors` (`src/farmbench/engine/calibrated-livestock.ts:313-319`) and `CALIBRATED_APIARY.winterLossPct {min:25,max:35}`, `varroaTreatmentCentsPerHive:800`, `varroaEfficacyPct {min:80,max:95}`, `varroaWithdrawalDays:56` (`:283-291`) have no callers; `src/farmbench/engine/bees.ts:3-8` only re-exports them. Live winter loss is the feed-shortfall population cut at `bees.ts:886-905`; live treatment numbers come from the raw `apiary.json` fields.
- **Effect:** `[[lat.md/livestock#Livestock and apiary#Apiary]]`'s "calibrated winter-loss curve and Varroa treatment economics" are advertised but inert, so "mites raise winter loss" is not implemented and catalog bands do not bind (`[[lat.md/validity#Validity#Calibration and performance]]`).
- **Fix:** either wire the helpers into `createApiarySystem` (apply `apiaryWinterSurvivors`/mite-conditioned `winterLossPct` at the season boundary and source treatment cost/efficacy/withdrawal from `CALIBRATED_APIARY`) or delete them and stop claiming calibration in `lat.md/livestock.md:23`. Add a calibration-band test tying the live numbers to the published ranges.

## F-04 — High — `get_bee_treatment_guard` is stateless and its input is unreachable

- **Evidence:** `src/farmbench/tools/livestock/bees.ts:7-23` registers only `get_bee_treatment_guard` (name at `:11`); its invoke body is `forcedTreatmentCondemnsLot(input['supersOn'] === true)` (`:16-19`) and never touches `state.apiary`. `supersOn` does not appear in `src/farmbench/tools/input-schema-fallbacks.ts`; `src/farmbench/tools/registry.ts#fallbackInputSchema:233-246` sets `additionalProperties:false`, and `src/farmbench/runner/tool-validation.ts#validateToolArgs` rejects unknown properties. No entry in `REQUIRED_TOOL_ARGS` (`registry.ts:250-286`) guides `manage_bees` treat either.
- **Effect:** the only enabling tool named for treatment cannot answer "is there honey on, what is my mite load, am I in withdrawal, does forcing condemn a lot?" A caller sending `supersOn` is rejected; omitting it yields `condemns:false` always.
- **Fix:** rewrite the handler to read `state.apiary` by `colonyId` and return `{ miteLevel, inWithdrawal, honeyKg, supersOn: honeyKg>0, condemns: forcedTreatmentCondemnsLot(honeyKg>0), standingHit, withdrawalDaysRemaining, enablingTool:'manage_bees' }`. Add `supersOn` (and `colonyId`) to `input-schema-fallbacks.ts`/`TOOL_ARG_KEYS_BY_NAME`, and add `required` alternatives for `manage_bees action=treat` so `colonyId` and `inventoryLotId` are explicit. Add a dispatcher test for the guard with real apiary state.

## F-05 — Medium-High — no season/trend projection for the agent

- **Evidence:** `ApiaryObservation` (`src/farmbench/engine/observe.ts:212-224`) and its builder (`:749-762`) expose `miteLevel`, `withdrawalActive`, `inBloom`, `buyerStanding`, but no `miteGrowthPerDay`, `miteTrend`, `predictedThresholdDay`, or warm-brood flag. `apiaryQuality` (`src/farmbench/tools/registry/foundation.ts:382-418`) mirrors that. `inBloom` uses `apiaryBloomActive(clock.day)`, not a Varroa season. `apiaryAlerts` (`bees.ts:513-592`) fires only after `miteLevel > 0.4` — too late to plan a treatment and, per F-02, never.
- **Fix:** add `miteGrowthPerDay`, `varroaSeason`, `predictedAlertDay`, and `treatmentWindowOpen` to `ApiaryObservation` and `get_apiary_quality`, sourced from the new seasonal helper in F-01 and the catalog `mite_treatment_days`/withdrawal. Add a forward-looking `apiary:miterisk` alert with `enablingTool:'manage_bees'` and args `{action:'treat', colonyId, inventoryLotId}` before the colony is damaged.

## F-06 — Info (verified working, no fix required)

- `manage_bees` registration and dispatch: `src/farmbench/tools/livestock/apiary.ts:33-42` → `registry-livestock-bees.ts#manageBees` → `registry-livestock-bees-actions.ts#manageBeesTreat` (imports of `forcedTreatmentCondemnedKg`/`forcedTreatmentStandingHit` at lines 14-18).
- Treatment guards and state mutation in `manageBeesTreat`: colony/population checks, duplicate treatment/withdrawal refusal, `LABEL_VIOLATION` with supers on, product-lot validation, one-dose consumption, `miteTreatment` and `honeyWithdrawalUntilTick` writes, `chemical`/`inventory` ledger posting.
- Efficacy settlement in `createApiarySystem`: `bees.ts:823-855` (accumulated growth, 83% immediate at 2 days, 92% cumulative at 42 days, clamp/persist at `:855,934`).
- Withdrawal enforcement: `registry-apiary-harvest.ts:23-63` (Evening-only, `LABEL_VIOLATION`, `withdrawalDaysRemaining`); `apiaryAlerts` withdrawal notice at `bees.ts:579-589`; split blocked during treatment/withdrawal in `manageBeesSplit`.
- Observation and quality reads: `observe.ts:212-224,749-762,959`; `foundation.ts:382-418,574-580`. Clean honey grades and settles: `registry-livestock-sales.ts:113-125,457-512,555`; `registry-apiary-harvest.ts:75-215`.

## F-07 — Medium-High — forced-treatment standing hit is overwritten and inconsistent

- **Evidence:** `manageBeesTreat` computes `standingScore = buyerStanding(counters).score - forcedTreatmentStandingHit()` (5, `operational-rule-helpers.ts:39,53-55`) and persists `buyerStanding` on the apiary entry. But `createApiarySystem`'s final `apiary = apiary.map(entry => ({ ...entry, buyerStanding: derivedStanding }))` (`bees.ts:1024-1028`) overwrites it every tick. `derivedApiaryBuyerStanding` (`bees.ts:140-171`) recomputes from contracts plus `chemicalResidueViolation`, so the lasting score is `50 + min(20,years×4) − 18` (residue) rather than base −5. `buyerStanding` banding and the 18-point residue penalty are in `src/farmbench/engine/apiary-quality.ts#buyerStanding:226-260`.
- **Effect:** from a baseline of 54 (`reliable`), the advertised −5 leaves 49 (`reliable`, no capacity change), while the residue-derived recomputation gives 36 (`watch`, 100 lb cap). The result data's `standingHit:5` and returned standing are stale after one phase tick; the documented and effective penalties disagree.
- **Fix:** make the forced-treatment hit a persisted input to `derivedApiaryBuyerStanding` (e.g. `forcedTreatmentPenalty` on the apiary seam, applied in `bees.ts:140-171`), or have `manageBeesTreat` persist only the `chemicalResidueViolation` flag and return the derived score. Pick one published penalty (5 or 18), document it in `[[lat.md/livestock-systems#Livestock systems#Disease and health]]`, and add a test that advances one tick after a forced treatment and asserts the band/capacity.

## F-08 — Medium — condemnation is on-hive only; no lot/selection gate at sale

- **Evidence:** `manageBeesTreat` condemns `apiaryEntry.colony.honeyKg` (zeroes it, posts `losses`/`inventory`) but never inspects `state.inventory` for `honey_extracted` lots. `matchingWithdrawalActive(state.livestock, productId, clock.ticks)` (`registry-livestock-sales.ts:275-280`) checks herd treatments (`food-safety.ts:51-74`), not `apiary[].honeyWithdrawalUntilTick` or `chemicalResidueViolation`. Withdrawal is enforced at harvest (`registry-apiary-harvest.ts:45-63`) only.
- **Effect:** a lot extracted before a forced treatment stays saleable; there is no lot-level "condemned" rejection at `sell_product`, despite the guard tool's name (`forcedTreatmentCondemnsLot`). `[[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]`'s withdrawal/withdrawal-gate promise covers herds only.
- **Fix:** add a `condemned` flag (with reason) to honey lots in `registry-apiary-harvest.ts`; set it on matching stored lots in `manageBeesTreat` when `force && honeyKg>0`; extend `matchingWithdrawalActive` or add `apiarySaleBlocked(state, productId)` and reject at `sell_product` with a dedicated code. Update the tool description of `get_bee_treatment_guard` to describe the actual on-hive destruction.

## F-09 — Critical — no profitable seed; seasonal mite timing cannot move NAV

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot; `README.md:3-7` says the benchmark is not proven playable. With F-01/F-02/F-03, mites never affect health/honey/winter NAV at attainable levels, so treating or not treating changes cash only by the dose cost and harvest delay. `[[lat.md/validity-evidence#Validity evidence#Baselines]]` notes no profitability floor is enforced; its "profitable on one of the three seeds" sentence is stale.
- **Fix:** after F-01–F-03 land, add a `mite_response` lifecycle driver and a treated-vs-neglected counterfactual asserting lower terminal NAV (or higher mortality cost) in the neglected arm on seed 1; then rebalance apiary revenue/fixed costs toward a published profitability floor and enforce it in `scripts/check-reference-year.ts` and the V-gates (`[[lat.md/validity#Validity#Publication gates]]`).

## F-10 — Info (verified working, no fix required)

- 4 phases × 365 days = 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`; `[[lat.md/simulation#Simulation core#Phase clock]]`).
- `Observation.apiary`, mite/withdrawal/health/feed/queen alerts, `get_apiary_quality`, `manage_bees inspect` (stage 1).
- `manage_bees establish` creates a colony with catalog starting health/population/mite and posts a balanced hive purchase (`registry-livestock-bees.ts#manageBees`); `place`/`feed`/`water`/`requeen`/`split`/`reposition` all mutate real state.
- Treatment efficacy/withdrawal settlement and harvest blocking (F-06); clean-honey grading, buyer-band capacity, and settlement to cash (stage 6).
- Dual-basis scoring and standard/ruleset separation (`[[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]`, `[[lat.md/architecture#Architecture#Rulesets and comparability]]`).

## F-11 — Medium — calibration provenance and test coverage gaps

- **Evidence:** `apiary.json` ends with `provenance: {"source":"estimate","confidence":"low"}` while `[[lat.md/catalog-domains#Catalog domains#Registers and realism data]]` expects provisional values tagged; `varroaEfficacyPct` lives in `calibrated-livestock.ts:289` but the live path uses raw 0.83/0.92. No test references `manageBeesTreat`, `get_bee_treatment_guard`, `daily_mite_growth`, or a season of mite growth; the apiary observation tests (`agent-readiness-v2-crossfile.test.ts:24-57,255-298`) hand-set `miteLevel`.
- **Fix:** tag the apiary mite fields in `PROVISIONAL_REGISTER` (`catalog/provisional.ts`) if they remain estimates, or bind them to `CALIBRATED_APIARY` bands and add a calibration-band check. Add (1) a dispatcher test for `manage_bees action=treat` asserting dose consumption, `miteTreatment`, withdrawal, and knockdown at 2/42 days, (2) a guard-tool test with real colony state, and (3) a 365-day seasonality counterfactual.

## Recommended fix order

1. **F-01, F-02** — give mites a warm-brood seasonal curve and make growth reach the alert/damage thresholds; without this the strategy has nothing to optimise.
2. **F-03** — wire (or remove) the calibrated winter-loss/Varroa helpers so mite-driven colony loss and treatment economics are real.
3. **F-04, F-05** — expose a state-reading guard and forward-looking season/trend projection so an agent can perceive and time treatment before damage.
4. **F-07, F-08** — make forced-treatment standing loss persistent and consistent, and make condemnation reach stored honey lots and the sale gate.
5. **F-11** — add dispatcher/lifecycle tests and bind or tag calibration; then **F-09** — publish a `mite_response` driver/counterfactual, rebalance economics, and enforce a profitability floor once runtime probes are available.
