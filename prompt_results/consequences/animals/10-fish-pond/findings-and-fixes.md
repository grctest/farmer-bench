# Findings and fixes - fish pond

All findings are **source-verified** unless marked; no runtime probe was
authorized or executed. Severity is the audit scale
Critical / High / Medium / Low.

## Severity summary

| Id | Severity | Title |
|---|---|---|
| FB-FISH-01 | Critical | Fish harvest work order cannot be activated, so harvest and sale are unreachable |
| FB-FISH-02 | High | Pond structure is sellable while the pond keeps operating; capital ledger account mismatched |
| FB-FISH-03 | High | Fish refusal codes are unregistered and the dispatcher converts them to HARNESS_ERROR |
| FB-FISH-04 | Medium | Pond water is a private authority, disconnected from the farm water budget, drought event and regime weather |
| FB-FISH-05 | Medium | Stocking stamps survive harvest, admitting out-of-season fresh stock and misleading status |
| FB-FISH-06 | Medium | Structure wear consumes the whole capital basis in one cycle while repair restores 10x its price |
| FB-FISH-07 | Medium | Stocking cost is stranded in the livestock asset account; growing fish carry no NAV |
| FB-FISH-08 | Medium | Harvest clears the pond condition mirror while the structure stays worn |
| FB-FISH-09 | Medium | No pond removal, retirement or rebuild path |
| FB-FISH-10 | Low | Status/observation omit water shortage, delivered litres, worst-night deaths and last care |
| FB-FISH-11 | Low | Mass-mortality marker is unreachable at the clamped rate; worst-night stamps are write-only |
| FB-FISH-12 | Low | Write-only residue/provenance seams; uncalled fish spill quote; no pond-fire consequence |
| FB-FISH-13 | Low | `advance_aquaculture_night` preview ignores health, ration, mortality, oxygen and disease |
| FB-FISH-14 | Low | `DEAD_FISH_NOT_SALEABLE` is not backed by persisted state; a zero-quantity lot blocks all sales |
| FB-FISH-15 | Low | Late-harvest mortality estimate ignores the survival floor and current stress |
| FB-FISH-16 | Low | Pond care/aeration/treatment require a hired worker and ignore owner labour |

## Resolved since prior audit

The prior report in this folder is **historical**; each prior finding is
re-checked against current source.

- **FP-01 (engine `sellFish` bypasses the lien guard) - RESOLVED.**
  `src/farmbench/engine/animal-enterprises.ts#sellFish` now calls
  `fishLienSaleGuard` at line 1559 before any lot is consumed, returning
  `SALE_REQUIRES_LIEN_RELEASE` with the guard's `enablingTool`
  (1559-1568). The tool wrapper also guards at
  `src/farmbench/tools/registry/crop-animal-expansion.ts:672-682`, and the
  committed test `tests/unit/engine/crop-animal-expansion.test.ts:467-491`
  ("a pledged fish lot is refused by the engine sale itself") asserts the
  engine refusal. Implementing symbol: `fishLienSaleGuard` (`lender.ts:924-934`)
  consumed by `sellFish`.
- **FP-02 (`DEAD_FISH_NOT_SALEABLE` not backed by persisted dead-lot state) -
  STILL OPEN.** Current evidence: the only producer of a `dead` grade would be
  a condemned lot, and mass mortality deliberately persists none
  (`animal-enterprises.ts:1057-1060`); `sellFish` still refuses when any fish
  lot has `quantity <= 0` or grade `dead` (1570-1583); the committed test
  constructs the dead lot by hand
  (`tests/unit/entity-readiness/animals-fish-pond.test.ts:316-332`). Carried
  forward as **FB-FISH-14**.
- **FP-03 (no pond-fire consequence) - STILL OPEN.**
  `src/farmbench/engine/species-husbandry.ts#fishSpillContainmentQuote`
  (1451-1469) still has no caller anywhere in `src/farmbench`, and no fire
  handler touches ponds, pond feed or pond workers. Carried forward as part of
  **FB-FISH-12**.

Two prior-audit statements are also superseded by current source: the claim
that the harvest path is reachable (the tests force `status: 'active'`; the
public activation refuses - FB-FISH-01) and the "mass mortality" chain row
(the single-night death share cannot reach 50% - FB-FISH-11).

---

## FB-FISH-01 (Critical) - Fish harvest work order cannot be activated

**Where.**
`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`,
harvest block lines 830-993 and refusal 974-992;
`src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`,
verdict call 921-939; `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`,
active-order gate 1317-1327; `#createFishHarvestWorkOrder` 767-808.

**Caller chain.**
`harvest_fish_pond` (`crop-animal-expansion.ts:581-656`) with no
`workOrderId` -> `createFishHarvestWorkOrder` (status `proposed`) ->
`activate_work_order` (`registry/scheduler.ts:388-451`) ->
`activateOperationWorkOrder` -> `machineCapabilityVerdict`. The verdict's
harvest block requires a bound/owned implement whose `crop_scope` covers the
crop (`harvestImplementCoversCrop`, 90-102; `headerCoversCrop` is
`cropScope.includes(cropId)`, `machinery.ts:984-989`). `cropId` is `fish` and
no machine in `catalog/data/equipment.json` has `fish` in its crop scope
(grep count 0), so line 974-992 returns `IMPLEMENT_INCOMPATIBLE`
(`no capable harvest implement for this crop`). Without an active order,
`harvestFishPond` returns `WORK_ORDER_NOT_ACTIVE`.

**Persisted before/after.** Refusal mutates nothing: the work order stays
`proposed`, the pond stays stocked, and no lot exists. There is no alternate
public path to `active`: `start_work_order` cannot create the order
(`registry-work-orders.ts:1117-1126`), `delegate_work_order` only moves
`proposed` to `queued` (`delegation.ts:842-880`), and scheduler dispatch
re-checks the same verdict (`scheduler/index.ts:1044, 1221, 1749`).

**Ledger/NAV effect.** None directly on refusal, but the pond capital (400,000c/ac)
and stocking (300c/fingerling) are sunk with no reachable revenue, and the
structure continues to wear.

**Evidence class.** source-verified; committed-artifact corroboration: the
dispatcher test forces `status: 'active'` with the `activeOrder` helper
(`tests/unit/engine/crop-animal-expansion.test.ts:100-109, 713-724`) and FP-06
does the same (`tests/unit/entity-readiness/animals-fish-pond.test.ts:401, 417`).

**Fix.** In `machineCapabilityVerdict`, treat
`order.effectData.kind === 'harvest_crop' && order.effectData.cropId === 'fish'`
as an aquaculture harvest: skip the crop-header/crop-scope requirements and
accept a harvest-capable machine (or add a dedicated seine/aquaculture
implement with `fish` in `crop_scope` and a catalog row). In the scheduler
completion branch (`scheduler/index.ts:2671-2706`), route a completed fish
harvest order to `harvestFishPond` or pause it with an actionable reason
instead of silently completing it.

**Positive regression.** Build and stock a mature pond, call
`create_fish_harvest_work_order`, `activate_work_order` with an available
machine/operator, then `harvest_fish_pond` with the id: exactly one `fish` lb
lot is appended, the order is `complete`, the pond is cleared.

**Negative regression.** A harvest order bound to a different field/pond is
still refused `WORK_ORDER_NOT_ACTIVE` and mints no lot; harvesting with no
order still returns `WORK_ORDER_REQUIRED`.

---

## FB-FISH-02 (High) - Pond structure is sellable while the pond keeps operating

**Where.**
`src/farmbench/tools/registry/structures.ts#structureInUse` (51-173) has no
aquaculture check; `sell_structure` handler 197-354.
`src/farmbench/engine/animal-enterprises.ts#buildFishPond` appends the
structure at 1182-1192 but debits `equipment` at 1166-1169.
`#repairFishPond` 693-696 returns `UNKNOWN_STRUCTURE` once the structure is
gone.

**Caller chain.**
`sell_structure` -> `structureInUse` (checks perennial block, processing line,
post-harvest line, inventory occupancy, diesel delivery, herd housing, laid-up
machine, energy site, digester, bound work order - but not ponds) ->
`lienSaleGuard` -> `auctionSettlement` -> `postLedgerEntry` -> structure
removed.

**Persisted before/after.** Before: `structures[]` has the `POND-...` row and
`extendedSystems.aquaculture.ponds[]` has the matching pond. After: the
structure row is removed and cash rises by `gross - 3% commission - 15,000c`
transport; the pond record, fingerlings, stocking stamps and season state are
untouched. `repair` can no longer find the structure, and Night wear stops.

**Ledger/NAV effect.** `sell_structure` debits cash and credits `structures`
(plus gain/loss), while the build debited `equipment`: the equipment asset is
stranded and `structures` goes negative. NAV loses the structure bucket but
the pond still grows and can be harvested in the engine, so the sale realizes
capital while retaining the productive asset. On a 1-acre, condition-100 pond
the net is about 373,000c.

**Evidence class.** source-verified.

**Fix.** Add to `structureInUse`: if
`state.extendedSystems?.aquaculture?.ponds.some((pond) => pond.id === structureId)`,
return `{ inUse: true, reason: 'structure belongs to a fish pond',
enablingTool: 'get_fish_pond_status' }`. Add a lawful `remove_fish_pond`
that retires pond and structure together (FB-FISH-09). Change
`buildFishPond` to debit `structures` with a `Structure purchase ` memo so the
build and sale share one account and the Night depreciation pass recognizes it.

**Positive regression.** `sell_structure` on a live `POND-...` id returns
`PRECONDITION_FAILED`, cash and structures are unchanged, and the pond still
reports. After `remove_fish_pond`, the structure is retired and the field is
free.

**Negative regression.** Selling an unrelated barn still settles exactly as
before.

---

## FB-FISH-03 (High) - Fish refusal codes are unregistered

**Where.**
`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS` /
`#DOMAIN_REJECTION_CODES` omit the codes emitted by
`src/farmbench/engine/animal-enterprises.ts` and the fish handlers:
`POND_LIMIT_REACHED` (1109), `FIELD_NOT_OWNED` (1119),
`FIELD_ALREADY_PONDED` (1132), `FINGERLING_CAP_EXCEEDED` (1229),
`WORK_ORDER_REQUIRED` (1313), `WORK_ORDER_NOT_ACTIVE` (1324),
`NO_SURVIVORS` (1338), `ALREADY_CARED` (1470), `ALREADY_AERATED` (569),
`ALREADY_TREATED` (631), `NOTHING_TO_REPAIR` (704),
`DEAD_FISH_NOT_SALEABLE` (1580), plus the shared
`UNSOUND_LOT`/`RESIDUE_HOLD_ACTIVE` from `food-safety.ts` (597, 601, 606).

**Caller chain.**
Tool handler returns `{ code }` -> `invokeToolCore` ->
`runner/dispatcher.ts:1575-1587`: `isKnownToolCode(result.code)` is false, so
the call is recorded as a harness error and the agent sees `HARNESS_ERROR`
with `tool <name> returned unregistered result code <code>` instead of the
domain refusal.

**Persisted before/after.** Farm state is unchanged either way, but
`session.harnessErrors` gains a record and the result is classified as an
error, not a retryable rejection.

**Ledger/NAV effect.** None directly; attempt-level scoring/rankability is
polluted by what are ordinary refusals (`lat.md/error-model.md#Tool result codes`:
engine refusals must be registered so they do not degrade into
`HARNESS_ERROR`).

**Evidence class.** source-verified.

**Fix.** Add every emitted fish code to
`TOOL_RESULT_CODE_LITERALS` and the refusal subset to
`DOMAIN_REJECTION_CODES`; add `UNSOUND_LOT`/`RESIDUE_HOLD_ACTIVE` (or export a
shared lot-refusal code tuple from `food-safety.ts` consumed by `tool-codes.ts`).
Add a boundary test that invokes each fish refusal path and asserts
`isKnownToolCode` and `status === 'rejected'`.

**Positive regression.** `stock_fish_pond` beyond the cap returns
`FINGERLING_CAP_EXCEEDED` with `status: rejected` and leaves
`session.harnessErrors` empty.

**Negative regression.** A genuinely unknown code still produces
`HARNESS_ERROR`.

---

## FB-FISH-04 (Medium) - Pond water is a private authority

**Where.**
`src/farmbench/engine/animal-enterprises.ts#pondDroughtSeverity` (444-450)
and `#pondWaterSupplyL` (458-497) versus the farm's single water authority
`src/farmbench/engine/water-rights.ts#droughtSeverityForState` (393-402) and
`#wellCapacityMm` (359-384); weather authority
`src/farmbench/engine/weather.ts#weatherForStateRead` (2125).

**Caller chain.**
Night `advanceAquacultureNight` -> `pondDroughtSeverity(seed, day)` from raw
`dailyWeather` -> `pondWaterSupplyL(state, drought, totalDemand)`. Nothing
writes `rights[].usedMl` or consumes well allocation, and the irrigation
budget never sees pond demand.

**Persisted before/after.** Only the pond's own water stamps change
(`waterDeliveredLToday`, `waterShortagePct`); water rights/wells and the field
water budget are byte-identical before and after a pond Night.

**Ledger/NAV effect.** None from water itself; a shortage raises mortality
and disposal charges. Irrigation can keep using the same water the pond was
"delivered", so the same source is counted twice.

**Evidence class.** source-verified.

**Fix.** Use `droughtSeverityForState` (event-backed) and
`weatherForStateRead` in the pond Night, and allocate pond demand through the
same daily water budget/`usedMl` accounting the irrigation path uses (or
persist an explicit pond allocation). Do not branch wells/rights exclusively.

**Positive regression.** With one shared right, a full-demand pond Night
reduces the irrigation remaining megalitres, and an active drought event
lowers pond delivery.

**Negative regression.** A farm with no ponds keeps an identical water budget
and identical pond-free state hash.

---

## FB-FISH-05 (Medium) - Stocking stamps survive harvest

**Where.**
`src/farmbench/engine/animal-enterprises.ts#harvestFishPond` destructuring
(1386-1446): `stockedYearIndex`/`stockedDay` are not removed and survive in
`...rest` (1412). `#pondActionInSeason` (431-441) treats
`stockedYearIndex < clock.yearIndex` as a carry-over exception.
`#stockFishPond` checks it at 1215. `#fishPondStatus` daysGrowing 377-381.

**Caller chain.**
Engine harvest (or a dispatcher harvest once FB-FISH-01 is fixed) leaves the
old stocking stamps -> `stock_fish_pond` on day 1-59 of the next year passes
the carry-over branch and starts a fresh cycle outside the published window.

**Persisted before/after.** Before: pond stocked year Y. After harvest: pond
unstocked but still stamped year Y. After restock on day 10 of Y+1:
`stockedYearIndex = Y+1`, new fingerlings and full cost, although day 10 is
outside 60-330.

**Ledger/NAV effect.** Fingerling/feed cost (300c/fingerling) is charged out of
season.

**Evidence class.** source-verified.

**Fix.** Remove `stockedYearIndex`/`stockedDay` in the harvest destructuring
(or overwrite them with the harvest stamp). Restrict the carry-over branch of
`pondActionInSeason` to harvest of a currently stocked pond, not to stocking.
Return `daysGrowing: 0` when `fingerlings` is undefined.

**Positive regression.** Harvest a carry-over pond on day 10, then
`stock_fish_pond` -> `OUT_OF_SEASON` until day 60.

**Negative regression.** Harvesting the stocked carry-over pond on day 10
stays allowed, and the status reports `daysGrowing: 0` after harvest.

---

## FB-FISH-06 (Medium) - Structure wear consumes the whole capital basis in one cycle

**Where.**
`src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`
(991-1009), `POND_CAPITAL_CENTS_PER_ACRE` (52),
`POND_REPAIR_CENTS_PER_POINT` (126), `#repairFishPond` (685-764);
`src/farmbench/engine/scoring.ts#pondStructureConditionCents` (470-478).

**Caller chain.**
Night wear -> `applyStructureConditionWrite` (`machinery.ts:540-552`) ->
structure `condition`/`resaleValueCents` -> NAV via the full basis plus
condition write-down.

**Persisted before/after.** A stocked 1-acre pond at health 100 loses at
least 2 condition points per Night: condition reaches 0 after 50 nights of a
120-night grow-out. `resaleValueCents` 400,000 -> 0; `fullResaleValueCents`
stays 400,000.

**Ledger/NAV effect.** Holding NAV contribution falls 400,000c; a full repair
costs 100 x 400 = 40,000c and restores 400,000c. The repair is a 10x NAV
restore per cent, and the same wear repeats every cycle. Forced liquidation
halves the structure (`structures: 0.5`, `scoring.ts:1054-1080`).

**Evidence class.** source-verified; committed test FP-14 checks only one worn
Night and one repair, not the full-cycle depletion
(`tests/unit/entity-readiness/animals-fish-pond.test.ts:530-584`).

**Fix.** Calibrate base wear to the intended pond life (for example <= 0.5
points/night so a cared cycle keeps >= 50 condition) or price repair in line
with the basis it restores; surface condition in `POND_CARE_DUE` and the grade
alert. Do not let one grow-out silently consume the whole capital basis.

**Positive regression.** After a 120-night cared cycle the structure is above
a published floor, and one repair costs no more than the NAV it restores
(cents per point consistent with capital/100).

**Negative regression.** A neglected/oxygen-crashed pond still wears faster
than a cared one, and repair still cannot exceed condition 100.

---

## FB-FISH-07 (Medium) - Stocking cost stranded; growing fish carry no NAV

**Where.**
`src/farmbench/engine/animal-enterprises.ts#stockFishPond` (1242-1245 debits
`livestock`), `#harvestFishPond` (no ledger entry), `#sellFish` (1633-1640
credits only `livestock_sales`);
`src/farmbench/engine/scoring.ts#collectRawSums` (771-800 sums `inventory`
and `state.livestock`, with no pond-fish bucket).

**Caller chain.**
Stock -> livestock debit/cash credit -> pond fish are neither `inventory` nor
`livestock` -> harvest appends an inventory lot with no ledger transfer ->
sale credits income.

**Persisted before/after.** `livestock` account balance rises by
300c/fingerling at stock and never falls for fish; the pond holds fingerlings
with no NAV entry.

**Ledger/NAV effect.** Stocking is an immediate NAV loss of the full cost;
a harvest (engine-only) is a NAV jump from zero to the lot value; the balance
sheet keeps a livestock asset that no longer exists.

**Evidence class.** source-verified.

**Fix.** At stock, either expense the cost or carry a pond biological asset;
at harvest, transfer that asset into the inventory lot (or write off a failed
pond) so the `livestock` account returns to its opening balance. If the
conservative treatment is intended, document it and add a test that NAV
change over a full cycle equals revenue minus costs.

**Positive regression.** After a full cycle, `livestock` returns to its
opening balance and NAV delta equals sale revenue minus stock/care/repair/
disposal.

**Negative regression.** A total-loss pond writes the stocked cost off exactly
once.

---

## FB-FISH-08 (Medium) - Harvest clears the pond condition mirror

**Where.**
`src/farmbench/engine/animal-enterprises.ts#harvestFishPond` line 1402
(`conditionPct: _condition`); `#fishPondStatus` line 409 defaults to 100.

**Caller chain.**
Harvest -> pond `conditionPct` removed -> `get_fish_pond_status`/
`PondObservation` show 100 even though `structures[]` may be at 0.

**Persisted before/after.** Structure condition unchanged (for example 20),
pond `conditionPct` undefined; status reports 100.

**Ledger/NAV effect.** The readout disagrees with NAV, which prices the real
structure. `repair` still works on the structure but the agent sees no need.

**Evidence class.** source-verified.

**Fix.** Derive `conditionPct` in `fishPondStatus` from the matching
`structures[]` row (or stop clearing it at harvest), and include it in
`PondObservation`.

**Positive regression.** Harvest at structure condition 20 -> status
`conditionPct: 20`; repair restores and status follows.

**Negative regression.** A pond with no structure row reports an explicit
absent/0 value rather than a false 100.

---

## FB-FISH-09 (Medium) - No pond removal, retirement or rebuild path

**Where.**
`src/farmbench/engine/animal-enterprises.ts#buildFishPond` (1131-1133
`FIELD_ALREADY_PONDED`); no other tool or engine function writes
`extendedSystems.aquaculture.ponds` (grep: only `buildFishPond`,
`stockFishPond` and `harvestFishPond` update it). `MAX_FISH_PONDS` (135).

**Caller chain.**
Agent -> `build_fish_pond` on an existing pond field -> `FIELD_ALREADY_PONDED`;
no `remove_fish_pond`/`retire_fish_pond` exists in `TOOL_REGISTRY`.

**Persisted before/after.** The pond and its field reservation are permanent
for the run; the pond cap can be exhausted with no exit.

**Ledger/NAV effect.** Capital cannot be realized except through the
structure-sale bug (FB-FISH-02), and the field cannot return to crop
development.

**Evidence class.** source-verified.

**Fix.** Add a `remove_fish_pond` (or `manage_fish_pond action=retire`) that
requires an unstocked pond, removes the pond record, retires the structure
through the normal sale/disposal path, releases the field, and posts the
settlement once.

**Positive regression.** After retirement, `build_fish_pond` succeeds on the
same field and `MAX_FISH_PONDS` count drops.

**Negative regression.** Retiring a stocked pond is refused with an enabling
tool until it is harvested.

---

## FB-FISH-10 (Low) - Status/observation omit actionable pond state

**Where.**
`src/farmbench/engine/animal-enterprises.ts#fishPondStatus` (393-423);
`src/farmbench/engine/observe.ts#PondObservation` (1730-1764);
`observe-views.ts` pond projection (5380-5410);
`advanceAquacultureNight` notices (1035-1078).

**Caller chain.**
`get_fish_pond_status` and the observation both project `fishPondStatus`,
which omits `waterShortagePct`, `waterDeliveredLToday`, `worstNightDeaths`,
last care and residue. `POND_MORTALITY` publishes no death count. `inSeason`
uses the calendar window only, not `pondActionInSeason`, so a legal
carry-over harvest reads as out of season.

**Persisted before/after.** The persisted pond has these fields; the readout
drops them.

**Ledger/NAV effect.** None.

**Evidence class.** source-verified.

**Fix.** Publish the persisted fields in `fishPondStatus`/`PondObservation`,
include the death count in `POND_MORTALITY`, and compute `inSeason` with
`pondActionInSeason`.

**Positive regression.** A drought Night shows `waterShortagePct` and
delivered litres in the status.

**Negative regression.** A full-supply Night shows zero shortage and full
delivery.

---

## FB-FISH-11 (Low) - Mass-mortality marker unreachable; worst-night stamps write-only

**Where.**
`src/farmbench/engine/animal-enterprises.ts` `POND_MASS_MORTALITY_SHARE`
(132), branch (1061-1067), `worstNightDeaths*` writes (973-983) and harvest
clear (1407-1409).

**Caller chain.**
Night mortality is at most `0.005 x (1 + 2.7) = 1.85%` per Night (see gate
3), so `deaths/openedWith >= 0.5` can never hold. No readout reads
`worstNightDeaths` (the comment claims a sale guard, but `sellFish` never
reads it).

**Persisted before/after.** The worst-night fields are never written, and are
cleared at harvest.

**Ledger/NAV effect.** None.

**Evidence class.** source-verified.

**Fix.** Either set the mass threshold to a reachable band (for example 5-10%)
and consume the marker in the sale/observation path, or remove the constant,
branch and fields.

**Positive regression.** A high-loss Night sets the mass notice with counts and
the sale guard reads the marker.

**Negative regression.** An ordinary Night leaves it unset.

---

## FB-FISH-12 (Low) - Write-only seams, uncalled spill quote, no pond fire

**Where.**
`residueLb` (`animal-enterprises.ts:218`, written 1441, only the invariant
reads it at `invariants-extra.ts:251-252`); `sourcePondId`
(1380; declared `storage-state.ts:132`; no reader);
`fishSpillContainmentQuote` (`species-husbandry.ts:1451-1469`, no caller);
no pond-fire handler in `animal-enterprises.ts` or `species-husbandry.ts`.

**Caller chain.**
Harvest writes residue/provenance; nothing consumes them. A pond fire event
has no path to pond structure, feed or worker state.

**Persisted before/after.** Residue and `sourcePondId` persist until the lot
is sold/removed; fire leaves the pond unchanged.

**Ledger/NAV effect.** Residue is not priced; no fire loss exists.

**Evidence class.** source-verified (grep: the only occurrences are the
definition, the writer and the invariant).

**Fix.** Wire residue into a nutrient/disposal consequence and `sourcePondId`
into lot provenance readouts; call `fishSpillContainmentQuote` from a real
pond spill incident (with a paid containment posting) or delete it; add pond
fire damage to structure condition and fish state, or record the gap as
accepted in the design docs.

**Positive regression.** A spill incident quotes and posts containment once; a
fire lowers pond structure condition and requires paid repair.

**Negative regression.** No incident leaves the pond unchanged.

---

## FB-FISH-13 (Low) - Growth preview ignores the real Night rules

**Where.**
`src/farmbench/tools/registry/crop-animal-expansion.ts:809-842`
(`advance_aquaculture_night`, `readOnly: true`): `projectedGrowthDays` is
`min(120, growthDays + 1)` for every pond.

**Caller chain.**
Agent -> `advance_aquaculture_night` -> `fishPondStatus` + unconditional +1.

**Persisted before/after.** No mutation (read-only).

**Ledger/NAV effect.** None; it is advisory but can mislead planning.

**Evidence class.** source-verified.

**Fix.** Reuse the Night rules (growth 0 when health < 50, 0.5 under ration
`under`, 1 otherwise), and include projected mortality/oxygen/disease, or
rename it to a clearly labelled growth preview.

**Positive regression.** A health-40 pond previews 0 growth; an `under`
ration pond previews 0.5.

**Negative regression.** A healthy `plan` pond previews 1 and the tool never
mutates state.

---

## FB-FISH-14 (Low) - Dead-stock refusal not state-backed

**Where.**
`src/farmbench/engine/animal-enterprises.ts#sellFish` (1570-1583); mass
mortality persists no lot (1057-1060); the test constructs a dead lot by hand
(`tests/unit/entity-readiness/animals-fish-pond.test.ts:316-332`);
`fishOutletRefusalAlerts` (`observe-alerts.ts:2598-2620`) does not alert for a
`dead` grade because `fishLotConsumptionBlock` does not treat `dead` as
unsound.

**Caller chain.**
`sell_fish` -> `sellFish` -> dead/zero-quantity check -> refusal. No engine
path stamps such a lot.

**Persisted before/after.** A manually injected dead or zero-quantity lot
persists and blocks every fish sale; no lawful removal tool exists.

**Ledger/NAV effect.** No cash can move while it exists.

**Evidence class.** source-verified; committed-artifact for the hand-built
test fixture.

**Fix.** Ignore or remove zero-quantity lots at settlement; either persist a
condemned lot on mass mortality (with a paid disposal path) or drop the
unreachable grade check; add the dead guard to the outlet alert.

**Positive regression.** A zero-quantity fish lot does not block a valid sale;
a persisted condemned lot is refused with `DEAD_FISH_NOT_SALEABLE` and is
visible in the alert.

**Negative regression.** A sound grade-C lot still sells at 0.85x.

---

## FB-FISH-15 (Low) - Late-harvest estimate ignores the survival floor

**Where.**
`src/farmbench/engine/animal-enterprises.ts#fishPondStatus` (417-422);
survival floor in `advanceAquacultureNight` (909-912).

**Caller chain.**
Status -> `lateHarvestMortalityEstimatePct = 100*(1-(1-0.005)^daysPastMaturity)`.

**Persisted before/after.** Pure readout; the actual pond at the 40% floor can
lose no more fish, while the estimate keeps rising toward 100%.

**Ledger/NAV effect.** None; it can drive a premature harvest decision.

**Evidence class.** source-verified.

**Fix.** Compute the estimate from the bounded remaining loss under current
stress and the survival floor, or label it explicitly as a base-rate
projection.

**Positive regression.** At `survivalPct: 40` the estimate is 0.

**Negative regression.** At `survivalPct: 100` it remains positive and grows with days.

---

## FB-FISH-16 (Low) - Pond care requires a hired worker

**Where.**
`src/farmbench/engine/animal-enterprises.ts` `careForFishPond` (1472-1481),
`aerateFishPond` (571-580), `treatFishPond` (633-642); `workerAvailable`
(`labor.ts:499-510`); the opening state has no `labour` seam.

**Caller chain.**
`manage_fish_pond` -> care/aerate/treat -> `state.labour?.workers.find(...)`
-> `WORKER_UNAVAILABLE` with `hire_worker` when no hand is employed.

**Persisted before/after.** No mutation on refusal; the pond keeps degrading.
With a hired hand, the worker's availability is checked but no hours are
consumed.

**Ledger/NAV effect.** Care costs are blocked, so mortality accrues without the
paid recovery.

**Evidence class.** source-verified.

**Fix.** Decide and document the labour rule: either accept owner availability
(consistent with owner-operated field work) or keep the hired-hand requirement
and add an explicit pond-labour test/notice. If a hand is required, consume
the hours rather than only checking availability.

**Positive regression.** A farm with no hired hands can care for a pond
through owner hours (if that is the intended rule), or receives a documented,
tested refusal if not.

**Negative regression.** An injured/absent owner or hand is still refused.
