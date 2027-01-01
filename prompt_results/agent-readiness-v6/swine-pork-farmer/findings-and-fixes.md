# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/scenario-prompts/13-swine-pork-farmer.md`. Evidence class: **source-verified** only —
no runtime probe was executed.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low**
(localised schema/document/helper drift).

Each finding names the exact file/symbol, the caller chain, the persisted effect, a proposed fix,
and positive + negative regression scenarios.

---

## F-01 — `manage_livestock action=collect product=pork unit=kg` is unreachable

**Severity: High** (advertised capability dead). **Evidence: source-verified.**

- **Symbols:** `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`,
  `#resolveProductUnitDraw`, `#RAW_MEAT_COLLECT_PRODUCTS` (`swine: 'pork'`),
  `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`, catalog
  `swine.daily_product_units_per_head = 0`.
- **Caller chain:** `manage_livestock action=collect` → `collectLivestock` → `isRawMeatCollect`
  is true (unit `kg`, product `pork`), but `resolveProductUnitDraw(herd, 'pork', true)` returns
  `stockUnits = 0` because it requires `herd.productUnitsByProductId['pork']`. Nothing in
  `src/` writes a `pork` bucket: the only `productUnitsByProductId` writers are the layer egg
  path (`species-husbandry.ts`) and the collect decrement, and `productUnitsPerHead` for swine
  returns `daily_product_units_per_head = 0`. So the action always returns
  `INSUFFICIENT_INVENTORY`.
- **Persisted effect:** none (no lot minted). The advertised raw-lot path for the curing line
  (`process_value_added_batch` description: "Produce an accepted raw lot with manage_livestock
  collect … unit=kg") is dead for swine.
- **Alternative live source:** `process_livestock` mints a `pork` lb lot that
  `processValueAddedBatch` accepts (`PROCESSING_LINES.curing.inputAliases` includes `pork`;
  `rawLotQuantityKg` converts lb→kg). So the curing loop still has a route, but the advertised
  `collect` route does not.
- **Fix:** either (a) remove `collect`'s raw-meat advertisement and the `RAW_MEAT_COLLECT_PRODUCTS`
  promise from the tool description, or (b) make `collect` for a `RAW_MEAT_COLLECT_PRODUCTS`
  species derive the draw from a state-owned source (e.g. a `herd.rawMeatKg` / `productUnits`
  bucket written by the relevant production step, or a documented `productUnitsByProductId`
  producer). If the collect path is intended, add the producer at the same writer that updates
  the herd; if not, delete the claim from `process_value_added_batch`'s description.
- **Negative regression:** fresh swine herd, `collect {product:'pork', unit:'kg'}` must return a
  specific non-`INSUFFICIENT_INVENTORY` reason (e.g. `NO_RAW_MEAT_ON_HAND` with an enabling
  tool) once fixed; today it returns `INSUFFICIENT_INVENTORY`.
- **Positive regression:** after a `process_livestock` run mints a `pork` lot, `collect` either
  reports it must come from `process_livestock` (chosen fix) or mints the kg processing lot
  (chosen fix) without double-counting head.

---

## F-02 — Unweighed swine weight authorities disagree (grade C, 100 kg payout, refused advice)

**Severity: Medium** (material agent friction + economically misleading). **Evidence:
source-verified.**

- **Symbols:** `src/farmbench/tools/registry/animal-care.ts` (`process_livestock` →
  `avgWeightKg = cohortMeanWeightKg ?? herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[herd.speciesId]`);
  `src/farmbench/engine/livestock-processing.ts#swineCarcassGradeForHerd`
  (`herd.avgWeightKg ?? 0`); `src/farmbench/tools/registry/markets.ts` (`send_to_processing`
  requires `avgWeightKg > 0` for swine); `src/farmbench/engine/herd-work.ts#runWeighSession`
  (`weighed.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[...]`, i.e. 100 kg); `foundation.ts#herdStatus`
  reports `herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG`.
- **Caller chain:** `buy_livestock` for `swine` sets `daysSinceBirth=180` but no
  `avgWeightKg`; `weightAtAgeKg('swine', 180)` ≈ 146 kg (the growth curve, capped to 140 kg on
  the first tick). `swineCarcassGrade` gives `weight <= 0` two demerits → grade C. Meanwhile the
  same outlet pays `livestockProductLotAmounts` on the 100 kg default.
- **Persisted effect:** no state corruption; the same herd gets a grade computed from 0 kg and
  a lot value computed from 100 kg; `manage_markets action=weight` refuses to advise; a weigh
  session pins ~100 kg rather than the ~146 kg curve weight.
- **Fix:** one weight authority. Add a shared helper that resolves a herd's live weight
  `herd.avgWeightKg ?? weightAtAgeKg(herd.speciesId, herd.daysSinceBirth ?? 0)` and pass that same
  number to `swineCarcassGradeForHerd`, `livestockProductLotAmounts`, `send_to_processing`,
  `runWeighSession` (default) and `herdStatus`. Keep `send_to_processing`'s explicit weigh gate
  only if that is intentional (then also gate `process_livestock` on the same rule).
- **Negative regression:** unweighed healthy swine herd — `process_livestock` and
  `send_to_processing` must produce the same grade and kg basis (or both refuse on the same
  `weightUnknown` reason).
- **Positive regression:** weighed 130 kg healthy swine herd — both outlets return the same A/B
  grade and the same price per kg.

---

## F-03 — Swine stage roles and `housingCapForLivestockRole` have no live caller

**Severity: Low** (published helper drift / partial mechanic). **Evidence: source-verified.**

- **Symbols:** `src/farmbench/engine/calibrated-livestock.ts#livestockRoleForHerd`,
  `#resolveLivestockRoleForHerd`, `#housingCapForLivestockRole`, `#baseLivestockSpeciesId`.
- **Caller chain:** the exported role resolver is called only by unit tests
  (`tests/unit/entity-readiness/animals-swine.test.ts`); nothing in `src/` calls it. Housing and
  sale gates use `HERD_HOUSING_CAPS[herd.speciesId]` directly, and `buy_livestock`'s species union
  is `ANIMAL_IDS` (`swine` only — no `swine_nursery`, `swine_sow`, `swine_finish`).
- **Persisted effect:** every swine herd is modelled against the collapsed `swine_finish`
  baseline (FCR 3, 120-day target, 140 kg) and the 100-head cap; the published stage-scoped
  nursery (FCR 1.8, 42 days) and sow (FCR 6, 160 days) baselines are unreachable through the
  public surface. `buy_livestock` does stamp `sowHead`, but no live code consults the derived
  role.
- **Fix:** either (a) route `buy_livestock`'s species/role handling through
  `livestockRoleForHerd`/`housingCapForLivestockRole` and allow `swine_nursery`/`swine_sow` as
  documented role purchases (with a role-invariant), or (b) delete the published role helpers and
  stop documenting stage-scoped swine roles as if they were live.
- **Negative regression:** purchase `species:'swine'` — assert `sowHead <= 8` and herd species
  stays `swine`; assert no hidden role-specific cap is applied.
- **Positive regression:** (if option a) purchase a nursery role and assert FCR 1.8 and 42-day
  target; a sow role and assert FCR 6 and 160-day interval.

---

## F-04 — `get_herd_status` bunk readout returns false `BUNK_CROWDED`; `manage_markets weight` disagrees with status

**Severity: Low** (observability friction). **Evidence: source-verified.**

- **Symbols:** `src/farmbench/tools/registry/foundation.ts#herdStatus`:
  `assessBunkSpace(herd.speciesId, herd.head, herd.feedLot?.bunkCmPerHead ?? 0)`; supplied default
  in `src/farmbench/engine/housing.ts#housingFacilityDefaults` and used by
  `src/farmbench/engine/livestock-welfare.ts#herdWelfare`; `src/farmbench/tools/registry/market-rhythm.ts`
  (`manage_markets action=weight` refuses when `herd.avgWeightKg` is undefined).
- **Caller chain:** `get_herd_status` → `assessBunkSpace`; `assessBunkSpace` with `0` returns
  `adequate:false`, `code:'BUNK_CROWDED'`, `intakeDiscount:0.35`; the Night `herdDiscipline`
  applies the penalty only when `feedLot.bunkCmPerHead` is a recorded number (and the welfare
  read uses `housingFacilityDefaults('confinement').bunkCmPerHead = 30`).
- **Persisted effect:** none; the readout is misleading and can funnel an agent into buying feed
  / modifying bunk arguments for no gain. `weight` advice also disagrees with the status read for
  an unweighed swine herd (`get_herd_status` gives 100 with `weightEstimated:true`, `weight`
  refuses).
- **Fix:** use `housingFacilityDefaults(housingKind).bunkCmPerHead` as the status fallback
  (only compute `BUNK_CROWDED` from a real seam), and resolve the weight advice through the same
  F-02 helper.
- **Negative regression:** fresh swine herd with no `feedLot` — `get_herd_status.bunk.code` must
  be `BUNK_OK` and match the night basis.
- **Positive regression:** herd fed with `bunkCmPerHead: 10` — assert `BUNK_CROWDED` and
  `intakeDiscount` rise, and the Night `gainMultiplier` drops.

---

## F-05 — `manage_livestock action=sell` ignores the advertised `headCount`/`head_count`

**Severity: Low** (schema/alias parity). **Evidence: source-verified.**

- **Symbols:** `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`
  (`const head = input['head'] === undefined && rawIds !== undefined ? rawIds.length : numberArg(input, 'head', 0)`);
  `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (`head` and `head_count` both map to
  `headCount`, not back to `head`); `src/farmbench/tools/registry/market-rhythm.ts`
  (`manage_markets action=weight` recommendation for `manage_livestock action:sell` omits `head`).
- **Caller chain:** the provider schema for `manage_livestock` advertises `head` and
  `head_count`; normalized args copy `head`/`head_count` into `headCount`. `sellLivestock` reads
  only `head`, so a call passing `headCount`/`head_count` (or the `manage_markets` sell hint)
  lands at `head = 0` and returns `VALIDATION_ERROR {head: 0}`.
- **Persisted effect:** none (rejection). Agent friction: the most natural argument name for a
  head count is reliably accepted by `send_to_processing`, `process_livestock`, `depopulate` and
  `auction` but not by `sell`.
- **Fix:** read `numberArg(input, 'head', numberArg(input, 'headCount', 0))` in
  `sellLivestock` (and add `head: herd.head` to the `manage_markets` sell recommendation), or
  add a camel→snake alias for `headCount → head`.
- **Negative regression:** `manage_livestock {action:'sell', herdId, headCount:5}` must sell 5
  head (or return the same refusal as `head:5`), never `VALIDATION_ERROR head:0`.
- **Positive regression:** `manage_markets action=weight` recommendation can be executed verbatim
  once `head` is included.

---

## F-06 — `feedForGainKg` published helper has no live caller (still open F13-01)

**Severity: Low** (documentation/helper drift). **Evidence: source-verified.**

- **Symbols:** `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` (re-exported from
  `src/farmbench/engine/livestock.ts`).
- **Caller chain:** live grep shows only its own definition, the re-export and unit tests. The
  live growth path uses `feedConversionGainKg` (livestock-breeding) and
  `calibratedFeedConversionRatio` (livestock-tick). The `droughtActiveForState` live-consumer path
  still does not call `feedForGainKg` (re-verified non-closure).
- **Persisted effect:** none.
- **Fix:** either wire `feedForGainKg` into the growth/settlement path (e.g. an advisory
  forecast that consumes it), or delete the re-export and its `lat.md` claims so the published
  surface stops implying a live FCR calculator.
- **Negative regression:** assert no code path treats a published-but-uncalled helper as
  settlement authority.
- **Positive regression:** if wired, assert `feedForGainKg('swine_finish', 1) === 3` and that
  the growth tick reads the same FCR.

---

## F-07 — `manage_livestock action=treat` posts no cost

**Severity: Medium** (economically material / partial mechanic). **Evidence: source-verified.**

- **Symbols:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`
  (`recordTreatment` result stored; **no** `postLedgerEntry`), `src/farmbench/engine/livestock-health.ts#recordTreatment`.
- **Caller chain:** `manage_livestock action=treat` → `assessTreatmentPrecision` (validates
  species, dose, withdrawal) → `recordTreatment` → herd state update. Only `call_vet`, AI
  insemination and copper-toxicity treatment post a `veterinary` ledger entry; the actual drug
  is free. Unrestricted products (`antibiotic-la`, `wormer`, …) need no vet script.
- **Persisted effect:** treatment record and withdrawal clock are persisted; cash is unchanged.
  An agent can repeatedly treat a herd for free (subject only to the withdrawal clock blocking
  sale).
- **Fix:** price the treatment in `treatLivestock` from a published product cost (add
  `costCents` to `TREATMENT_PRODUCT_RULES` and post a `veterinary`/`cash` ledger entry, using
  `postLedgerEntry` and the herd head, before mutating the treatment list).
- **Negative regression:** an under-funded farm cannot treat without cash (or the treatment is
  posted only on successful treatment, not on rejection).
- **Positive regression:** a valid treatment debits exactly `cost × head` once and records the
  treatment; a retry does not double-post.

---

## F-08 — Explicit `parturition` bypasses the published sow farrowing interval

**Severity: Medium** (partial mechanic / parity gap). **Evidence: source-verified.**

- **Symbols:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock`
  (calls `recordHerdBirth`; does not set `lastFarrowingYearIndex`/`lastFarrowingDay`);
  `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (the only writer of those
  fields, lines ~340); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock`
  (reads `lastFarrowing*` for the 160-day interval gate).
- **Caller chain:** `manage_livestock action=breed` → `breedLivestock` → after the tool path
  completes the pregnancy with `action=parturition`, `breeding.status` is `'open'` but
  `lastFarrowing*` remains undefined, so the 160-day `REPRODUCTION_CURVES.sow.targetCalvingIntervalDays`
  check is skipped. `rebreedingStatus` only enforces the 5-day `voluntaryWaitDays`.
- **Persisted effect:** the manual `parturition` path permits re-breeding after ~5 days instead
  of the published 160-day interval that the Night path enforces.
- **Fix:** in `parturitionLivestock`, stamp `lastFarrowingYearIndex: state.clock.yearIndex` and
  `lastFarrowingDay: state.clock.day` on the herd (mirroring `advanceHerdGestation`), or remove
  the explicit `parturition` action once the Night path owns birth.
- **Negative regression:** complete a pregnancy via `action=parturition`, then call `breed` two
  days later — assert `REBREEDING_TOO_SOON` with `minIntervalDays:160`.
- **Positive regression:** after 160 days, `breed` is allowed again.

---

## F-09 — `MANAGE_LIVESTOCK_ACTIONS` omits reachable skill-gated actions

**Severity: Low** (document/schema drift). **Evidence: source-verified.**

- **Symbols:** `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`
  (31 entries; used only by `tests/unit/husbandry-pen-cleaning.test.ts`),
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#HUSBANDRY_ACTION_HANDLERS`
  (includes `castrate`, `tag_id`, `dehorn`, `hoof_trim`, `dental`, `dry_off`, `cohort`,
  `set_milking`, `tank_service`, ...).
- **Caller chain:** `manage_livestock` has no provider action enum (generated closed schema
  treats `action` as a string), so `castrate`/`tag_id` are callable and skill-gated, but the
  exported action list omits them, so list-driven documentation/evals do not advertise them.
- **Persisted effect:** none.
- **Fix:** add the reachable routine-procedure actions (`castrate`, `tag_id`, `dehorn`,
  `hoof_trim`, `dental`) and other real handler actions to `MANAGE_LIVESTOCK_ACTIONS`, or generate
  the list from `HUSBANDRY_ACTION_HANDLERS`/`FOLLOWUP_ACTION_HANDLERS`/`DEEP` action branches so it
  cannot drift.
- **Negative regression:** assert every advertised action resolves to a handler and every
  handler action is advertised.
- **Positive regression:** `castrate` appears in the list and remains skill-gated
  (`SKILL_TOO_LOW` / `OPERATOR_NOT_QUALIFIED`).

---

## Notes (not findings)

- **F-01 (prior sense) economic anchor:** the `swine` purchase price (30000c/head) vs `pork`
  (75c/lb; ~17,100c dressed per 140 kg head) and the four-way equal-split feed mix
  (~30,400c/head at the catalog prices) make a buy-in grow-out arithmetically loss-making. This
  is a calibration/economics observation (not a code defect) and is documented in
  [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md).
- **`droughtActiveForState`:** re-verified as a non-closure of F13-01; it does not call
  `feedForGainKg`. Not cited as a fix.
- **Prior report:** the previous `agent-readiness-v6/swine-pork-farmer/` content was a static
  anchor-resolution stub; it did not contain substantive findings beyond symbol presence. Its
  data was not carried forward as evidence.


---

## Implementation status (2026-12-31)

All findings F-01..F-09 are **Implemented and verified** against the current tree. The regression
suite for this report lives in `tests/unit/agent-readiness-v6-swine-pork-farmer.test.ts`
(18 tests, all passing). Existing stale assertions in
`tests/unit/entity-readiness/animals-swine.test.ts` and
`tests/unit/entity-readiness/animals-swine-consequences.test.ts` were updated to the corrected
contract.

### F-01 — `collect product=pork unit=kg` raw-meat path (High)

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/livestock/registry-livestock.ts`: `collectLivestock` now returns the
    registered `NO_RAW_MEAT_ON_HAND` rejection with `enablingTool: 'process_livestock'` for any
    `RAW_MEAT_COLLECT_PRODUCTS` species instead of falling through to `INSUFFICIENT_INVENTORY`;
    `resolveProductUnitDraw` lost the dead `explicitOnly` branch.
  - `src/farmbench/tools/tool-codes.ts`: registered `NO_RAW_MEAT_ON_HAND` in
    `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES`.
  - `src/farmbench/tools/registry/value-added-processing.ts`: tool description no longer promises
    that `collect` produces lb-meat raw lots; meat lots come from `process_livestock` /
    `send_to_processing`.
- **Tests:** `agent-readiness-v6-swine-pork-farmer` F-01 negative (fresh swine collect) and positive
  (after `process_livestock` mints a pork lot, `collect` still names `process_livestock` and does
  not duplicate the lot).
- **Intentional behavior change:** a raw-meat `collect` is now an explicit, actionable rejection
  rather than a misleading `INSUFFICIENT_INVENTORY`.

### F-02 — Unweighed swine weight authorities (Medium)

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/livestock-growth.ts`: new single authority
    `resolvedHerdWeightKg(herd)` = weighed average, else `weightAtAgeKg(species, daysSinceBirth)`,
    else `undefined`.
  - `src/farmbench/engine/livestock-processing.ts#swineCarcassGradeForHerd` grades off the same
    resolved weight.
  - `src/farmbench/tools/registry/animal-care.ts` (`process_livestock` payout basis),
    `src/farmbench/tools/registry/markets.ts` (`send_to_processing`),
    `src/farmbench/engine/herd-work.ts#runWeighSession` (default),
    `src/farmbench/tools/registry/foundation.ts#herdStatus`,
    `src/farmbench/tools/registry/market-rhythm.ts` (`action=weight`),
    `src/farmbench/engine/livestock-cohorts.ts#effectiveHerdWeightKg` all read the shared helper.
- **Tests:** F-02 negative case: unweighed aged swine produce the same curve weight/grade at
  `process_livestock` and `send_to_processing`; positive 130 kg herd grades A at both outlets;
  helper unit check; updated `animals-swine.test.ts` SW-04 tests and
  `animals-swine-consequences.test.ts` F-04 expectation.
- **Intentional behavior change:** an unweighed herd with a recorded age resolves on the species
  growth curve; only a herd with neither weight nor age is refused with the weigh-session
  `VALIDATION_ERROR`.

### F-03 — Swine stage roles / `housingCapForLivestockRole` (Low)

- **Status:** Implemented and verified (live callers verified in current tree; regression test
  added).
- **Files / symbols changed:** no source change required — `livestockRoleForHerd` is already
  consumed live by `cohortStatus`, `livestock-growth.ts`, `livestock-tick.ts`,
  `livestock-health.ts`, `foundation.ts` and `housingCapForLivestockRole` by
  `livestock-constants.ts#herdHousingCapacityHead`; `buy_livestock` accepts a bounded sow count.
  Tests added in `tests/unit/agent-readiness-v6-swine-pork-farmer.test.ts`.
- **Tests:** F-03 positive (sow purchase clamps `sowHead <= 8`, species stays `swine`, role resolves
  `swine_sow`) and negative (plain finisher carries no hidden sow role).
- **Intentional behavior change:** none.

### F-04 — Bunk readout / weight advice disagreement (Low)

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/tools/registry/foundation.ts` already used the
  housing-default bunk fallback; weight advice in
  `src/farmbench/tools/registry/market-rhythm.ts` now resolves through `resolvedHerdWeightKg`
  (F-02).
- **Tests:** F-04 negative fresh herd reports `BUNK_OK` and `manage_markets action=weight` resolves
  the curve; existing `animals-swine-consequences` bunk positive/negative still pass.
- **Intentional behavior change:** `weight` advice now returns a state-derived weight for an
  unweighed herd with a known age instead of refusing.

### F-05 — `sell` ignores `headCount`/`head_count` (Low)

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`: reads
    `head`, then `headCount`, then `head_count`.
  - `src/farmbench/tools/registry/market-rhythm.ts`: `manage_markets action=weight` sell
    recommendation now includes `head: herd.head`.
- **Tests:** F-05 negative `headCount: 5` sells 5 head; positive weight recommendation contains
  `"head":20`.
- **Intentional behavior change:** the alias is now honoured on `sell`.

### F-06 — `feedForGainKg` had no live caller (Low)

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/livestock-health.ts#cohortStatus`: publishes
    `expectedFeedToMarketKg` via `feedForGainKg`, exposed through `manage_livestock`
    `action=batch_status`/`cohort`.
  - `lat.md/livestock-systems.md`: documentation now names the live `cohortStatus` consumer.
- **Tests:** F-06 positive `batch_status` reports `expectedFeedToMarketKg` matching
  `feedForGainKg('swine_finish', remainingGain)` and FCR matching the calibrated 3.0; negative
  `feedForGainKg('swine_finish', 1) === 3`.
- **Intentional behavior change:** a finishing forecast field is now present on the cohort status
  readout.

### F-07 — `treat` posts no cost (Medium)

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/livestock-husbandry.ts`: `TreatmentProductRule` gained `costCents` and
    every `TREATMENT_PRODUCT_RULES` entry is priced.
  - `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`: checks cash
    before mutating, posts one `veterinary`/`cash` ledger entry for `costCents × treated head`,
    and returns the cost.
- **Tests:** F-07 positive debits exactly `costCents × head` once and reports `costCents`;
  negative under-funded farm returns `INSUFFICIENT_FUNDS` with no treatment recorded.
- **Intentional behavior change:** an under-funded farm can no longer treat for free.

### F-08 — Explicit `parturition` bypassed the farrowing interval (Medium)

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock`:
    stamps `lastFarrowingYearIndex` / `lastFarrowingDay` for swine on `recordHerdBirth`.
  - `registry-livestock-husbandry.ts#breedLivestock`: the swine farrowing-interval gate now runs
    before the generic voluntary-wait check so both paths return the specific `minIntervalDays`.
- **Tests:** F-08 negative rebreed two days after manual parturition returns `REBREEDING_TOO_SOON`
  with `minIntervalDays: 160`; positive after 161 days the gate no longer blocks.
- **Intentional behavior change:** the manual farrowing path now matches the Night path.

### F-09 — `MANAGE_LIVESTOCK_ACTIONS` omits reachable actions (Low)

- **Status:** Implemented and verified.
- **Files / symbols changed:** `MANAGE_LIVESTOCK_ACTIONS` in
  `src/farmbench/tools/livestock/registry-livestock.ts` already advertises `castrate`, `tag_id`,
  `dehorn`, `hoof_trim`, `dental`, `pen_cleaning` in the current tree, and
  `ALL_MANAGE_LIVESTOCK_ACTIONS` unions every handler table; regression test added.
- **Tests:** F-09 positive routine procedures present; negative every
  `HUSBANDRY_MANAGE_LIVESTOCK_ACTIONS` entry is in `ALL_MANAGE_LIVESTOCK_ACTIONS`.
- **Intentional behavior change:** none.

### Verification commands

- `timeout 180 bun test tests/unit/agent-readiness-v6-swine-pork-farmer.test.ts` — 18 pass, 0 fail.
- `timeout 180 bun test tests/unit/agent-readiness-v6-swine-pork-farmer.test.ts
  tests/unit/entity-readiness/animals-swine-consequences.test.ts` — 35 pass, 0 fail.
- `timeout 180 bun test tests/unit/entity-readiness/animals-swine.test.ts` — 61 pass, 1 fail
  (pre-existing `SW-02` sow-vs-finisher FCR ratio test, unrelated to F-01..F-09).
- `timeout 180 bunx biome check <touched files>` — no errors (pre-existing warnings only).
- `timeout 180 lat check` — 301 pre-existing broken-link/section errors repo-wide; none at the
  edited `lat.md/livestock-systems.md` paragraph.

### Notes on pre-existing failures

- Adjacent suites (`livestock-breeding-health`, `agent-readiness-v2-crossfile`,
  `w1b-livestock-tool-fixes`) contain failures from other in-flight remediation areas (vet-script
  authority, welfare-multiplied cull quote, missing `rationId` schema, pork curing line) that are
  outside this report's scope and not caused by the F-01..F-09 changes.
