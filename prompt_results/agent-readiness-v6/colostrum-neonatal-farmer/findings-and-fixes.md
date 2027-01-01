# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/scenario-prompts/67-colostrum-neonatal-farmer.md`. All evidence below is
**source-verified** unless marked otherwise. No public-dispatcher probe was run.

Severity: **Critical** core-loop blocker / corruption / crash / money-mint;
**High** advertised capability dead, misleading, exploitable, major compliance;
**Medium** partial mechanic / hidden state / material friction;
**Low** localized schema/doc/helper drift.

## Ranked summary

| ID | Severity | Status | One-line |
|---|---|---|---|
| CN-G | High | new | Individual-detail copper withdrawal is invisible to product/lot gates and the status readout |
| CN-Q | High | new | `lambing_prep` charges 6,000 ¢ for a persisted flag no engine code reads |
| CN-D | Medium | **open (carried)** | `give_colostrum` has no ledger entry and consumes no replacer lot |
| CN-H | Medium | new | `assist_birth` ignores dam-side dystocia risk (and ewe litter) |
| CN-I | Medium | new | Colostrum window is 3 calendar days (inclusive age 2) while `COLOSTRUM_WINDOW_DAYS=2` and `windowHoursLeft=0` |
| CN-L | Medium | new | `livestock-nutrition.ts` import-order TDZ crash (`MID_WINTER_CROP_DAY`) |
| CN-J | Low | new | `get_observation` `colostrum`/`dystociaRisk` detail is cattle-only |
| CN-K | Low | new | `give_colostrum` has no required `herd_id`; several real actions are undiscoverable |
| CN-M | Low | new | `newborns` unvalidated; `herd.treatments` unbounded and can duplicate ids |
| CN-N | Low | new | `calvesMissed` never accrues for a window that simply lapses |
| CN-O | Low | new | `applyNightlyCopperDose` re-assesses the whole `minerals.inventoryKg` without consuming it |
| CN-P | Low | new | Non-`minerals low` deficiency flags only refresh on an explicit assess call |
| CN-R | Low | new | `assist_birth` `section` ladder is dominated by `vet` (35,000 ¢ + dam −5 vs 12,000 ¢ + 0) |

---

## CN-G — High — individual-detail copper withdrawal is invisible to product gates

**Where:** `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning`
(individual branch, ~`:830–900`); `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`
(`:59`) and `#matchingWithdrawalActive` (`:97`); `src/farmbench/engine/food-safety.ts#lotWithdrawalProbe`
(`:188`); `src/farmbench/engine/value-added-processing.ts` (`:507`, `:700`, `:1028`);
`src/farmbench/tools/registry/foundation.ts#herdStatus` (`:451`, readout uses
`checkLivestockSaleAllowed(herd.id, herd.treatments, …)`).

**Defect:** when `herd.individuals` is non-empty (the default
`resolveLivestockDetail` = `individual`), `applyCopperPoisoning` stamps each
individual's `diseaseId`/`withdrawalUntilYearIndex/Day` but never appends a
herd-level `TreatmentRecord`. Every herd-level withdrawal authority
(`herdWithdrawalActive`, `matchingWithdrawalActive`, `lotWithdrawalProbe`, the
value-added processing gates) reads only `herd.treatments`, so a copper-dosed
flock's lamb/milk/processed lots are treated as withdrawal-free and
`get_herd_status.withdrawal` reports inactive. The live-animal sale gate does
block because `saleGateForHerd` also scans per-head rows. Direct helper check:
5 sheep dosed → individuals stamped, `herd.treatments` still `undefined`.

**Fix:** in `applyCopperPoisoning`'s individual branch, append one herd-level
`TreatmentRecord` via `recordTreatment(herd.id, copperProduct, currentTick,
assessment.withdrawalTicks, deadAndAliveIds, `copper-${quantityKg}kg`)` (or teach
`herdWithdrawalActive`/`matchingWithdrawalActive` to union per-head
`withdrawalUntil*`). Prefer the former so the single `withdrawalTicksRemaining`
authority stays intact and one report covers the flock.

**Positive regression:** sheep at `individual` detail; dose `mineral-mix`; then
`manage_livestock action=sell` (`lamb`) inside 28 days → `WITHDRAWAL_ACTIVE`;
`get_herd_status.withdrawal.active === true`.
**Negative regression:** after 28 days → sale gate returns `OK` and
`withdrawal.active === false`; a copper-free `sheep-mineral` dose leaves both
false.

## CN-Q — High — `lambing_prep` charges 6,000 ¢ for a flag nothing reads

**Where:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#lambingPrepFollowup`
(~`:1075–1130`); `src/farmbench/engine/state/herd-state.ts#lambingKitReady`
(`:346`); `src/farmbench/engine/state/invariants-livestock.ts:332`.
`lambingComplicationRate` (`livestock-ration.ts:1357`) is called only in this
handler for its echoed number.

**Defect:** `lambing_prep` posts a 6,000 ¢ `veterinary`/`cash` ledger entry and
writes `herd.lambingKitReady`, but no tick, dystocia roll, or mortality path reads
`lambingKitReady`. The "move the odds" claim is dead; an agent pays for nothing.
(Also advertised with `complicationRate` that has no consumer.)

**Fix:** consume `herd.lambingKitReady` in the calving/dystocia path — e.g. scale
`dystociaAtCalving`'s loss draw by `lambingComplicationRate({kitReady, litterSize})`
and halve the residual when the herd is in a watched window; or stop charging and
remove the paid path until wired.

**Positive regression:** sheep `lambing_prep` with `pensReady/iodineStocked` true
→ persisted flag true and the next dystocia loss probability is measurably lower
than the identical herd without the kit.
**Negative regression:** an unready kit pays 0 and does not change the odds; the
6,000 ¢ fee is booked exactly once.

## CN-D — Medium — colostrum feeding has no cash or inventory trace (carried open)

**Where:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup`
(`:943`); `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` (`:465`)
and `#recordHerdBirth` (`:441`). No `colostrum` catalog product exists under
`src/farmbench/catalog/data/`.

**Defect:** `giveColostrum` only moves `herd.colostrum.reserveL`/`calvesFed`/
`calvesMissed`; `recordHerdBirth` mints the reserve (`litter × 2 L`) for free.
There is no ledger entry and no replacer-lot consumption, so the survival
intervention cannot affect cash or NAV and cannot be priced against the missed
alternative.

**Fix:** in `giveColostrum` (or `colostrumFollowup`) resolve a replacer lot (new
`colostrum-replacer` feed product) or post a `veterinary`/`feed` expense for
`litresUsed`; reject with `INSUFFICIENT_INVENTORY` when the reserve of replacer
cannot cover the requested litres; keep the existing reserve as a free on-farm
allowance if desired.

**Positive regression:** feeding N litres with a stocked replacer posts a
balanced `feed` debit / `cash` credit and reduces the lot quantity; journal stays
balanced.
**Negative regression:** feeding with no replacer and no on-farm reserve returns
`INSUFFICIENT_INVENTORY` (or `fed:0`) with no ledger change.

## CN-H — Medium — assisted birth ignores dam-side dystocia risk

**Where:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock`
(~`:785–930`). Compare the automatic path at `src/farmbench/engine/livestock-tick.ts:1012`
(`damSideDystociaRisk` at `:1009` and `herdWithDamSideWeight` at `:709`).

**Defect:** the tick uses `damSideDystociaRisk(herd)` + `herdWithDamSideWeight`
to synthesise a sire weight when the herd has no `sireBirthWeightKg`, so a
`watch`/`severe` dam-side risk genuinely rolls in the automatic path. The
`assist_birth` handler builds `dystociaRisk` from the raw
`herd.breedingInputs.sireBirthWeightKg ?? undefined` only → `severity:'routine'`
when the sire weight is absent → the `method:'jack'` branch is skipped entirely
(no loss roll, no health penalty) while the fee is charged and a calf is still
recorded. The assisted path also always adds 1 head (ignores the ewe litter
accumulator from `advanceHerdGestation`).

**Fix:** in `assistBirthLivestock`, compute `damSideDystociaRisk(herd)` and apply
the same `herdWithDamSideWeight` synthesis before `dystociaRisk`; reuse the
litter accumulator helper for the head gain and colostrum reserve.

**Positive regression:** `watch`/`severe` dam-side risk, `method:'jack'`, skill 0
→ loss probability > 0 and a lost calf books a death movement exactly once.
**Negative regression:** `method:'section'` or `'vet'` → no calf loss; assisted
birth on a routine dam → no new deaths.

## CN-I — Medium — colostrum window boundary is 3 days, and hours-left disagrees

**Where:** `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus` (`:395`,
`ageDays <= COLOSTRUM_WINDOW_DAYS`); `src/farmbench/engine/observe-views.ts:6515`
(`windowHoursLeft = (COLOSTRUM_WINDOW_DAYS − ageDays) × 24`).

**Defect:** with `COLOSTRUM_WINDOW_DAYS = 2`, `ageDays <= 2` accepts feeds on
birth day, day+1 and day+2 (helper-confirmed). At `ageDays === 2` `windowOpen` is
`true` while `windowHoursLeft === 0`, and the doc (`COLOSTRUM_WINDOW_DAYS`) reads
as a two-day window.

**Fix:** change the predicate to `ageDays < COLOSTRUM_WINDOW_DAYS`, or make the
published window explicit as 72 h and compute hours with
`(COLOSTRUM_WINDOW_DAYS + 1 − ageDays) × 24`.

**Positive regression:** birth day 0; calls at age 2 are refused
(`VALIDATION_ERROR`) and `windowHoursLeft` is never 0 while open.
**Negative regression:** age 0 and age 1 still feed; window still closes after a
year rollover.

## CN-L — Medium — import-order TDZ crash on `livestock-nutrition.ts`

**Where:** `src/farmbench/engine/livestock-nutrition.ts:38/46/67` (`MID_WINTER_CROP_DAY`
and `dailyForageAllowanceKgPerHead`) ↔ `src/farmbench/engine/grazing.ts`
(`PASTURE_GROWTH_START_DAY`) ↔ `src/farmbench/engine/forage.ts:59` (top-level
`SPECIES_FORAGE.map(dailyForageAllowanceKgPerHead)`).

**Defect:** importing `livestock-nutrition.ts` as the first module of a process
throws `ReferenceError: Cannot access 'MID_WINTER_CROP_DAY' before initialization`;
importing `grazing.ts` first throws the same for `PASTURE_GROWTH_START_DAY`. The
shipped entry points (`index.ts`, `cli.ts`, `public-engine.ts`) import in a safe
order and boot, but any direct probe/test (the pattern in
`tests/unit/engine/chunk-t6-copper.test.ts`) is order-fragile.

**Fix:** move `dailyWinterStoredForageRationKgPerHead` / `dailyForageAllowanceKgPerHead`
into a leaf module (`forage-constants.ts` or a dedicated nutrition leaf) that
imports `grazing` only one-way, breaking the `nutrition → grazing → forage →
nutrition` cycle; or compute the forage allowance lazily inside the `forage.ts`
caller.

**Positive regression:** `bun -e "import './src/farmbench/engine/livestock-nutrition.ts'"`
succeeds, and `bun run cycles` reports the cycle removed.
**Negative regression:** the three shipped entry points still boot and the
nutrition constants are unchanged.

## CN-J — Low — `get_observation` neonatal detail is cattle-only

**Where:** `src/farmbench/engine/observe-views.ts` ~`:6500` —
`/beef|dairy|cow|cattle/.test(herd.speciesId)` gates `dystociaRisk` and `colostrum`.

**Defect:** sheep and swine herds are silently omitted from the detailed
`colostrum` (`windowOpen`, `windowHoursLeft`, `reserveL`, reading) and
`dystociaRisk` blocks. `get_herd_status` publishes both for all species and the
global alerts fire, so the agent is not blind, but the two read surfaces disagree
for the lambing half of this persona.

**Fix:** replace the species regex with a breeding-species check
(`herdBreedingSpecies(herd.speciesId) !== null`) so ewe and sow herds carry the
same blocks.

**Positive regression:** a bred sheep herd shows the `colostrum` + `dystociaRisk`
blocks in `get_observation`.
**Negative regression:** layer/broiler/feedlot herds still omit them (no breeding
risk to show).

## CN-K — Low — `give_colostrum` required-arg and alias discoverability

**Where:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (no `give_colostrum`
entry); `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`
(`:3660`); `registry-livestock-followups.ts` action table (`:1612–1626`).

**Defect:** `give_colostrum {}` passes boundary validation and returns
`UNKNOWN_ID { herdId: '' }` instead of a named `VALIDATION_ERROR` on the missing
herd. Also `feed_colostrum`, `assess_copper_risk`, `copper_risk`,
`set_mineral_deficiencies`, `set_deficiencies`, `record_deficiencies`,
`assess_mineral_status` are live alias actions that are absent from
`MANAGE_LIVESTOCK_ACTIONS` and from the tool description (which advertises only
`minerals`/`colostrum`), making them discoverable only through alerts.

**Fix:** add `give_colostrum: [['herdId','herd_id']]` to `REQUIRED_TOOL_ARGS`, and
list the aliases in `MANAGE_LIVESTOCK_ACTIONS` and the `manage_livestock` description.

**Positive regression:** `give_colostrum` with no herd → `VALIDATION_ERROR` with
path `/herd_id`; the action enum lists `assess_copper_risk`.
**Negative regression:** current valid calls unchanged.

## CN-M — Low — `newborns` unvalidated; treatment ids unbounded / duplicate

**Where:** `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`
(`:291–308`); `src/farmbench/engine/livestock-health.ts#recordTreatment` (`:175`).

**Defect:** the `newborns` extension is not validated by any invariant (a
hand-edited/corrupt value passes, though `colostrumStatus` floors it to ≥0).
`herd.treatments` has no length bound and no id-uniqueness check;
two copper doses at the same tick with the same quantity produce the identical
`TRT-copper_toxicity:<sev>:<kg>:sheep-mismatch-<tick>-copper-<kg>kg` id.

**Fix:** extend the colostrum invariant with `Number.isSafeInteger(newborns) && newborns >= 0`;
add a bounded, unique-id check for `herd.treatments` (or append a monotonic
suffix in `recordTreatment`).

**Positive regression:** a forged `newborns: -1` or duplicate `TRT-…` id throws at
`assertStateInvariants`.
**Negative regression:** `recordTreatment` on the standard path still yields a
stable unique id and existing treatment records validate.

## CN-N — Low — `calvesMissed` never accrues for a lapsed window

**Where:** `src/farmbench/engine/livestock-nutrition.ts` — `calvesMissed` is only
incremented inside `giveColostrum` (`:520`); nothing writes it for a window that
expires unfed.

**Defect:** an agent that never calls `give_colostrum` sees `calvesMissed: 0`
although `calvesFed/newborns` shows a miss. Only the ratio is authoritative
(`colostrumMortalityInputs`), so this is a readout-semantics mismatch.

**Fix:** derive `missed = max(0, newborns − calvesFed)` for readouts (or
finalize it in the Night tick when the window closes).

**Positive regression:** window lapses unfed → readout reports `newborns` missed.
**Negative regression:** a fully fed window still reports 0 missed.

## CN-O — Low — nightly copper re-assessment from accumulated inventory

**Where:** `src/farmbench/engine/livestock-nutrition.ts#applyNightlyCopperDose`
(`:926`, `quantityKg = herd.minerals?.inventoryKg`); called at
`livestock-tick.ts:1969`.

**Defect:** the nightly path treats the whole persisted `minerals.inventoryKg` as
the dose and never consumes it. It is dedupe-bounded per `(lotId, year, day)`, but
a herd whose feed lot is a mineral lot and which also holds mineral inventory
re-triggers the dose each new day until the inventory changes. Narrow trigger
(`herd.feedLot.feedLotId`/`feedQuality.sourceId` must be the mineral lot), so Low.

**Fix:** consume a bounded nightly dose from `minerals.inventoryKg` or only
trigger when a fresh dose is present; guard with a per-year counter.

**Positive regression:** a mineral feed lot does not re-poison on successive days
without a new dose.
**Negative regression:** the original feed-hazard dose path still poisons and
dedupes on repeat calls.

## CN-P — Low — stale non-`minerals low` deficiency flags

**Where:** `src/farmbench/engine/livestock-nutrition.ts#deriveMineralDeficiencies`
(`:288`); `applyMineralTick` (`:163`); called from `livestock-tick.ts:326`.

**Defect:** the Night mineral tick only manages the `minerals low` flag; `low
condition` / `poor health` flags persist and `deficiencySeverity` keeps applying
the Night health penalty until the agent calls `assess_mineral_status` again.

**Fix:** re-derive the condition/health flags inside the Night mineral pass (or
`herdSufficiency`) so cleared conditions also clear their flag.

**Positive regression:** condition recovers above 2.5 → `low condition` clears at
Night without a manual assess.
**Negative regression:** an assessed flag still drives the same health penalty.

## CN-R — Low — `assist_birth` method ladder is mispriced

**Where:** `registry-livestock-husbandry.ts#assistBirthLivestock`; `ASSIST_FEES_CENTS`
(`livestock-ration.ts:1343`) = jack 3,000 / vet 12,000 / section 35,000.

**Defect:** `vet` never loses the calf and applies no dam health penalty (only
`section` sets `damHealthPenalty = 5`), so `section` is strictly dominated —
same live-calf guarantee at 3× the fee and an extra health hit.

**Fix:** give `section` a benefit the vet does not have (e.g. the vet method
retains `assistedProbability` residual risk on severe dystocia) or reduce its
price.

**Positive regression:** at `severe` risk, `vet` has a non-zero residual loss
chance while `section` guarantees the calf.
**Negative regression:** fees and damage remain as published for jack/jack-loss.

---

## Implementation status (2026-12-30)

Implemented and verified in the current tree. Regression suite:
`tests/unit/agent-readiness-v6-colostrum-neonatal.test.ts` (23 tests, 0 fail).

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| CN-G | High | Implemented and verified | `src/farmbench/engine/food-safety.ts` (`herdWithdrawalTicksRemaining`, `herdWithdrawalActive`, per-head `individualWithdrawalUntilTick`); `src/farmbench/tools/registry/foundation.ts` (`herdStatus` withdrawal block + alert) | `CN-G: individual-detail copper withdrawal reaches herd/product gates` (positive/negative); `tests/unit/engine/chunk-t6-copper.test.ts` re-run (9 pass) |
| CN-Q | High | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts` (`dystociaAtCalving` reads `lambingKitReady`, halves assisted odds and loss share); `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`lambingPrepFollowup` fee is idempotent) | `CN-Q: lambing_prep charges once and lowers dystocia losses`; `tests/unit/entity-readiness/animals-beef-cow-calf.test.ts` BC-14 already asserted the kit effect |
| CN-D | Medium | Implemented and verified | `src/farmbench/engine/livestock-nutrition.ts` (`COLOSTRUM_REPLACER_CENTS_PER_LITRE`); `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`colostrumFollowup` posts `feed` debit / `cash` credit for `litresUsed`, echoes `replacerCostCents`) | `CN-D: colostrum feeding settles a replacer cost through the ledger` (positive/negative) |
| CN-H | Medium | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts` (`herdWithDamSideDystociaWeight` shared helper); `src/farmbench/engine/livestock-breeding.ts` (`herdCalvingLitter`); `src/farmbench/engine/livestock-tick.ts` uses the shared synthesis; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`assistBirthLivestock` applies dam-side risk and ewe litter) | `CN-H: assist_birth rolls the dam-side dystocia risk and ewe litter` (positive/negative) |
| CN-I | Medium | Implemented and verified | `src/farmbench/engine/livestock-nutrition.ts` (`colostrumStatus`: `ageDays < COLOSTRUM_WINDOW_DAYS`) | `CN-I: colostrum window is two days and hours-left stays open-positive`; `tests/unit/engine/enh-livestock-closure.test.ts` future-stamp check still passes |
| CN-L | Medium | Implemented and verified | Import cycle already broken in the tree (`livestock-nutrition.ts` → `grazing.ts`, `forage.ts` no longer closes the loop). No further source change needed. | `CN-L: engine modules import cleanly in either order` (`bun -e` spawn for both entry modules, exit 0) |
| CN-J | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` (breeding-species check via `herdBreedingSpecies` replaces the cattle-only regex) | `CN-J: observation colostrum and dystocia blocks cover breeding species` (positive/negative) |
| CN-K | Low | Implemented and verified | `src/farmbench/tools/registry.ts` (`REQUIRED_TOOL_ARGS.give_colostrum`); `src/farmbench/tools/livestock/registry-livestock.ts` (`MANAGE_LIVESTOCK_ACTIONS` aliases); `src/farmbench/tools/livestock/livestock.ts` (description aliases) | `CN-K: give_colostrum requires a herd and aliases are discoverable` |
| CN-M | Low | Implemented and verified | `src/farmbench/engine/state/invariants-livestock.ts` (`newborns` non-negative safe integer, `assertHerdTreatments` 256 cap + unique ids); `src/farmbench/engine/livestock-nutrition.ts` (collision-free copper treatment suffix) | `CN-M: newborns and treatment records are bounded and unique` (positive/negative) |
| CN-N | Low | Implemented and verified | `src/farmbench/engine/livestock-nutrition.ts` (`colostrumStatus`: `calvesMissed = max(calvesMissed, newborns − calvesFed)`) | `CN-N: a lapsed colostrum window reports its missed newborns` |
| CN-O | Low | Implemented and verified | `src/farmbench/engine/livestock-nutrition.ts` (`applyNightlyCopperDose`: keyed on the persisted supplement event, consumes a bounded nightly dose from `minerals.inventoryKg`) | `CN-O: a persisted copper dose settles once, not every night` (positive/negative); `tests/unit/entity-readiness/animals-sheep.test.ts` SH-05 still passes |
| CN-P | Low | Implemented and verified | `src/farmbench/engine/livestock-nutrition.ts` (`conditionHealthDeficiencyFlags`, `applyMineralTick` re-derives condition/health flags); `src/farmbench/engine/livestock-tick.ts` passes condition/health into the Night pass | `CN-P: Night mineral pass clears recovered condition/health flags` (positive/negative) |
| CN-R | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`assistBirthLivestock`: vet retains a residual seeded loss on non-routine dystocia; section remains the guarantee) | `CN-R: vet keeps a residual severe loss so section is not dominated` (positive/negative) |

### Intentional behavior changes

- **CN-D**: feeding colostrum now posts a balanced `feed` debit / `cash` credit
  at `COLOSTRUM_REPLACER_CENTS_PER_LITRE = 500` cents per litre (provisional).
  The existing on-farm reserve remains the supply cap; feeding from it now
  carries the replacer cost so the intervention settles through cash.
- **CN-I**: the colostrum window is now exactly `COLOSTRUM_WINDOW_DAYS` (2)
  calendar days (age 0 and 1); age 2 is refused.
- **CN-O**: `applyNightlyCopperDose` settles once per persisted supplement event
  instead of once per clock day, and consumes a bounded dose from
  `minerals.inventoryKg`.
- **CN-R**: the `vet` method now retains a residual loss chance on
  watch/severe dystocia; `section` remains the guaranteed-calf option.
- **CN-Q**: a second `lambing_prep` call on an already-ready herd is free.

### Verification commands (narrow)

```
bun test tests/unit/agent-readiness-v6-colostrum-neonatal.test.ts          # 23 pass
bun test tests/unit/engine/chunk-t6-copper.test.ts                          # 9 pass
bun test tests/unit/entity-readiness/animals-sheep.test.ts                  # 23 pass
bunx biome check <touched files>                                            # no new errors
```
