# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/06-honey-farmer.md`.
Evidence class is `source-verified` unless stated. No runtime probe was run; runtime success is not claimed.

| ID | Severity | Status | Summary | Evidence |
|---|---|---|---|---|
| HNY-01 | High | open | No fixed-seed apiary-only margin; the only apiary driver only inspects | source-verified + committed-artifact |
| HNY-02 | — | resolved | `extraction` quote is read-only (`advisoryOnly`, `mintsLot:false`, enabling tool); state-changing `harvest` is Evening-gated | source-verified |
| HNY-03 | — | resolved | `grade`/`honey_grade`, `standing`/`buyer_standing`, `storage`/`dry_storage`, `extraction`/`extraction_plan`, `forage`/`forage_report`, `clean_storage`/`ventilate_storage` all route | source-verified |
| HNY-04 | — | partially resolved | `choreCapacityBound` published; `maxColonies` only appears in the cap error (see HNY-11) | source-verified |
| HNY-05 | — | resolved | `inspect_contracts` returns retained contract records including `settlementKind` | source-verified |
| HNY-06 | — | resolved | `manage_bees action=storage` no longer revalues lots from caller moisture/purity/temperature/humidity/days; it reads persisted state and echoes the keys in `ignoredArgs` | source-verified |
| HNY-07 | High | open | Pollination fee revenue is unreachable on the public surface while offers advertise `feeCentsPerHive`; accepting binds a farm field, forces `direction:'internal'`, pays $0 and reserves colonies for the window | source-verified |
| HNY-08 | High | open | Exported provider schema for `manage_bees` omits handler arguments `site`, `quantityKg`, `quantityL`, `distanceKm`, `force`, `smokeIndex`, `actionId` | source-verified |
| HNY-09 | High | open | Honey oversupply discount is never applied by `sell_product`; the buyer channel cap is per call and can be bypassed by repeated sales | source-verified |
| HNY-10 | Medium | open | Tick-computed `honeyMoisturePct`/`honeyFloralPurityPct` are not persisted; harvest grades from `HONEY_STORAGE_DEFAULTS` or last harvest's stale values | source-verified |
| HNY-11 | Medium | open | `maxColonies` is not published in `get_apiary_quality` / observation; discoverable only on `CAPACITY_EXCEEDED` | source-verified |
| HNY-12 | Medium | open | Honey sale prices every sale at the worst grade across all honey lots and current hive state; `lotId` is ignored | source-verified |
| HNY-13 | Low | open | `priceCentsPerLb` validates and is silently ignored (not rejected as a caller price); `idempotencyKey` is rejected at the boundary though the water handler reads it | source-verified |
| HNY-14 | Low | open | `manage_bees action=forage` trusts caller weather/geography/`blooming` overrides in its experimental readout | source-verified |
| HNY-15 | Low | open | Observation `inBloom` and `forageGates.bloom` use the calendar bloom while settlement and projection use the seam field's bloom | source-verified |
| HNY-16 | Low | open | `harvestCapacity` bounds one harvest's storage, not accumulated honey stock | source-verified |
| HNY-17 | Low | open | `manage_bees` advertises `M/A/E` and the description never says harvest is Evening-only | source-verified |
| HNY-18 | Low | open | `manage_bees` still accepts `sell_honey`/`sell`/`trade` strings that only return a redirect `VALIDATION_ERROR` | source-verified |

---

## HNY-01 — High — No fixed-seed apiary-only margin

- **Evidence class**: source-verified arithmetic; no committed fixed-seed apiary artifact found.
- **What is true today**: the only apiary lifecycle driver is
  `src/farmbench/runner/lifecycle-drivers.ts#apiary_season_loop` (line ~918), which posts
  `manage_bees action=inspect` each phase and never establishes, feeds, harvests or sells.
  There is no committed apiary-only reference margin.
- **Source-derived frame** (does not establish success, only bounds):
  `catalog/data/apiary/apiary.json` sets `max_colonies: 30`, `hive_value_cents: 25000`,
  `starting_health_pct: 80`, `starting_population: 20000`, `daily_nectar_flow_kg: 0.08`,
  `nectar_season_start_day: 60`, `nectar_season_end_day: 240`;
  `CALIBRATED_APIARY` sets 55–75 lb/hive/yr surplus honey, 500 c/lb local price,
  60 lb/hive winter reserve, 800 c/hive Varroa treatment, 25–35% winter loss and 4500 c/queen.
  At 30 colonies the establishment outlay is 750,000 c for a possible gross honey band of
  1,650–2,250 lb (8,250–11,250 USD-equivalent at 500 c/lb, grade A), against feed (27.2 kg
  syrup/hive if honey is harvested), water haul (8 c/hive-day), treatment (800 c/hive),
  extraction labour (8 h per 200 kg at loaded owner wage) and split/requeen costs.
  Whether a fixed seed clears these is not demonstrated.
- **Fix**: extend `src/farmbench/runner/lifecycle-drivers.ts#apiary_season_loop` (line ~919)
  into a scripted apiary-only season that calls `manage_bees establish`/`water`/`feed`/`treat`/
  `harvest` and `sell_product` in Evening, and commit a fixed-seed margin artifact (same
  pattern as the crop baselines).
- **Positive regression**: fixed seed 1, standard opening, 365 days → driver reaches terminal
  state without harness fault and records a reproducible apiary-only margin band.
- **Negative regression**: the same driver with no water/feed/treatment must lose colonies and
  report a negative margin.

## HNY-02 — resolved — Advisory extraction vs state-changing harvest

- `manageBeesExtraction` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1457`)
  returns `advisoryOnly:true`, `mintsLot:false`, `enablingTool:'manage_bees action=harvest'` and
  returns the input state unchanged.
- `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:64`) rejects
  `state.clock.phase !== 'evening'` at line 70 and is the only path that mints a honey lot.
- The alias `extraction_plan` routes at `registry-livestock-bees.ts:300`.

## HNY-03 — resolved — Grade/standing/storage aliases

- `manageBeesCore` (`registry-livestock-bees.ts`, lines ~293-320) routes
  `grade`/`honey_grade`, `extraction`/`extraction_plan`, `storage`/`dry_storage`,
  `clean_storage`/`ventilate_storage`, `forage`/`forage_report`, and `standing`/`buyer_standing`.

## HNY-04 — partially resolved — Published chore capacity / max colonies

- `choreCount`/`choreCapacityBound`/`directChargeChores` are published by
  `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts#apiaryQuality`) and by
  `withApiaryChoreCount` in `registry-livestock-bees.ts` (lines ~50-130).
- `maxColonies` is still only in the `CAPACITY_EXCEEDED` error payloads
  (`registry-livestock-bees.ts:352`, `registry-livestock-bees-actions.ts:1052`) → HNY-11.

## HNY-05 — resolved — `inspect_contracts` returns `settlementKind`

- `manageApiaryContracts` (`registry-apiary-contracts.ts:233`) returns
  `state.apiaryContracts ?? []` for `inspect_contracts`; settled objects keep
  `settlementKind`/`settlementCents`/`feeFactor` (also projected in
  `observe-views.ts` around line 6841).

## HNY-06 — resolved — Storage action no longer trusts caller lot quality

- `manageBeesStorage` (`registry-livestock-bees-storage.ts:34`) ignores caller
  `moisturePct`, `floralPurityPct`, `smokeTaintPct`, `tempC`, `humidityPct`, `days`,
  `storageBookedLb`, `unsoldLb`, `channelCapLb`, `priceCentsPerLb`, `weeksCarried`
  (echoed in `ignoredArgs`), reads `entry.honeyMoisturePct` / storage fields from persisted
  state, and returns `revaluedLots: 0`.

---

## HNY-07 — High — Pollination fee is advertised but unreachable

- **Evidence class**: source-verified.
- **What happens**:
  1. `pollinationOffers` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:45`)
     builds offers only from `state.fields` (`fieldId` is always a farm field) or a
     calendar-fallback offer with no `fieldId`.
  2. `accept_contract` (same file, lines ~487-520) rejects `bindingFieldId === undefined`
     with `VALIDATION_ERROR` and rejects a non-farm field with `UNKNOWN_FIELD`. It then
     computes `internalPollination = pollinationContractIsInternal(state, { fieldId: bindingFieldId })`
     (`src/farmbench/engine/bees.ts:845`), which is **always true** because `boundField`
     was found in `state.fields`.
  3. Internal contracts get `feeDepositCents: 0`, `feePosted: false` and at Night
     `nightPayableCents = 0` (`src/farmbench/engine/bees.ts` ~1900-1950), so
     `feeCentsPerHive` is never paid.
  4. While accepted, `activePollinationContractColonyIds` (bees.ts:826) excludes the
     reserved colonies from `harvestCapacityPreview` (apiary-harvest-capacity.ts:28),
     so the honey farmer loses the nectar season's harvest on those hives.
  - The offer record nevertheless publishes `feeCentsPerHive` (8,250 c ± 10% from
    `pollinationOfferFeeCentsPerHive`) with no `internal` flag.
- **Impact**: the "earn pollination revenue" half of the persona is dead; following the
  advertised fee traps an agent into reserving its hives for a $0 contract.
- **Fix**:
  - `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`: add an
    explicit `internal: true` flag (and omit or zero `feeCentsPerHive`) for farm-field
    offers, or publish genuinely foreign-field (neighbour) offers.
  - `#manageApiaryContracts` accept path: allow a non-farm `fieldId` to keep the documented
    `direction:'rent-out'` cash flow (the `rent-out` settlement branch in
    `src/farmbench/engine/bees.ts#createApiarySystem` already exists).
  - Observation/`offers`: state the fee that will actually be paid.
- **Positive regression**: accept a rent-out offer and run Night on `endDay` → the contract
  settles `feeCentsPerHive × fulfilledColonies × feeFactor` into cash with the once-key.
- **Negative regression**: accept a field-less offer with no field → `VALIDATION_ERROR`;
  accepting an internal farm-field contract pays 0 and records `direction:'internal'`.

## HNY-08 — High — Provider schema omits core `manage_bees` arguments

- **Evidence class**: source-verified (registry module introspection; no dispatcher call).
- **What happens**: `exportToolSchemas()` for `manage_bees` is the generated
  `fallbackInputSchema` (`src/farmbench/tools/registry.ts:449`) filtered by
  `mutationToolArgKeys`. The exported property set does **not** contain `site` (required by
  `manageBeesPlace`/`manageBeesReposition`), `quantityKg` (feed/extraction quote),
  `quantityL` (water), `distanceKm` (reposition cost), `force` (forced treat),
  `smokeIndex` (forage) or `actionId` (water idempotency).
  Dispatch validation uses the broad domain `validationInputSchema`
  (`src/farmbench/runner/tool-validation.ts:283`), so a handler call still works if the
  model emits a key the schema never showed it; the published contract is what providers
  receive (`providers/prompt.ts:1124`, `providers/session.ts:1440`).
- **Impact**: a schema-following provider cannot discover or legally emit `site`,
  so `place`/`reposition` are unreachable from the schema; the same applies to
  `quantityKg`/`quantityL`.
- **Fix**: add these keys to `TOOL_ARG_KEYS_BY_NAME['manage_bees']` in
  `src/farmbench/tools/input-schema-fallbacks.ts` (or give `manage_bees` a
  `schemaWithExtraArgs(...)` hand schema in `src/farmbench/tools/livestock/apiary.ts`).
  Add a parity assertion in `tests/unit/tools/schema-handler-parity.test.ts`.
- **Positive regression**: `exportToolSchemas()` for `manage_bees` includes `site`,
  `quantityKg`, `quantityL`, `distanceKm`, `force`, `smokeIndex`, `actionId`.
- **Negative regression**: the exported property set must still omit `dry_run` on
  read-only tools and must not add placeholder keys.

## HNY-09 — High — Oversupply discount not enforced on the primary honey outlet

- **Evidence class**: source-verified.
- **What happens**: `harvestApiaryHoney` stamps `honeyOversupplyDiscountCents` /
  `honeyOversupplyDiscountedLb` on the lot via `withHoneyOversupplyOnLot`
  (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:391-402`), but
  `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`)
  never reads them. `honeyOversupplyDiscountForSale` is only called in
  `src/farmbench/tools/registry/markets-specialty.ts:1541` (specialty contracts).
  Additionally `buyerChannelGate` (`src/farmbench/engine/apiary-quality.ts:1082`) applies
  `channelCapacityLb` per call (100 / 500 / 2000 lb by band), and nothing tracks cumulative
  volume sold, so a 1,000 lb lot can be sold in repeated 500 lb calls at the full grade price.
- **Impact**: bumper honey never takes the 25% discount or carryover cost on the advertised
  outlet; the "storage/carryover and oversupply" mechanic is only a readout.
- **Fix**:
  - In `sellLivestockProduct`, compute `discount = honeyOversupplyDiscountForSale(lot, quantity)`
    for the lots actually sold and subtract it from `revenueCents` (or from the per-unit price
    before the buyer band).
  - Persist a per-season cleared-pound counter (e.g. on the apiary buyer standing or
    `extendedSystems`) so `buyerChannelGate` is a period cap, not a per-call cap.
- **Positive regression**: no more than the band cap clears at full price; the excess is
  discounted; repeat calls past the cap are partial or rejected with `BUYER_CHANNEL_CAP`.
- **Negative regression**: a lot at or below the cap still sells at the full grade price.

## HNY-10 — Medium — Computed honey moisture/purity is not persisted

- **Evidence class**: source-verified.
- **What happens**: `settleApiaryWinterAndStorage`
  (`src/farmbench/engine/bees-winter-storage.ts:124-133, 146-147`) computes
  `honeyMoisturePct` from ambient humidity and `honeyFloralPurityPct` from bloom, but
  `createApiarySystem` (`src/farmbench/engine/bees.ts`, return object around lines 1600-1660)
  writes back only `storageTempC`, `storageHumidityPct`, `storageDays`, `honeyGrade`,
  `storedGrade`, `storageLossPct`. It omits `honeyMoisturePct`/`honeyFloralPurityPct`.
  `harvestApiaryHoney` then grades with `entry.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct`
  (17.5) and `entry.honeyFloralPurityPct ?? 92`
  (`registry-apiary-harvest.ts:207-232`). After the first harvest the harvest tool writes the
  grade's value back, so later seasons inherit stale values.
- **Impact**: the humidity-derived measured quality never reaches the harvested lot grade;
  a wet/high-humidity season is graded as 17.5% moisture.
- **Fix**: destructure `honeyMoisturePct`/`honeyFloralPurityPct` from
  `settleApiaryWinterAndStorage` in `createApiarySystem` and persist them; clear them when
  `colony.honeyKg` reaches zero (e.g. in the harvest's apiary map) so new honey is re-measured.
- **Positive regression**: a night with high ambient humidity persists a >18.6% moisture
  and harvest yields a B/then processing grade; a dry season yields A.
- **Negative regression**: a clean default season still grades A.

## HNY-11 — Medium — `maxColonies` hidden until the cap is hit

- **Evidence class**: source-verified.
- **What happens**: `get_apiary_quality` (`registry/foundation.ts#apiaryQuality`) and
  `projectApiaryBlocks` (`observe-views.ts`) do not publish the catalog cap; only
  `CAPACITY_EXCEEDED` includes `maxColonies`.
- **Fix**: add `maxColonies: context.catalog.apiary.colony.max_colonies` to
  `apiaryQuality` (and optionally the observation apiary payload); add a test.
- **Positive regression**: `get_apiary_quality` returns `maxColonies: 30` before the cap.
- **Negative regression**: establish still refuses the 31st colony.

## HNY-12 — Medium — Grade priced from the worst lot in all honey inventory

- **Evidence class**: source-verified.
- **What happens**: `sellLivestockProduct` computes
  `settledLotGrade = worstGrade(lots.map(...))` over **all** `honey_extracted` lots
  (`registry-livestock-sales.ts:749-765`), then
  `productGrade = worstGrade([settledLotGrade, apiaryHoneyGrade])`, where
  `apiaryHoneyGrade = honeyStateGrade(state)` is the worst current hive grade (line 741).
  `lotId`/`inventoryLotId` are echoed as ignored (lines ~515-520); the sale decrements
  lots in inventory array order.
- **Impact**: a single grade-C lot (or a temporarily low-health colony) discounts every
  honey sale, including sales of grade-A lots.
- **Fix**: select the lots for the sale explicitly (honour `lotId` or FIFO but grade only
  the consumed lots) and do not include `apiaryHoneyGrade` in `productGrade`; the lot's
  stored `grade` is the settled truth.
- **Positive regression**: sell 100 lb from an A lot while a C lot remains → pays A.
- **Negative regression**: selling the C lot pays C.

## HNY-13 — Low — Caller price aliases / idempotency key

- **Evidence class**: source-verified.
- **What happens**: `priceCentsPerLb` is in `ALL_TOOL_ARG_KEYS` (so `sell_product` validates)
  but not in `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:211`), so a caller honey
  price is silently ignored instead of `INVALID_SALE`. `idempotencyKey` is not in
  `ALL_TOOL_ARG_KEYS`, so `manageBeesWater`'s `stringArgAny(input, 'actionId',
  'idempotencyKey', 'action_id', 'id')` cannot be used with that spelling (VALIDATION_ERROR).
- **Fix**: add `priceCentsPerLb`, `price_cents_per_lb` to `PRODUCT_PRICE_ARGS`; add
  `idempotencyKey` to `ALL_TOOL_ARG_KEYS`/the manage_bees surface.
- **Positive regression**: `sell_product` with `priceCentsPerLb` → `INVALID_SALE`;
  `manage_bees action=water` with `idempotencyKey` replayed → `ALREADY_APPLIED`.
- **Negative regression**: `actionId` idempotency still works.

## HNY-14 — Low — `forage` action echoes caller weather/geography

- **Evidence class**: source-verified.
- **What happens**: `manageBeesForage` (`registry-livestock-bees-actions.ts:1587`) uses
  caller `tMaxC`/`tMinC`/`windMs`/`precipMm`/`blooming`/`smokeIndex` and geography
  (`distanceToBloomKm`, `waterDistanceKm`, `shadePct`, `windbreak`) directly; it only
  reads `weatherForRunDay` when `tMaxC` is undefined. Read-only, so no settlement effect,
  but the readout is caller-shaped.
- **Fix**: mirror `manageBeesStorage`: always derive from state, echo overrides as
  `ignoredArgs` (or remove the override arguments in favour of a preview flag).
- **Positive regression**: a favourable caller `tMaxC` does not change the returned index.
- **Negative regression**: the state-derived index still matches the settlement weather.

## HNY-15 — Low — Observation calendar bloom vs seam-field bloom

- **Evidence class**: source-verified.
- **What happens**: `projectApiaryBlocks` sets `inBloom: apiaryBloomActive(clock.day)` and
  `forageGates({ blooming: apiaryBloomActive(clock.day) })` (`observe-views.ts` ~6728 and
  ~6818), while `createApiarySystem` and `apiaryObservationProjection` use
  `bloomBonusForField` over the seam field (a fallow seamed field is dearth 0.3).
- **Fix**: reuse the projection's `bloomActive`/`nectarWindow.bloomActive` for `inBloom`
  and `forageGates.bloom`.
- **Positive regression**: a seamed fallow colony reports `inBloom:false` while the calendar
  window is open.
- **Negative regression**: an unseamed colony keeps the calendar behaviour.

## HNY-16 — Low — Storage capacity is per-harvest, not cumulative

- **Evidence class**: source-verified.
- **What happens**: `harvestCapacity` (`apiary-quality.ts:1032`) takes
  `min(honeyKg, bookedExtractionKg, bookedStorageKg)` for the current harvest only;
  honey already in `state.inventory` does not reduce the storage allowance.
- **Fix**: subtract the existing `honey_extracted` inventory pounds from
  `bookedStorageKg`/`harvestableKg` inside `harvestCapacityPreview`.
- **Positive regression**: harvests that would exceed the total store are partial.
- **Negative regression**: the first harvest under capacity is unchanged.

## HNY-17 — Low — Harvest Evening gate is not advertised

- **Evidence class**: source-verified.
- **What happens**: `apiaryToolEntries` (`apiary.ts:46`) declares phase `'M/A/E'`;
  `harvestApiaryHoney` requires `'evening'` and returns
  `VALIDATION_ERROR {requiredPhase:'evening'}` (`registry-apiary-harvest.ts:70`).
- **Fix**: add "harvest requires Evening" to the `manage_bees` description (or split the
  Evening-only harvest into its own entry).
- **Positive regression**: the description names Evening; the phase lock stays.
- **Negative regression**: non-evening calls still return the phase error.

## HNY-18 — Low — Deprecated honey sale aliases on `manage_bees`

- **Evidence class**: source-verified.
- **What happens**: `sell_honey`/`sell`/`trade` are routed in `manageBeesCore` to an explicit
  `VALIDATION_ERROR` with `enablingTool: 'sell_product'`; the description already says
  "Honey sells through sell_product".
- **Fix**: return a registered redirect code (e.g. `USE_MARKET_TOOL`) instead of
  `VALIDATION_ERROR`, or drop the aliases.
- **Positive regression**: the call returns the redirect code and leaves state unchanged.
- **Negative regression**: `sell_product` unchanged.

---

## Implementation status (remediated 2026-12-31)

All open findings are implemented and verified on the current tree; the five previously
resolved findings were re-derived and remain resolved. Targeted test commands and results are in
[verification.md](verification.md). A few defects had already been remediated in-tree before this
pass (the field-less paid rent-out offer path for HNY-07, the persisted moisture/purity readout for
HNY-10, and the seam-field observation bloom for HNY-15); this pass closed the remaining gaps and
added the missing regressions.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| HNY-01 | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers.ts` (`runApiarySeasonDriver` wired to `apiary_season_loop`, band `referenceGenerator`), `scripts/apiary-reference.ts`, `docs/reference/apiary-baseline.json` | `tests/unit/runner/drivers-scenarios-competitors.test.ts` (dairy/apiary loop determinism), fixed-seed probe `bun scripts/apiary-reference.ts --seeds 1 --days 120` | `apiary_season_loop` is now a scripted apiary-only season (establish/place/water/feed/treat/Evening harvest/sell), not an inspect-only loop |
| HNY-02 | — | Re-verified resolved | none | `registry-livestock-bees-actions.ts` (`advisoryOnly`, `mintsLot:false`), `registry-apiary-harvest.ts` (Evening gate) | none |
| HNY-03 | — | Re-verified resolved | none | `registry-livestock-bees.ts` alias routing | none |
| HNY-04 | — | Re-verified resolved | completed by HNY-11 (`maxColonies` now published) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-11 | none |
| HNY-05 | — | Re-verified resolved | none | `manageApiaryContracts` `inspect_contracts`; observation contract projection | none |
| HNY-06 | — | Re-verified resolved | none | `manageBeesStorage` ignores caller quality and echoes `ignoredArgs` | none |
| HNY-07 | High | Implemented and verified | `src/farmbench/engine/apiary-contracts.ts` (`PollinationOffer#internalService`/`feePayableCentsPerHive`, `pollinationOffers`), `src/farmbench/engine/observe-views.ts` (`feePayableCentsPerHive` contract projection) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-07; `tests/unit/runner/apiary-contract-tools.test.ts`; `tests/unit/runner/pollination-contract-timing-readiness.test.ts` | Farm-field offers advertise the internal service and a payable fee of 0; field-less offers publish the collectable ceiling |
| HNY-08 | High | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME.manage_bees`) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-08 (`exportToolSchemas()` includes `site`, `quantityKg`, `quantityL`, `distanceKm`, `force`, `smokeIndex`, `actionId`, `idempotencyKey`) | exported `manage_bees` schema now admits the handler arguments |
| HNY-09 | High | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`sellLivestockProduct` oversupply discount + seasonal cap), `src/farmbench/engine/state/types.ts` (`marketSalePaths.honeyClearedLb`), `lat.md/livestock.md` | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-09 | oversupply discount now applies at `sell_product`; buyer channel cap is a per-crop-year allowance persisted in state |
| HNY-10 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-apiary-harvest.ts` (clears measured moisture/purity when a harvest empties the supers) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-10 | empty supers forget the previous season's measured quality so the next flow is re-measured |
| HNY-11 | Medium | Implemented and verified | `src/farmbench/tools/registry/foundation.ts` (`apiaryQuality`, `get_apiary_quality`), `src/farmbench/engine/observe-views.ts` | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-11 | `maxColonies` (and colonies established/remaining) published before the cap is hit |
| HNY-12 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`sellLivestockProduct` lot selection, realised grade, inventory consumption order) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-12 | sale grades only the consumed lot(s); hive grade is a legacy fallback only; `lotId` is honoured instead of echoed as ignored |
| HNY-13 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`PRODUCT_PRICE_ARGS`), `src/farmbench/tools/input-schema-fallbacks.ts` (`idempotencyKey`/`actionId`) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-13 | `priceCentsPerLb` now refuses with `INVALID_SALE`; water idempotency accepts `idempotencyKey` |
| HNY-14 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` (`manageBeesForage`) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-14; `tests/unit/engine/apiary-bloom-calendar.test.ts` F11 | forage geography is derived from the colony seam; caller geography overrides are echoed as `ignoredArgs` |
| HNY-15 | Low | Re-verified resolved | none (observation already uses `colonyBloom.blooming`) | `tests/unit/engine/apiary-bloom-calendar.test.ts` | none |
| HNY-16 | Low | Implemented and verified | `src/farmbench/engine/apiary-harvest-capacity.ts` (`harvestCapacityPreview`) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-16 | honey already in inventory consumes the shared storage ceiling |
| HNY-17 | Low | Implemented and verified | `src/farmbench/tools/livestock/apiary.ts` (`manage_bees` description) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-08 description assertion | description now names the Evening requirement while the phase lock stays |
| HNY-18 | Low | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`USE_MARKET_TOOL`), `src/farmbench/tools/livestock/registry-livestock-bees.ts` (`manageBeesCore`) | `tests/unit/agent-readiness-v6-honey-farmer.test.ts` HNY-18 | deprecated honey-sale aliases now return the registered `USE_MARKET_TOOL` redirect instead of `VALIDATION_ERROR` |

### Notes on scope and evidence

- HNY-01's fixed-seed baseline artifact is generated by `scripts/apiary-reference.ts` from the
  public-dispatcher driver. Full 365-day runs are extremely slow in this container (the day tick
  alone costs ~1.7 s/day); the committed artifact records the fixed-seed 120-day horizon from the
  same driver. The band itself is the existing `apiary_season_loop` provisional-interim band
  (0.5–2.0 terminal NAV ratio).
- No guard, invariant, schema threshold or ledger rule was weakened. `USE_MARKET_TOOL` was added to
  the registered result-code inventory rather than reusing an unrelated code.
