# Stage 3 — Ration and nutrition (the copper trap)

**Verdict:** Partially functional. The defining copper outcome (160 mg/kg × dose, >50 mg/head toxic, 28-day withdrawal, 5000¢ + 750¢/head vet, up to 20% mortality) is fully wired on the `minerals` action, but the ration scorer does not enforce the forbidden feed, and the copper math is not recomputed at the tick from persisted mineral choice. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sheep ration `required: ['hay']`, `substitutes: ['silage','sheep-mineral']`, `forbidden: ['mineral-mix']` | `src/farmbench/engine/livestock-ration.ts:78-83` (`SPECIES_RATIONS`) | source-verified |
| Hay + sheep-mineral scores complete (multiplier 1); hay-only also complete | `src/farmbench/engine/livestock-ration.ts:179-231` (`evaluateRation`) | source-verified |
| `evaluateRation` never inspects `ration.forbidden` | `src/farmbench/engine/livestock-ration.ts:218-230` | source-verified |
| Feed action flags forbidden mineral-mix via `assessFeedHazard` (health −12, value ×0.5) | `src/farmbench/engine/livestock-ration.ts:261-319`; wired at `src/farmbench/tools/livestock/registry-livestock.ts:422-430`, `:546-562` | source-verified |
| Copper constants 160 mg/kg, toxic 50 mg/head, 28 days, 5000 + 750/head, 20% mortality | `src/farmbench/engine/livestock-nutrition.ts:62`, `:64`, `:74`, `:76-78`, `:70` | source-verified |
| `assessCopperPoisoning` sheep×mineral-mix only; dose math + outcome tag | `src/farmbench/engine/livestock-nutrition.ts:500-571` | source-verified |
| `applyCopperPoisoning` stamps treatment/withdrawal and head loss; herd vs individual paths | `src/farmbench/engine/livestock-nutrition.ts:678-781` | source-verified |
| Live caller: `minerals` followup consumes lot, posts vet cost, records chain audit | `src/farmbench/tools/livestock/registry-livestock-followups.ts:548-714` | source-verified |
| Tick copper handling is only a feed-lot hazard factor, not the dose outcome | `src/farmbench/engine/livestock-tick.ts:896-941` (`copperMismatch` at `:917-918`) | source-verified |
| Observation copper band derives from herd mineral inventory, not inventory lot | `src/farmbench/engine/observe-alerts.ts:1291-1308`, `:1440-1472` | source-verified |
| Ration switch penalty live in `herdDiscipline` | `src/farmbench/engine/livestock-ration.ts:328-340`; `src/farmbench/engine/livestock-husbandry.ts:232-247` | source-verified |
| 5 L water/day from catalog consumed at tick | `animals.json:85`; `src/farmbench/engine/livestock-tick.ts:943-951`, `livestock-tick-helpers.ts:329` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_livestock` (domain `livestock`, phase M/A/E) actions:
  - `feed` — `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk` (tool description `src/farmbench/tools/livestock/livestock.ts:17`; fallback keys `input-schema-fallbacks.ts:284-345`, `:422-496`).
  - `minerals` — `inventoryLotId`, `quantityKg`, `clearDeficiencies` (`registry-livestock-followups.ts:555-556`, `:606`).
  - `water` via `manage_water` (`livestock.ts:39-53`).
- **Registration / availability.** `manage_livestock` available only when `state.livestock.length > 0` (`livestock.ts:18`), prerequisite `livestock`; its action table includes `feed` and `minerals` (`registry-livestock.ts:1708-1731`; `registry-livestock-followups.ts` handler dispatch at `:73-84`). Provider-visible, single registration.
- **Handler.** Feed path: `registry-livestock.ts:370-660`. Hazard computed at `:422-430`; value/health debited at `:546-562`; lot/ration stamp at `:572-595`; `feedHazardCode` returned at `:643-645`. Minerals path: `registry-livestock-followups.ts:548-714`: accepts `mineral-mix` and `sheep-mineral` lots (`:562-565`), consumes inventory (`:597-602`), supplements (`:607`), assesses copper (`:624-629`), applies toxicity (`:631-637`), posts vet ledger (`:638-657`), writes chain audit (`:661-682`).
- **Engine mutation.** `supplementMinerals` (`livestock-nutrition.ts:181`) writes `herd.minerals.inventoryKg` and +0.5 health; `applyCopperPoisoning` (`:678`) writes head loss, health penalty, value write-down, treatment record (herd path `:703-723`; individual path `:725-781` stamps `diseaseId: 'copper_toxicity'`, `withdrawalUntilDay/Day`, infected/exposed). Tick reads persisted feed lot at `livestock-tick.ts:896-920`.
- **Scheduler/Night caller.** Copper dose is committed synchronously at the tool action; **no Night recomputation** from persisted mineral choice. The nightly tick applies only the simplified lot hazard (`feedHazardHealthFactor`, `livestock-tick.ts:921-940`) and `herdDiscipline` applies `rationSwitchPenalty` (`livestock-husbandry.ts:232-247`) if `herd.feedLot.lastRationChange*` is stamped.
- **Persisted state + invariants.** `herd.minerals`, `herd.treatments[]` (28-day withdrawal = 112 ticks), `herd.healthPct`, `herd.head`, `herd.valueCents`, `herd.individuals[]` with withdrawal stamps. `assertLivestock` bounds health/reserves (`invariants-livestock.ts:262-279`); treatment record integrity via `recordTreatment` guards (`livestock-health.ts:33-60`).
- **Observation / alert.** `buildObservation` feed-hazard alert (`observe.ts:278-295`); copper band via `assessCopperRisk` (`observe-alerts.ts:1291-1308`, `:1440-1472`). The pre-feed warning keyed to a cattle-mineral lot in `state.inventory` is absent → SH-06.
- **Ledger / NAV settlement.** Vet cost debit `veterinary`, credit `cash` (`registry-livestock-followups.ts:638-657`), cash recomputed from ledger (`:666-672`); head loss reduces herd value via `applyCopperPoisoning` (`:694-700`) and NAV herd bucket (`scoring.ts:389-394`).
- **Exact source symbols.** `SPECIES_RATIONS` `livestock-ration.ts:57`; `evaluateRation` `:179`; `assessFeedHazard` `:261`; `rationSwitchPenalty` `:328`; `assessCopperPoisoning` `livestock-nutrition.ts:500`; `applyCopperPoisoning` `:678`; `mineralsFollowup` `registry-livestock-followups.ts:548`; `copperMismatch` `livestock-tick.ts:917`; `observe-alerts.ts:1291`.
- **Evidence class.** source-verified; arithmetic of 160 mg/kg × kg / head vs 50 mg/head toxic is source-derived, not runtime-probed.

## §3 specific checks

- **Hay + sheep-mineral adequate:** source-verified complete, multiplier 1 (`livestock-ration.ts:218-230`). Pass.
- **Cattle mineral-mix explicitly rejected:** **fails in `evaluateRation`** (SH-01, High) though the feed handler separately flags it (`assessFeedHazard` → `COPPER_TOXICITY`). The `minerals` action deliberately accepts the cattle bag and poisons the sheep rather than refusing it (comment at `registry-livestock-followups.ts:559-561`), which matches the brief's intended trap but not the ration-scorer claim.
- **Copper outcome once:** `assessCopperPoisoning` + `applyCopperPoisoning` called exactly once per `minerals` action (`:624-637`); withdrawal recorded through `recordTreatment` with `withdrawalTicks = 28*4 = 112` (`:562-563`, `:703-708`). Pass.
- **Withdrawal blocks lamb/wool/cull sale:** enforced by `livestockSaleGate` (`livestock-sale-gate.ts:292-310`) on every product outlet via `livestockProductGateBlock` (`registry-livestock-sales.ts:213-255`, called at `:446-452`). Pass.
- **Water restriction:** 5 L/head/day in catalog (`:85`), consumed per tick (`livestock-tick.ts:943-951`, `livestock-tick-helpers.ts:329`), shortfall reduces health/condition. Pass.
- **Bad ration switch shock:** `rationSwitchPenalty` active 7 days at 0.6 health/day, wired from persisted feed-lot change dates (`livestock-husbandry.ts:232-247`). Pass.
