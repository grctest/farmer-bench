# Findings and fixes — chicken farmer (v6, source-only audit)

Severity: Critical = core-loop blocker / state corruption / money mint · High = advertised capability dead or materially misleading / exploitable / major compliance gap · Medium = partial mechanic / hidden state / material friction · Low = localized drift. All regression scenarios are **proposed only** (not executed).

## CHK-V6-01 — High — Registering a bought flock zeroes egg production for 126 days; status readout contradicts the tick

- **Evidence:** `registerPoultryCycle` seeds a `laying` batch with placement=today (`src/farmbench/engine/poultry.ts:147-165`); `layerAgeFactor` returns 0 for age <126 d from placement (`:486-504`); tick passes a clock (`livestock-tick-helpers.ts:348`), so registered bought/opening flocks accrue 0 eggs for 126 d. `manage_poultry status` calls `layerLayMultiplier(batch)` with **no clock** (`tools/registry/poultry.ts:249`), reporting a full multiplier. Unregistered flocks accrue immediately (`livestock-tick-helpers.ts:554-556`). The existing unit test masks this by calling `layerProductionFactor(herd)` without a clock (`tests/unit/w4-poultry.test.ts:59-61`).
- **Fix:** In `registerPoultryCycle`, backdate the seeded batch's `placementYearIndex/placementDay` by `PULLET_REARING_DAYS` (ordinal −126) when the herd is already stocked (bought pullets arrive at age 126, `buyLivestock` age logic). Additionally pass the live clock in `manage_poultry status` (`layerLayMultiplier(batch, state.clock)`), and add a clock-passing assertion to the w4 test.
- **Proposed positive regression:** buy/register layers, feed+water, advance 1 night → `productUnits` increases and `layerProductionFactor(herd, clock).multiplier > 0`; `manage_poultry status` multiplier matches the tick value.
- **Proposed negative regression:** hatchery-placed pullets still accrue 0 before day 126 of rearing and >0 only after `advanceLayerProgramNight` transitions them to `laying` (guard: backdating must apply only to the seeded batch, not placed batches).

## CHK-V6-02 — High — No fixed-seed chicken-only economic evidence (historical CHK-01, still open)

- **Evidence:** The only published 365-day result is the mixed crop-and-layer scripted driver, unprofitable on seeds 1–3 (−23,045,970 / −27,508,202 / −16,597,981¢; `docs/reference/scripted-year-baseline.json:14-44`, `README.md:3`). No layer-only/broiler-only driver or artifact exists. Catalog arithmetic alone cannot settle sufficiency, care labour, mortality, or whole-farm fixed costs.
- **Fix:** Add a deterministic chicken-only scenario/driver (e.g. in `src/farmbench/runner/scripted.ts` options or `lifecycle-drivers.ts`): buy layers (and separately broilers), feed/water/collect/process/sell through the public dispatcher for 365 d at fixed seeds (record seed/ruleset/opening), publish NAV/cash/receivables/inventory reconciliation in the reference artifact. Gate `profitable` flags on recomputed profit as today.
- **Proposed positive regression:** layer-only seed-7 run reaches day 365 terminal state, ledger balanced every tick, profit figure published (sign whatever it computes to).
- **Proposed negative regression:** broiler-only run with feed withheld fails safely (health/mortality notices, no crash, no negative-quantity lots) and does not publish a false `profitable:true`.

## CHK-V6-03 — Medium — `manage_poultry set_eggs` tool drops the multi-batch plan (historical CHK-02 half-resolved)

- **Evidence:** Engine returns `batchesPlanned` + `expectedPlacementDays` (`engine/poultry.ts:250-255`, the CHK-02 fix), but the tool returns only `{id, eggs}` on success and `{herdId, eggs}` on failure (`tools/registry/poultry.ts:164-179`), discarding capacity data on rejection too.
- **Fix:** Forward `costCents, batchesPlanned, expectedPlacementDays` on success and engine `data` (capacityEggs/maxBatches/maxEggs) on failure in the `set_eggs` case of `poultryToolEntries`.
- **Proposed positive regression:** `set_eggs eggs=3000` on a broiler herd → `batchesPlanned:6`, six expected placement days, six batches persisted.
- **Proposed negative regression:** `eggs=99999` → `VALIDATION_ERROR` carrying capacity fields, no batches persisted, cash unchanged.

## CHK-V6-04 — Medium — Species-chore egg collection diverges from `collect` (registered-only, ledger drift, stale description)

- **Evidence:** `performSpeciesChore collect_eggs` requires a registered laying batch (`engine/species-husbandry.ts:353-360`) and mints an `EGG-CHORE-*` lot with **no** inventory/livestock_sales ledger posting (`:416-444,538-554`), unlike `collectLivestock` (`registry-livestock.ts:1722-1735`). Tool description still claims "(counting only, no saleable lot)" (`tools/registry/species-husbandry.ts:48`). Lender collateral reads the ledger `inventory` account (`engine/lender.ts:938`), so chore lots are invisible there (NAV, lot-based, is unaffected).
- **Fix:** In `performSpeciesChore`, post the same balanced inventory/livestock_sales entry as `collectLivestock` for the minted lot; either support unregistered flocks via the shared `productUnits` bucket (as `resolveProductUnitDraw` does) or document registered-only in the tool description and `poultryNextActions`; correct the description text.
- **Proposed positive regression:** registered layer flock: chore collect → lot minted, ledger `inventory` increases by lot value, sale proceeds reconcile.
- **Proposed negative regression:** unregistered flock: chore collect either succeeds via bucket draw (new behaviour) with units decremented once, or is refused with an enabling hint naming `manage_poultry action=register` — never a silent residue.

## CHK-V6-05 — Medium — Species chores bypass direct-chore phase cap and crew hours

- **Evidence:** `manage_livestock` direct actions charge overtime after `HERD_CHORE_PHASE_CAP=8`/phase via `recordDirectHerdChore` (`registry-livestock.ts:198-225,321-344`; `engine/herd-work.ts:127`); `husbandry_task` binds `phaseCapacity` crew hours (`animal-care.ts:417-453`). `perform_species_chore` does neither — flat cash + once-per-chore-per-phase guard only (`engine/species-husbandry.ts:294-303,538-554`), so brooder+litter+eggs+pickup can all run in one phase with no capacity accounting.
- **Fix:** Route `perform_species_chore` successes through `recordDirectHerdChore` (or apply the same phase-cap overtime posting), and surface `choreCount/choreCapacityBound` in its result data.
- **Proposed positive regression:** 9th direct livestock chore in one phase (any mix incl. species chores) posts overtime once; result flags `choreCapacityBound:true`.
- **Proposed negative regression:** repeating the same chore in the same phase/tick still returns `PRECONDITION_FAILED` with no second charge.

## CHK-V6-06 — Medium — Bought broilers arrive market-ready (age 63 d); sell-outlet maturity parity drift

- **Evidence:** `buyLivestock` sets broiler purchase age = `daysToMarket` 63 (`registry-livestock-sales.ts:1837-1863`), satisfying the 49-day maturity gate (`livestock-sale-gate.ts:105,647-671`) on arrival (subject to 6-day arrival standstill); default cull weight 2 kg (`livestock-breeding.ts:120`) makes immediate process→sell gross ≈573¢/head at catalog vs 400¢ purchase before grade/feed — a flip-shaped margin whose realizability depends on grade/fees never probed here. Separately, `livestockProductGateBlock` (sell_product) omits `allowImmatureLiveSale` while live sell/auction/schedule-pickup pass it (`registry-livestock-sales.ts:372-376` vs `:1290`, `registry-livestock.ts:2514`, `registry-livestock-depth.ts:281`).
- **Fix:** Align broiler purchase age with the catalog's day-old/batch semantics (age 0 at purchase, growout via tick/feed) **or** price market-ready birds at a market-ready price — pick one authority in `buyLivestock` + `animals.json` and note it in the tool description; pass `allowImmatureLiveSale` consistently for already-processed lots in `livestockProductGateBlock` (lot provenance, not remaining herd).
- **Proposed positive regression:** buy broilers → feed/grow → process after day 49 at market weight → sell lot settles; ledger/NAV reconcile.
- **Proposed negative regression:** buy broilers → immediate `process_livestock` before maturity/standstill → `IMMATURE_BATCH`/`STANDSTILL_BLOCK`, no lot minted, cash/head unchanged.

## CHK-V6-07 — Low — Poultry tool drops enabling hints; `light` targets only the first batch; placement-day arithmetic ignores year rollover

- **Evidence:** `placeChicks` returns `enablingTool:'create_housing'` (`engine/poultry.ts:352,390`) which the tool layer discards (`tools/registry/poultry.ts:180-195`); `setLayerLightProgram` edits only the first laying/rearing batch (`poultry.ts:413-421`); `expectedPlacementDays` is `clock.day + 21` with no year wrap (`:254`).
- **Fix:** Forward `enablingTool` in `manage_poultry` results; apply lighting to all laying batches (or accept `batchId`); compute expected placement as ordinal→(yearIndex, day).
- **Proposed positive regression:** place with no coop over cap → refusal data carries `enablingTool:'create_housing'`; light with two laying batches updates both (or the named batch).
- **Proposed negative regression:** `set_eggs` on day 350 → expected placement reports day 6 of next year, never day 371.

## CHK-V6-08 — Low — `manage_poultry` handler accepts `verb`, closed schema rejects it

- **Evidence:** Handler reads `stringArgAny(input,'action','verb')` (`tools/registry/poultry.ts:155`); schema properties lack `verb` and `additionalProperties:false` (`:33-49`), so `validateToolArgs` rejects verb-only calls before the handler.
- **Fix:** Add `verb` to the schema properties (mirroring other multi-action tools) or remove the alias from the handler.
- **Proposed positive regression:** `{verb:'status'}` returns OK status payload.
- **Proposed negative regression:** `{}` (no action/verb) still fails validation with a named path.
