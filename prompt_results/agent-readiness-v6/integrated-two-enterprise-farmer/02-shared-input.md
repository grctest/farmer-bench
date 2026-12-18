# Stage 2 - Shared input (forage → hay lot → livestock feed)

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: beef cow-calf + alfalfa/cover forage · source-only, runtime **not re-probed**.

## The seam being traced

One biomass path, not two economies: a standing forage stand is mowed into a curing windrow,
raked, then baled into an ordinary `hay`/`silage` inventory lot. That same lot is consumed by the
livestock winter reserve (`topUpWinterReserve`) and by `manage_livestock action=feed`. Nothing
mints a parallel "forage feed" currency.

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mow | `manage_forage action=schedule operation=mow_forage` (`fieldId`, `cropId/forage`, `acres`, `machineId`, `operator`) | one entry, `field_work`, phase `M/A/E`; generated schema keys from `input-schema-fallbacks.json` | `forageToolEntries` → `createOperationWorkOrder(..., {kind:'forage_field', operation:'mow_forage', cropId, storageId})` | at completion `applyForageWorkOrderCompletion` → `beginForageCut`: writes a `ForageFieldRecord{status:'curing'}` and stamps `field.lastForageCutYearIndex/Day` | scheduler completes the order; `crop-operations.ts#applyFieldOperationCompletion` dispatches the forage branch; Night curing in `advanceForageNight` via `labor-system.ts` | `ForageFieldRecord` bounded by `MAX_FORAGE_FIELDS=24`; `assertForageState` validates field ids, moisture/quality 0..100, cut day 1..365, cutAcres ≤ field acres | `manage_forage status` projects moisture band, cure advice, bale window through `projectForageWindrows` | no cash at mow (costCents 0); pasture `forageKgHa` reduced if pasture-sourced | `src/farmbench/engine/forage.ts#beginForageCut`, `#forageCutBlockReason` | source-verified |
| Rake | same tool, `operation=rake_forage` | same entry | same | `applyForageWorkOrderCompletion` adds +2 quality capped at 100 | scheduler | windrow retained | status projection | none | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | source-verified |
| Bale | same tool, `operation=bale_forage`, `storageId` | same entry | same | `baleForage` mints one inventory lot `hay`/`silage` (kg) plus one `ForageLotRecord`; pays storage cost; grades alfalfa via `harvestQualityOverlay` + `applyBaleGradeCap` | scheduler; blocked bale requeues the order and reverses costs (`scheduler/index.ts` 2624-2643) | lot quantity/value, `storageQuality`, `combustionRiskPct`; capacity gate `FORAGE_STORAGE_CAPACITY_KG`; `assertForageState` lot rules | `FORAGE_BALE_BLOCKED` notice with resumable order; `FORAGE_COMBUSTION` alert | balanced `storage`/`cash` posting for storage cost | `src/farmbench/engine/forage.ts#baleForage` | source-verified |
| Feed (explicit) | `manage_livestock action=feed` (`herd_id`, `inventoryLotId`, `quantityKg`, optional `components`, `rationPolicy`, `allowIncompleteRation`) | one `manage_livestock` entry; gated by `hasDomain('livestock')` (opening has a herd) | `feedLivestock` | debits the named lot(s); credits `herd.feedReserveKg/ValueCents`; sets `feedLot`, `feedQuality`, optional phase and acidosis stamps | Night consumption posts the feed expense | herd reserve fields; feed-lot cap; ration completeness from `evaluateRation` | `RATION_INCOMPLETE` refusal names `manage_livestock action=feed` and the opt-in arg | at consumption: `feed` debit / `inventory` credit; copper treatment posts vet/cash | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` | source-verified |
| Ration check | `evaluateRation(speciesId, components)` | engine helper (no tool) | - | none | - | pure | - | - | `src/farmbench/engine/livestock-ration.ts#evaluateRation` | source-verified |
| Winter reserve | automatic in the livestock tick | engine (no tool) | `advanceHerdForTick` | `topUpWinterReserve` consumes hay/silage FIFO, adds to reserve, books feed expense on consumption | `systems.ts#createStandardSystems` → livestock system | reserve and lot quantities; no `feedLot` set by top-up | `RATION_INCOMPLETE` notice when mix incomplete | `feed` debit / `inventory` credit at consumption | `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified |
| Buy feed / mineral | `order_input` (`inputsToolEntries`) | one entry, `field_work`/inputs domain | `inputsToolEntries` | places an input order; delivery next morning | Night delivery | scheduled `input_delivery`; inventory on arrival | `SEED_INVENTORY_SHORTAGE` style alerts | product quote from catalog + macro + shocks | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified |
| Mix TMR | `mix_tmr` (`inputsToolEntries`) | registered once in the same group | handler | builds a `tmr-ration` lot from components for compatible ruminants | none | mixed lot carries `components` | ration readout | component inventory debit | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified |

## Verified cross-checks (cleared, not findings)

- **No double harvest of one stand.** `createHarvestWorkOrder`
  (`registry-work-order-harvest.ts:245`) refuses a harvest after a forage cut in the same crop-year,
  and `createOperationWorkOrder` (`registry-work-orders.ts:914-950`) refuses a harvest while a
  non-terminal mow order exists **and** refuses a mow after a harvest-order conflict. Both
  directions are guarded, so mow → bale → harvest cannot double count the stand.
- **No parallel feed economy.** `baleForage` mints plain `hay`/`silage` product ids; the same
  `topUpWinterReserve` path consumes them, and `feedLivestock` accepts them through the animal feed
  list (`beef_cow_calf.feed` includes `hay`/`silage` in `catalog/data/animals/animals.json`).
- **Failed bale is not a silent zero-lot completion.** A blocked bale returns the state plus a
  structured notice and the scheduler requeues/reverses the order.

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | `manage_forage` registered exactly once; every action in the description has a switch branch. |
| Reachable | Pass (source) with acquisition cost | No stand at opening; the agent must plant alfalfa/cover and buy a mower and baler. Equipment rows with `mow_forage`/`rake_forage`/`bale_forage` capabilities exist in `catalog/data/equipment.json`; `create_housing`/`establish_paddock`/`assign_pasture` exist for pasture. |
| Executed | Not verified | Work-order completion path read, not run. |
| Effective | Pass for the feed-to-reserve path (source) | Reserve and feed quality feed `herdSufficiency`, growth and mortality. |
| Observable / recoverable | Partial | Windrow projection is good; the head-day budget is not bound to actual consumption (**F-03**) and the Night auto-buy has no cash gate (**F-04**). |
| Settled / durable | Pass for lot/cash (source) | Lot mint and storage charge are balanced; blocked bale reverses costs. |
| Repeatable / economical | Not verified | No run. Reference-year artifact is unprofitable on all three published seeds (committed-artifact). |

## Findings raised here

- **F-03** (Medium) - winter feed budget/cover read does not bind to actual herd consumption.
- **F-04** (Medium) - automatic emergency-feed purchase without cash gate and at nominal price.
- **F-06** (Medium) - a baled cut adds inventory NAV on top of the untouched stand mark.

See [findings-and-fixes.md](findings-and-fixes.md).
