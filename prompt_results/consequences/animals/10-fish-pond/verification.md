# Verification - fish pond

This audit is **source-first**. No runtime probe was authorized, and no
tests, lint, typecheck, `lat check`, full check chain or live model provider
was run. Every "verified" statement below is either read from source
(**source-verified**) or from committed artifacts (**committed-artifact**);
nothing is **runtime-probed**.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | Prompt default `standard`; current source pins `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, line 233) |
| Opening scenario | Canonical `buildStartingState`: one leased parcel, 10,000,000c cash, no pond, no `labour`, no `water` seam |
| Observability / detail | `full` / prompt `herd`; source default `individual` (`resolveLivestockDetail`, line 139) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365; 730 for year-boundary carry-over |

## Evidence base read

- `lat.md/` design docs: `livestock.md`, `livestock-systems.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `scoring.md`,
  `finance.md`, `invariants.md`, `scheduler.md`, `weather.md`,
  `land-water.md`, `enterprise-economics.md`, `persistence.md`,
  `error-model.md`, `marketing-channels.md` (fish price), and
  `environmental-systems.md` (waste/spill).
- Root `README.md` and `CHANGELOG.md`.
- Source: `engine/animal-enterprises.ts`, `engine/systems.ts`,
  `engine/lifecycle-chains.ts`, `engine/lender.ts`,
  `engine/market-sale-paths.ts`, `engine/scoring.ts`, `engine/machinery.ts`,
  `engine/water-rights.ts`, `engine/weather.ts`,
  `engine/species-husbandry.ts`, `engine/agronomy.ts`,
  `engine/scheduler/machine-capability.ts`,
  `engine/scheduler/index.ts`, `tools/registry-work-order-activation.ts`,
  `tools/registry/crop-animal-expansion.ts`,
  `tools/registry/structures.ts`, `tools/tool-codes.ts`,
  `runner/dispatcher.ts`, `catalog/schemas.ts`, `catalog/animals.ts`,
  `catalog/provisional.ts`, `persistence/persisted-json.ts`,
  `state/invariants-extra.ts`.
- Committed tests (as artifacts, not executed):
  `tests/unit/engine/crop-animal-expansion.test.ts`,
  `tests/unit/entity-readiness/animals-fish-pond.test.ts`,
  `tests/unit/engine/animal-enterprises-fish-grade.test.ts`.
- Prior `prompt_results/consequences/animals/10-fish-pond/*` - **historical
  leads only**.

## Source-derived checks (performed by reading/grepping, not executing)

| Check | Result |
|---|---|
| `fish` in `ANIMAL_IDS` | Absent; `ANIMAL_IDS` has 9 species (`catalog/schemas.ts:319-329`), `ClosedAnimalIdSchema` rejects extras (line 344); committed test `animals-fish-pond.test.ts:594-621` asserts the rejection |
| `fish` in `catalog/data/equipment.json` crop scope | 0 occurrences |
| `advanceAquacultureNight` caller | `engine/systems.ts:120` inside `createAquacultureSystem`; system always listed (`systems.ts:141`) |
| Aquaculture reset at year rollover | None: `grep -rn aquaculture src/farmbench/engine` reaches only `systems.ts`, `invariants-extra.ts` and `observe*` |
| `fishLienSaleGuard` callers | Tool `crop-animal-expansion.ts:672`, engine `animal-enterprises.ts:1559`, public export `public/engine.ts:972` |
| `fishSpillContainmentQuote` callers | Definition only (`species-husbandry.ts:1461`); no production caller |
| `residueLb` readers | Writer `animal-enterprises.ts:1441`; invariant `invariants-extra.ts:251-252`; no economic reader |
| `sourcePondId` readers | Writer `animal-enterprises.ts:1380`; declaration `storage-state.ts:132`; no reader |
| `worstNightDeaths` readers | Writer `animal-enterprises.ts:973-983`; harvest clear 1407-1409; no reader |
| `buyerChannelGate` callers | Honey sale only (`registry-livestock-sales.ts:1123`); not fish |
| Pond reference in work-order activation/scheduler/capacity | None: `grep` over `registry-work-order-activation.ts`, `registry/scheduler.ts`, `scheduler/capacity.ts` finds no fish/pond/aquaculture |
| Pond reference in `structureInUse` | None (`tools/registry/structures.ts:51-173`) |
| Fish refusal codes registered in `tool-codes.ts` | Unregistered: `POND_LIMIT_REACHED`, `FIELD_NOT_OWNED`, `FIELD_ALREADY_PONDED`, `FINGERLING_CAP_EXCEEDED`, `WORK_ORDER_REQUIRED`, `WORK_ORDER_NOT_ACTIVE`, `NO_SURVIVORS`, `ALREADY_CARED`, `ALREADY_AERATED`, `ALREADY_TREATED`, `NOTHING_TO_REPAIR`, `DEAD_FISH_NOT_SALEABLE`, `UNSOUND_LOT`, `RESIDUE_HOLD_ACTIVE`. Registered: `OUT_OF_SEASON`, `ALREADY_STOCKED`, `POND_NOT_STOCKED`, `INVALID_QUANTITY`, `INSUFFICIENT_INVENTORY`, `WORKER_UNAVAILABLE`, `UNKNOWN_STRUCTURE`, `SALE_REQUIRES_LIEN_RELEASE` |
| Dispatcher treatment of an unregistered code | `runner/dispatcher.ts:1575-1587` records a harness error and returns `HARNESS_ERROR` |
| Fish activation in tests | The tests force `status: 'active'` directly: `activeOrder` (`crop-animal-expansion.test.ts:100-109, 713-724`) and the FP-06 `activate` helper (`animals-fish-pond.test.ts:401, 417`) |
| Pond drought authority | `pondDroughtSeverity` uses raw `dailyWeather` (`animal-enterprises.ts:444-450, 849-851`); the farm authority is `droughtSeverityForState` (`water-rights.ts:393-402`) with `weatherForStateRead` (`weather.ts:2125`) |
| Pond water accounting | `pondWaterSupplyL` reads `state.water` and writes nothing (`animal-enterprises.ts:458-497`); no `usedMl` write |
| Max single-night death share | `0.005 x (1 + max stress 2.7) = 1.85%`, below `POND_MASS_MORTALITY_SHARE` 0.5 |
| Pond structure sale path | `sell_structure` has no pond occupancy check; the pond id is in `structures[]` (`animal-enterprises.ts:1182-1192`) |
| Build vs sale ledger account | Build debits `equipment` (1166-1169); sale credits `structures` (`structures.ts:260-297`) |
| Stocking ledger account | Debits `livestock` (1242-1245); no fish credit path |
| Committed two-cycle evidence | `crop-animal-expansion.test.ts:586-651` harvests, restocks and harvests again with distinct lot ids - engine-level only |

## Replay and year-boundary assertions (source-derived, not executed)

1. **No year rollover reset.** No engine handler on the day-365 rollover
   touches `extendedSystems.aquaculture`. `stockedYearIndex`, `growthDays`,
   `maturedYearIndex/Day`, `healthPct`, `survivalPct`, `oxygenPct`,
   `diseasePressurePct`, water stamps, `worstNightDeaths*` and structure
   `condition`/`resaleValueCents` are copied forward.
2. **Carry-over harvest stays legal.** `pondActionInSeason`
   (`animal-enterprises.ts:431-441`) admits `stockedYearIndex < yearIndex`
   before day 60, and the season window is 60-330
   (`lifecycle-chains.ts:318-357`).
3. **Carry-over leak.** `harvestFishPond` leaves `stockedYearIndex/Day` in
   `...rest` (1412), so the same exception admits a **fresh** stocking on days
   1-59 (FB-FISH-05).
4. **Durability.** `parsePersistedState` keeps `extendedSystems` as an object
   (`persisted-json.ts:139-141`); `assertCropAnimalCareState` bounds pond
   acreage/cap/health/survival/growth/residue (`invariants-extra.ts:222-257`).
   Snapshots are content-hashed (`lat.md/persistence.md`).
5. **Determinism of the Night advance.** `advanceAquacultureNight` is a pure
   function of state, clock and seed; the committed test asserts two calls on
   the same input are equal (`crop-animal-expansion.test.ts:569-571`).
6. **Grade durability.** A harvested lot keeps its grade because later pond
   changes never rewrite the lot (`fishLotConsumptionBlock`,
   `animal-enterprises.ts:1540-1545`).
7. **Settlement durability.** Ledger postings are balanced by
   `postLedgerEntry` and survive snapshots; `finance.cashCents` is re-derived
   from the journal after each pond posting.

## Authorized probe evidence

**None.** No probe was authorized by the operator, so no fixed-seed public
dispatcher calls were made, and no call log, state hash or seed output is
claimed. `PROBE_DIGEST_VERSION`/`assertProbeAuthorized`
(`engine/authorized-probe.ts`, described in `lat.md/finance.md`) is the seam
that would gate one; it was not used.

## Explicit non-re-probed statements

- No 365-day or 730-day pond cycle was run; survival, mortality, weather,
  water shortage, grade, price and NAV deltas are derived from constants and
  formulas, not observed.
- Seeds `2` and `3` were not run.
- No `bun test`, lint, typecheck, `lat check`, full check chain or model
  provider was invoked.
- The committed tests were read as artifacts only; their pass/fail state was
  not re-established here.
- Economic figures in `README.md` and `gate-10` are arithmetic from published
  constants (500 fingerlings/acre, 300c stocking, 500c care, 400c repair
  point, 500c/lb, 1.5 lb/fingerling, 120 growth nights, survival ~45-55%),
  not settlement output.

## Confidence

- **High** for FB-FISH-01/02/03/05/08/11/14/15: each is a direct code path or
  missing literal, cross-checked against the dispatcher and committed tests.
- **Medium** for FB-FISH-04/06/07/09/10/12/13/16: the mechanics are clear, but
  their severity and the best fix involve calibration or design intent that a
  runtime probe would settle.
- Nothing here is claimed as **runtime-probed**.
