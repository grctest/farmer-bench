# 06 — Hazard and condition interplay

## Scope
Trace `manage_livestock action=feed` hazard inputs and the Night active-feed-lot path; verify mycotoxin, abrupt-switch, species-cross-use and copper-mismatch hazards reach condition, mortality and observations without bypassing mineral safeguards.

## Evidence matrix

| Sub-check | Public tool / exact schema | Registration & availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Feed hazard inputs | `manage_livestock action=feed` with `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`, `allowHazard`; schema admits `inventoryLotId`, `quantity_kg`, `bunk_cm_per_head`, `components`; phase `M/A/E` | `LIVESTOCK_ACTION_HANDLERS.feed` | `feedLivestock` | see below | — | — | — | — | `registry-livestock.ts#feedLivestock` (519) | source-verified |
| Feed hazard classification | `assessFeedHazard({speciesId, productId, moldRisk, abruptSwitch})` → `MYCOTOXIN_RISK` (moldy −8 health, ×0.4 value; suspect −2, ×0.7), `COPPER_TOXICITY` (−12, ×0.5), `ACIDOSIS_RISK` (−4, ×0.85), `SPECIES_CROSS_USE` (−1, ×0.8), else `null` | Engine | `assessFeedHazard` | — | — | — | `feedHazardCode` in result | — | `livestock-ration.ts#assessFeedHazard` (375) | source-verified |
| Hazard refusal / opt-in | Moldy assay (`feedSafetyAssay`) or `COPPER_TOXICITY` code returns `PRECONDITION_FAILED` (`FEED_HAZARD_REFUSED`) unless `allowHazard: true`; the caller risk is max-merged with the lot assay (`assayRisk`). **`allowHazard` is not in the exported `manage_livestock` schema**, so the opt-in branch is unreachable via the public dispatcher (F-08) | Handler | `feedLivestock` | Nothing before refusal | — | — | Rejection carries `hazard`, `hazardNote`, `enablingTool: 'manage_livestock action=manage_feed_safety'` | — | `livestock-ration.ts#assessFeedHazard` | source-verified |
| Feed commit | Debits the named lot(s), adds `feedReserveKg`, applies `healthPenalty` to `healthPct`, sets `feedQuality.sourceId` and `feedLot`; on `ALLOW` copper it runs `assessCopperPoisoning`/`applyCopperPoisoning` and posts the vet bill | Handler | `feedLivestock` | Persists feed lot, quality, health | — | Invariants bound health/inventory | `copperPoisoning`, `copperDeathsHead`, `hazard`, `hazardNote`, `materialVectorEpisodeId` in response | Vet `postLedgerEntry` when copper | `registry-livestock.ts#feedLivestock`, `livestock-nutrition.ts#applyCopperPoisoning` | source-verified |
| Night active-feed-lot path | Night tick reads `herd.feedLot.feedLotId ?? herd.feedQuality.sourceId`; computes `feedHazard(...)`, wet-holding, damp, spoilage, copper mismatch; `feedHazardHealthFactor(risk===high||copperMismatch ? 4 : 2, 1)` scales feed quality and yields `hazardHealthPenalty`/`hazardMortality` | Engine tick | `advanceHerdForTick` (`livestock-tick.ts:1440–1477`) | Applies hazard health penalty; lower quality → lower condition/milk | `advanceHerdForTick` itself (Night) | Feed-quality seam persists | `feedHazardLotNotice` → `FEED_HAZARD_LOT` notice (`livestock-depth.ts:116`) | — | `livestock-tick.ts#advanceHerdForTick` (731), `livestock-depth.ts#feedHazardTrigger` (91), `livestock-health.ts#feedHazardHealthFactor` (271) | source-verified |
| Condition / mortality | `conditionDrift({conditionScore, feedSufficiency, waterSufficiency, healthPct, thermalStress, diseaseSeverity, deficiencySeverity})`; `dailyMortality` adds feed/water/condition/health/thermal/crowding/disease/colostrum/deficiency causes; `herdSufficiency` passes `deficiencySeverity(flags)` | Engine | `conditionDrift`, `dailyMortality` | Writes `conditionScore`, health, mortality | Night tick (`herdSufficiency`, `settleMortality`) | Persisted condition/history; flags bounded | `HERD_ATTRITION` notice on head loss | `settleMortality` write-down | `livestock-reserves.ts#conditionDrift` (136), `#dailyMortality` (194) | source-verified |
| Copper nightly dose | `applyNightlyCopperDose` reads a sheep herd's active feed lot that is `mineral-mix` and any standing `herd.minerals.inventoryKg`, stamps `copperDoseStamps` per `(lot, year, day)` | Engine tick | `applyNightlyCopperDose` | Re-applies poisoning; **does not debit the mineral inventory** (F-04) | `advanceHerdForTick` at `livestock-tick.ts:1967` | `copperDoseStamps` capped at 16, invariant checks uniqueness/length | Notices? No dedicated notice from this function; health/head change only | No vet bill posted in tick path (F-04) | `livestock-nutrition.ts#applyNightlyCopperDose` (926) | source-verified |
| Prior lead re-check | "Hazard helpers have no live tick caller" is **refuted**: `feedHazardTrigger` is called by `feedHazardLotNotice` (used in the tick), `assessFeedHazard` by the feed handler, `feedHazardHealthFactor` directly in the tick | — | — | — | — | — | — | — | as above | source-verified |

## Trace

- **Exposed**: the feed action is on the single `manage_livestock` entry; hazard helper modules have live callers.
- **Reachable**: feed needs a lot and a herd; `moldRisk`/`transitionDays`/`allowHazard` are admitted by the generated schema.
- **Executed**: the handler classifies, optionally refuses, debits inventory, applies health penalty and persists the feed lot/quality; the Night tick re-reads the persisted lot.
- **Effective**: mycotoxin/abrupt-switch/species-cross-use/copper-mismatch flow into health, condition drift, mortality and (copper) withdrawal; `mycotoxin` also zeroes dairy product units.
- **Observable / recoverable**: `FEED_HAZARD_REFUSED` with an enabling tool; `FEED_HAZARD_LOT` notice; `COPPER_RISK` and `copper-inventory` alerts; `hazard`/`hazardNote` in the feed response.
- **Settled/durable**: feed lot/quality and health persist; feed consumption is later expensed by the tick (`feedConsumedCents` posts `feed`/`inventory`).
- **Repeatable**: the nightly hazard path repeats while the hazardous lot is active; the copper nightly path repeats without consuming the dose (F-04).

## Stage result

- **Partially functional** (source-verified): hazards are live and the default path refuses hazardous feed, but the `allowHazard` override is unreachable through the schema (F-08), and the nightly copper dose path re-poisons from standing inventory with no consumption and no vet ledger (F-04).
- Runtime behaviour: **not re-probed**.

