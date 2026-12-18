# Findings and fixes

Findings for the strictly crops-only farmer audit. IDs use the `COF-` prefix so
they cannot be confused with the historical `CRO-` ids quoted in the scenario
prompt's "Current implementation notes"; the mapping to those leads is in
[verification.md](verification.md).

Every finding below was re-derived from current source or a committed artifact.
No runtime probe was authorised, so no finding claims a runtime observation.

| Id | Severity | Stage | One line |
| --- | --- | --- | --- |
| COF-01 | High | 7 | No fixed-seed crops-only margin: the committed reference year loses money on seeds 1-3 with zero harvested crop lots, and the crops-only driver band was rebased to admit a ~65% loss. |
| COF-02 | High | 6 | `sell_spot` guards the lien on one lot but settles a different lot when no `lotId` is passed. |
| COF-03 | High | 3/4/5 | Zoned D/E settlement (the default on every opening field) is a reduced re-implementation of the whole-field plant, spray and harvest pricing. |
| COF-04 | High | 5 | Zoned harvest lot ids are not order-unique; a second harvest of the same crop in one zone/year trips the inventory-lot invariant. |
| COF-05 | High | 6 | `place_limit_order` allocates `SCHED-<scheduled.length+1>`, which collides once a resting order is consumed. |
| COF-06 | High | 3/7 | The canonical crops-only lifecycle driver splits the opening field without rebuilding zones/gridRef, so its whole-field plant is refused `CAPACITY_EXCEEDED`. |
| COF-07 | Medium | 4 | Inter-zone pest/disease spillover is applied once per zone commit instead of once per tick, compounding within a tick. |
| COF-08 | Medium | 6 | `settle_elevator` with a non-positive `quantityBu` throws an engine `RangeError` classified as `HARNESS_ERROR`. |
| COF-09 | Medium | 5 | The `BIN_FULL` notice points at `sell_grain`, which is not a registered tool. |
| COF-10 | Low | 6 | `cropSaleRedirectFor` reports `lots[0].unit` for mixed-unit stock when no lot is named. |
| COF-11 | Low | 5 | `harvestToInventory` rounds every unit to a whole number, so sub-unit weight harvests can mint zero-quantity lots. |
| COF-12 | Low | 3 | The spray max-rate precheck reads only `rateLPerAcre` while the published schema requires `rate_l_ac`/`rateLPerAc`. |

No **Critical** finding was proven from source in this audit. Three findings are
harness-fault shaped (COF-04, COF-05, COF-06) but need a specific state sequence,
and COF-03 is a breadth gap rather than a crash.

---

## COF-01

**Severity:** High · **Stage:** 7 · **Evidence class:** committed-artifact + source-verified

**Claim.** There is no fixed-seed evidence that the crops-only persona can run a
profitable season, and the committed evidence available leans negative.

**Evidence.**

- `docs/reference/scripted-year-baseline.json` (committed artifact, `driver:
  scripted_farm_year`, `ruleset: standard`, 365 days, seeds 1/2/3) records
  `profitCents` of `-23045970`, `-27508202`, `-16597981` and
  `harvestedCropLots: 0` on all three seeds. Opening NAV is `35110638` cents.
- `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` (crops_only entry)
  sets `minTerminalNavRatio: 0.3` with the source comment "a 365-day crops-only
  year now settles near 0.35x opening NAV, so the former 0.5 floor is stale.
  0.3 keeps a real-loss guard on the band."
- `lat.md/runner-scripts.md` repeats the same 0.35x statement.

The reference driver is a mixed crop-and-layer script, not the crops-only
persona, so it does not by itself settle persona profitability. It is used here
only as the strongest committed economic artifact, and it is unprofitable. The
crops-only band's own documented 0.35x is the persona-specific number, and it is
a 65% NAV loss.

**Fix.** Make the crops-only economics explicit and falsifiable:
`src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` (crops_only entry) and
`#driverWithinBand`. Either (a) commit a `docs/reference/crops-only-baseline.json`
produced by `runCropsOnlyDriver` on seeds 1-3 and raise the band floor so a loss
year is a failure, or (b) if the persona is knowingly unwinnable, record a
`personaViability: 'not_viable'` disposition on the band and stop advertising the
strategy as a playable narrow scope. `#DRIVER_BANDS` is the exact owner; the
comment citing 0.35x should not be the only economic disclosure.

**Positive regression.** Fixed-seed crops-only run (seed 1, standard, 365 days)
ends at or above 1.0x opening NAV and `driverWithinBand('crops_only', ...)`
passes with a floor of 1.0.

**Negative regression.** A crops-only run that harvests nothing must fail the
band; with the current 0.3 floor a 0.35x run passes, which is the defect.

---

## COF-02

**Severity:** High · **Stage:** 6 · **Evidence class:** source-verified

**Claim.** `sell_spot` resolves the lien guard and the delivery preflight against
one lot but settles a different lot when the caller omits `lotId`.

**Evidence.** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`:

- Lien lock (lines ~219-248): with no `lotId`, `recordedLotId` is the first
  inventory lot with the crop and positive quantity, with no delivery filter.
- Delivery preflight (lines ~294-309): with no `lotId`, prefers a lot stored at
  `elevator` when delivery is enforced, else the first matching lot.
- Settlement (lines ~405-417): with no `lotId`, picks a lot stored at `elevator`
  or at `deliveryDest`.

A pledged lot B stored at the elevator can therefore be settled while the lien
guard checked an unpledged lot A that appears earlier in inventory. The same
mismatch exists between preflight and settlement when the ranked destination
differs from `elevator`.

**Fix.** In `sellSpotToolEntries`, resolve one `saleLot` once
(`lotId` → delivery-preferred → first positive same-crop lot) before the lien
block, then reuse that exact lot for the lien guard, the delivery preflight, the
moisture/grade math and `sellSpotLot`. Do not re-select per section.

**Positive regression.** Two corn lots: A unpledged in a bin, B pledged at the
elevator. `sell_spot {crop: 'corn'}` without `lotId` under delivery enforcement
must return `SALE_REQUIRES_LIEN_RELEASE` naming B.

**Negative regression.** With B unpledged, the same call sells and decrements B,
not A.

---

## COF-03

**Severity:** High · **Stage:** 3, 4, 5 · **Evidence class:** source-verified

**Claim.** On a zoned field, completed D/E work orders settle through
`applyZoneDECommit`, which prices only a subset of the factors the whole-field
handlers price. Every opening field now carries zones, so this is the default
path for the persona.

**Evidence.**

- `src/farmbench/engine/scenario.ts#buildStartingState` attaches zones to the
  opening field through `attachRealismZonesToField` (lines ~729-750). The
  opening field is 40 acres with two 20-acre strips.
- `src/farmbench/engine/scheduler/index.ts#runScheduler` skips the whole-field
  completion for zoned D/E orders (`!(deGated && deZoned)`, lines ~2644-2706),
  so `applyZoneDECommit` is the only settlement.
- Planting: `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` calls
  `src/farmbench/engine/crop-zones.ts#plantZone`, while the whole-field path is
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`. `plantZone`
  prices planting-date fitness, seed quality, population, final-stand fraction,
  variety and zone yield potential. It does not price the herbicide-carryover
  penalty, the unharvested-carryover fitness factor, the final-planting
  insurance-void factor, the seedbed/down-force factor, plate/meter setup, the
  mulch-before-till or roll bonuses, or the plow obligation that
  `applyPlantCompletion` applies (lines ~845-1025).
- Harvest: `settleZonedHarvest` composes `valueFactor` from quality, disease,
  sprout, excess N, contract fallback and pollination only
  (`crop-zone-commit.ts` lines ~561-567). The whole-field
  `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
  additionally applies `gradingFactor`, `maltingFactor`, `forageFactor`,
  `frostFactor`, `pestValueFactor` and `workerSkillFactor`
  (lines ~1367-1379), records PHI violations (lines ~861-885, 1446-1464) and
  writes a harvest summary through `upsertHarvestSummary` (lines ~1704-1734).
  The zoned path does none of these.
- Spray: the zone branch (`crop-zone-commit.ts` lines ~1434-1495) applies the
  spatial kernel and stamps PHI, then calls `consumeSpray`. It never runs the
  sub-label, coverage-efficacy or resistance logic that
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  applies (lines ~1002-1221), never stamps resistance through
  `#weedResistanceForOrder`, and `consumeSpray` silently returns the state
  unchanged when inventory is short (line ~1735).

**Fix.** Extract the whole-field factor composition into shared helpers and call
them from both paths. Concretely: `applyZoneDECommit`'s plant branch should
compose `applyPlantCompletion`'s fitness product (or a shared
`plantingFitnessForState` helper); the harvest branch should reuse
`applyHarvestCompletion`'s value-factor composition and
`upsertHarvestSummary` for a zone-scoped lot; the spray branch should reuse
`applyFieldOperationCompletion`'s efficacy/resistance/sub-label settlement.
`src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`,
`#settleZonedHarvest`, and `#consumeSpray` are the exact symbols.

**Positive regression.** Plant the same crop on the same seed/day in a zoned and
an unzoned field with identical soil; the persisted `yieldPotentialPerAcre`,
`populationFactor` and `seedQuality` must agree within tolerance. Harvest two
identical stands and compare lot `valueCentsPerUnit`.

**Negative regression.** A zoned harvest inside a spray PHI must record the
label violation exactly as the whole-field path does, and a zoned spray with no
inventory must not apply agronomic effect without a posted consumption.

---

## COF-04

**Severity:** High · **Stage:** 5 · **Evidence class:** source-verified

**Claim.** A zoned harvest lot id is derived from field, zone, crop and year
only, so a second harvest of the same crop in the same zone and year duplicates
an inventory lot id and throws in the invariant sweep.

**Evidence.** `src/farmbench/engine/crop-zones.ts#harvestZone` line 1392 builds
`L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}${cutSuffix}`. The whole-field
path uses `L-${order.id}` (`crop-completion-harvest.ts` line ~1408), which is
order-unique. `src/farmbench/engine/state/invariants.ts` asserts unique
inventory lot ids (the `assertUnique(state.inventory…)` sweep), so a duplicate
throws at the end of the tick.

**Reachability.** Requires two completed harvests of the same crop in one zone
in one crop year, e.g. an early crop harvested and the same crop replanted and
harvested again inside 365 days, or a failed/replanted stand that still ends in
a second harvest. It is narrow but reachable with a short-season double crop;
flower cuts are exempt because `cutSuffix` differs.

**Fix.** In `harvestZone`, include the work-order id or a persisted sequence in
the lot id (for example `L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}-${order.id}`),
or route through a shared lot-id allocator. The exact symbol is
`src/farmbench/engine/crop-zones.ts#harvestZone`.

**Positive regression.** Harvest corn from zone Z-01, replant corn, harvest
again in the same year: two distinct inventory lot ids and no invariant throw.

**Negative regression.** Existing single-harvest lot ids remain stable within a
run (or the id scheme is versioned), and no two lots share an id.

---

## COF-05

**Severity:** High · **Stage:** 6 · **Evidence class:** source-verified

**Claim.** `place_limit_order` derives its scheduled-item id from the current
array length, so consuming an earlier order can make a new order reuse a live id.

**Evidence.** `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
(`place_limit_order`, line ~410) sets `id: SCHED-${state.scheduled.length + 1}`.
`src/farmbench/engine/market-system.ts#settleLimitOrdersNight` removes filled or
rejected limit orders from `state.scheduled` (lines ~1695-1711). If two orders
rest as SCHED-1 and SCHED-2 and SCHED-1 fills, the next placement has length 1
and mints SCHED-2 again. `src/farmbench/engine/state/invariants.ts` asserts
unique scheduled item ids (line ~1398), so the tick throws.

**Fix.** Replace the length-based id with a persisted high-water sequence (the
same pattern as `src/farmbench/engine/scheduler/work-orders.ts#allocateWorkOrderId`)
or a collision-checked allocator over existing ids. Exact symbol:
`src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`place_limit_order`
handler).

**Positive regression.** Place two limit orders, let the first settle at Night,
place a third: three distinct ids and no invariant throw.

**Negative regression.** Rejecting or expiring orders never recycles an id, and
a replay of the same placement is idempotent.

---

## COF-06

**Severity:** High · **Stage:** 3, 7 · **Evidence class:** source-verified

**Claim.** The canonical crops-only lifecycle driver splits the 40-acre opening
field into two 20-acre fields while keeping the source field's zones (two strips
summing to 40 acres) and gridRef. Whole-field planting then books both zones and
40 acres against a 20-acre field, which is refused `CAPACITY_EXCEEDED`, so the
driver cannot plant and cannot produce a crops-only season.

**Evidence.**

- `src/farmbench/runner/lifecycle-drivers.ts#cropsOnlyOpeningState` (lines
  ~1298-1322) copies `...source` for both halves (zones, gridRef, zoneSoils)
  and only changes `acres` and `id`.
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
  fans a whole-field plant over both zones and calls
  `createOperationWorkOrder` with `acres: bookedAcres` (40) and
  `zones: [Z-01 (20 ac), Z-02 (20 ac)]` (lines ~1946-2160).
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` calls
  `acresForZoneCreate` (line ~1185), and
  `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest` rejects
  zone sums above `field.acres` with `CAPACITY_EXCEEDED` (lines ~148-157).
- The state is also invalid on its face: `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRealismContracts`
  throws `realism zone acres exceed field acres` when zone acres exceed
  `field.acres + 0.01` (lines ~408-412), and throws `gridRef is invalid` because
  the copied gridRef still names `F-001` on `F-002` (lines ~414-427). So the
  driver's opening state fails the first invariant sweep as a harness error even
  before planting.

**Fix.** In `cropsOnlyOpeningState`, rebuild zone truth for each split field:
call `buildOpeningStripZonesForField` with the new acres/width and
`attachRealismZonesToField` (also rebuilding `zoneSoils` and `gridRef`), or
explicitly clear `zones`, `gridRef` and `zoneSoils` on the split copies. Exact
symbol: `src/farmbench/runner/lifecycle-drivers.ts#cropsOnlyOpeningState`.

**Positive regression.** Run the crops-only driver on seed 1: `plant_field`
returns OK for both fields and at least one crop lot is harvested.

**Negative regression.** After the split, every field passes
`src/farmbench/engine/field-zones.ts#assertFieldZones` and no zone sum exceeds
its field acres.

---

## COF-07

**Severity:** Medium · **Stage:** 4 · **Evidence class:** source-verified

**Claim.** Pest/disease spillover between zones is priced once per zone commit.
A multi-zone order commits several zones in one tick, so the same spillover is
applied repeatedly in that tick and compounds.

**Evidence.** `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer`
runs at the end of each zone commit and keys its draw only by
seed/field/year/day/zone pair. `src/farmbench/engine/spatial-nutrients-spray-health.ts#spreadPestZoneToZone`
is additive (`to + hazard * draw * 10`), so a second call with the same draw and
source pressure adds the hazard again. The function's own comment says the
hazard form exists so "Night ticks" do not compound, but nothing guards against
multiple calls within one tick.

**Fix.** Move the spillover pass out of the per-zone commit into one pass per
tick (a scheduler/Night step), or stamp `lastSpilloverTick` on the field and
return early when it equals `completedClock.ticks`. Exact symbols:
`src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer` and its
call sites in `applyZoneDECommit`.

**Positive regression.** Two zone commits in one tick leave the same pest
levels as one commit plus one spillover pass.

**Negative regression.** With no zone commits the pest levels are unchanged, and
the per-zone pressure stays capped.

---

## COF-08

**Severity:** Medium · **Stage:** 6 · **Evidence class:** source-verified

**Claim.** `settle_elevator` accepts a non-positive `quantityBu` for a real hauled lot and then throws an engine `RangeError`, which the dispatcher reports as `HARNESS_ERROR` instead of a validation rejection.

**Evidence.** `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`
(`settle_elevator`) computes `quantity = Math.min(lot.quantity, numberArg(input,
'quantityBu', lot.quantity))` (lines ~1607-1610), then reaches
`src/farmbench/engine/elevator.ts#buildSettlementTicket` (line ~2001), whose
`assertNonNegative` throws for a negative quantity. A zero quantity later
throws in `src/farmbench/engine/markets.ts#sellSpotLot`
(`assertSaleAmounts`, "sale quantity must be finite and positive").
`src/farmbench/runner/dispatcher.ts#invokeToolCore` classifies an unexpected
`RangeError` as `HARNESS_ERROR` with `harness: true`.

**Fix.** Validate `quantityBu` at the tool boundary in the `settle_elevator`
handler: finite, positive, and at most `lot.quantity`; return
`VALIDATION_ERROR` without mutating state.

**Positive regression.** `settle_elevator {lotId, quantityBu: -1}` returns
`VALIDATION_ERROR`, the state is unchanged, and no harness error is recorded.

**Negative regression.** `settle_elevator {lotId}` settles the whole lot and
reconciles cash to the ticket.

---

## COF-09

**Severity:** Medium · **Stage:** 5 · **Evidence class:** source-verified

**Claim.** When a harvest is requeued because every bin is full, the `BIN_FULL`
notice tells the agent to use `sell_grain`, which is not a registered tool.

**Evidence.** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
lines ~708-719 build the notice with `enablingTool: 'sell_grain'`.
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` has no `sell_grain`; the grain
outlets are `sell_spot`, `sell_direct`, `settle_elevator` and `sell_product`.
`src/farmbench/engine/enabling-tool-aliases.ts#enablingToolCoverageReport`
exists precisely to report unresolved hints.

**Fix.** Change the notice's `enablingTool` to `sell_spot` (the registered grain
outlet) and keep `build_structure` in `alsoConsider`. Exact symbol:
`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`.

**Positive regression.** The `BIN_FULL` notice's enabling tool resolves in
`enablingToolCoverageReport`.

**Negative regression.** No notice or alert advertises an unregistered tool.

---

## COF-10

**Severity:** Low · **Stage:** 6 · **Evidence class:** source-verified

**Claim.** With mixed-unit lots of one crop and no `lotId`, the sale redirect
reports the unit of `lots[0]` even though the sale path may choose another lot.

**Evidence.** `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`
line 39: `const unit = named?.unit ?? lots[0]?.unit;`. The redirect list is
computed from `bushelOnly` (all lots), while `unit` describes only the first lot.

**Fix.** When no lot is named and units are mixed, omit `unit` or return the
per-lot unit list; base the redirect on the lot the sale path would actually
choose.

**Positive regression.** Mixed bushel/pound lots without `lotId` return no
misleading scalar unit.

**Negative regression.** A single-unit stock still reports its unit and the same
redirect list.

---

## COF-11

**Severity:** Low · **Stage:** 5 · **Evidence class:** source-verified

**Claim.** `harvestToInventory` rounds every harvested quantity to a whole
number regardless of unit, so a sub-unit weight harvest (lb/kg) can mint a
zero-quantity lot and always loses fractional mass.

**Evidence.** `src/farmbench/engine/harvest.ts#harvestToInventory` lines
843-846: `const quantity = Math.round(input.harvestedQuantity * …)`. The
function then accepts `quantity = 0` because it only checks
`Number.isSafeInteger`. `lat.md/crop-operations.md` states the intended rule
elsewhere: discrete bushels and flower bunches stay whole while weight units
preserve fractional mass.

**Fix.** Make the rounding unit-aware: whole numbers only for count/discrete
units (bunch) and keep fractional mass for `kg`/`lb`/`L`, refusing a
non-positive result.

**Positive regression.** A 0.4 lb harvest mints a positive fractional lot.

**Negative regression.** Flower bunch counts stay whole, and no zero-quantity lot
is minted.

---

## COF-12

**Severity:** Low · **Stage:** 3 · **Evidence class:** source-verified

**Claim.** The early spray max-rate precheck reads only `rateLPerAcre`, while the
published required alternative is `rate_l_ac`/`rateLPerAc`, so an over-rate call
using the documented spelling skips the hard `LABEL_RATE_EXCEEDED` refusal.

**Evidence.** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
line 422 reads `numberArg(input, 'rateLPerAcre', 0)`, while
`src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` for `spray_field` names
`['rate_l_ac', 'rateLPerAc']`. `rate_l_ac` is not an alias of `rateLPerAcre`:
`src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` only carries the
generated pair `rate_l_per_ac` -> `rateLPerAc` (from the `spray_field` fallback
key `rateLPerAc` in `src/farmbench/tools/input-schema-fallbacks.ts` line ~234).
The downstream
`src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` reads all
spellings (lines ~1983-1987), so the precheck is the only divergent reader.

**Fix.** Read `input['rateLPerAcre'] ?? input['rateLPerAc'] ?? input['rate_l_ac']`
in the `spray_field` handler, matching `createSprayWorkOrder`.

**Positive regression.** `spray_field` with `rate_l_ac` above the label max
returns `LABEL_RATE_EXCEEDED`.

**Negative regression.** A legal rate books normally and no alias changes the
persisted `effectData.rateLPerAcre`.
