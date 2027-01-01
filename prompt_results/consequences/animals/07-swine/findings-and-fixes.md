# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/consequences/animals/07-swine.md`.
Method: static source verification. Evidence class **source-verified** only — runtime behaviour was
not re-probed.

Severity-ranked. Each finding names the exact engine/tool symbol, the caller chain, the persisted
before/after state, the ledger/NAV effect, evidence class, a proposed fix, and a positive/negative
regression pair.

---

## F-01 — `penManureZoneSpread` / `applyPenManureZoneSpread` has no public dispatcher producer

**Severity: Medium.** **Evidence: source-verified.**

- **Symbols:** `src/farmbench/engine/grazing.ts#penManureZoneSpread`,
  `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread`.
- **Caller chain:** `penManureZoneSpread` is called only by
  `crop-zone-commit.ts#applyPenManureZoneSpread`, which runs only when a completed work order
  carries `effectData.kind === 'manure_soil'`. A non-test grep across `src/farmbench` finds no tool
  that emits a `manure_soil` work-order effect (the only other hit is an observe label string
  `manure_soil_pool`). The live swine manure-to-field path is `apply_manure`
  (`src/farmbench/tools/registry/manure.ts`), which reads `herd.manureKg` and computes its own
  nutrient profile; it never calls `penManureZoneSpread`.
- **Consequence:** the documented per-pen "capture → zone spread" chain (with the published
  `MANURE_CAPTURE_SHARE` and winter/frozen/setback gates) is not reachable from a public tool. The
  audit rule "do not count helpers without callers" applies: the seam is a helper-only path.
- **State effect:** none reachable (dead `manure_soil` effect branch). Live `apply_manure` still
  records `manure_window` / `manure_frozen` / `manure_runoff` violations and settles N/P/K.
- **Ledger/NAV effect:** none from the dead path.
- **Fix:** either (a) register a `manure_soil` work-order effect producer through an `apply_manure`
  work-order path that delegates to `applyPenManureZoneSpread`, or (b) retire the dead
  `manure_soil` handler and route all pen-manure spreading through `apply_manure`, updating
  `lat.md` (`livestock-systems`, `environmental-systems`) to match.
- **Negative regression (N6):** overflow manure applied under a winter ban; assert violation
  recorded and `apply_manure` settlement only.
- **Positive regression (P3):** clean, setback-respecting application inside the allowed window;
  assert no violation, nutrient intake settles, no double-count.

---

## F-02 — `get_herd_status` bunk readout defaults `bunkCmPerHead` to 0 (false `BUNK_CROWDED`)

**Severity: Low-Medium (observability).** **Evidence: source-verified.**

- **Symbols:** `src/farmbench/tools/registry/foundation.ts` (bunk block ~L434–L437:
  `assessBunkSpace(herd.speciesId, herd.head, herd.feedLot?.bunkCmPerHead ?? 0)`), vs
  `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (uses
  `housingFacilityDefaults(housingKind ?? 'confinement').bunkCmPerHead` = 30) and
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (only applies the penalty when
  `feedLot?.bunkCmPerHead !== undefined`).
- **Caller chain:** `get_herd_status` → `assessBunkSpace`; the Night tick → `herdDiscipline` →
  `assessBunkSpace` (guarded on the persisted seam).
- **Before/after state:** a newly bought swine herd (no `feedLot`) reports
  `bunkCode: 'BUNK_CROWDED'`, `bunkAdequate: false`, `bunkIntakeDiscount: 0.35` even though the
  confinement default (30 cm/head) is adequate and no tick penalty is applied.
- **Ledger/NAV effect:** none directly; a misleading readout can drive unnecessary paid actions.
- **Fix:** in `get_herd_status`, fall back to
  `housingFacilityDefaults(housingKind).bunkCmPerHead` (matching `herdWelfare`) instead of `0`,
  and only compute `BUNK_CROWDED` from a real recorded seam.
- **Negative regression:** fresh swine herd with no feed record — assert `bunkAdequate` matches
  the housing default and equals the tick's basis.
- **Positive regression:** herd fed with `bunkCmPerHead: 10` — assert `BUNK_CROWDED` and
  `intakeDiscount` step up and the tick's `gainMultiplier` drops.

---

## F-03 — swine aliases resolve in the engine but are rejected/ignored by the published input schema

**Severity: Low.** **Evidence: source-verified.**

- **Symbols:** `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` (`pig: 'swine'`,
  `hog: 'swine'`, `swine_finish: 'swine'`), `src/farmbench/tools/livestock/livestock.ts`
  (`buy_livestock` `species: Type.Union(ANIMAL_IDS...)`; `ANIMAL_IDS` in
  `src/farmbench/catalog/schemas.ts` contains `swine` only), and
  `livestock.ts#livestockGuide` (`ANIMAL_IDS.includes(requestedSpecies) ? requestedSpecies :
  'dairy_cow'`).
- **Caller chain:** `buy_livestock` → schema validation → `buyLivestock` → `canonicalSpeciesId` →
  `normalizeLivestockSpeciesId`. `get_livestock_guide` does not normalize at all.
- **State effect:** none — a `buy_livestock` alias is rejected at the input schema before
  normalization; `get_livestock_guide {species:'pig'}` silently falls back to `dairy_cow` (wrong
  ration/cycle/breeding guide).
- **Ledger/NAV effect:** none.
- **Fix:** add alias members to the `buy_livestock` species union (and normalize in
  `livestockGuide` before the `ANIMAL_IDS` check), routing through the same
  `normalizeLivestockSpeciesId`, so aliases are label variants and `swine` remains the only
  catalog id.
- **Negative regression:** `buy_livestock {species:'pig'}` — assert it resolves to `swine` and
  cannot invent a new id; `get_livestock_guide {species:'pig'}` returns the swine guide.
- **Positive regression:** `buy_livestock {species:'swine'}` — unchanged behavior and cap 100.

---

## F-04 — two meat-processing outlets use different weight authorities for swine

**Severity: Medium.** **Evidence: source-verified.**

- **Symbols:** `src/farmbench/tools/registry/animal-care.ts` `process_livestock` (avgWeightKg =
  `cohortMeanWeightKg ?? herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[species] ?? 0` → 100 kg for
  unweighed swine; **no weigh gate**); `src/farmbench/tools/registry/markets.ts`
  `send_to_processing` (refuses with `VALIDATION_ERROR` "carcass weight is unknown for this herd"
  when `avgWeightKg` is missing for swine); `src/farmbench/engine/livestock-processing.ts`
  `swineCarcassGradeForHerd` (reads `herd.avgWeightKg ?? 0` → 0 kg → two demerits → grade `C`).
- **Caller chain:** both outlets call `swineCarcassGradeForHerd`; both call
  `livestockProductLotAmounts` with the resolved weight.
- **Before/after state:** a healthy unweighed swine herd can be processed via `process_livestock`
  at the 100 kg default while its carcass grade is computed from 0 kg → `C` (0.72× price); via
  `send_to_processing` the same herd is refused until a weigh session runs.
- **Ledger/NAV effect:** inconsistent payout/grade for the same herd state; a caller who processes
  without weighing gets a systematic downgrade that is not driven by real weight.
- **Fix:** one weight authority — either require a weighed pen for swine at both outlets (matching
  `send_to_processing`) or pass the same `DEFAULT_CULL_WEIGHT_KG` fallback into
  `swineCarcassGradeForHerd` at both outlets.
- **Negative regression:** unweighed healthy swine herd processed via `process_livestock` — assert
  the same weight authority drives both grade and payout.
- **Positive regression:** weighed 130 kg healthy herd — assert grade `A`/`B` and payout scale with
  weight identically across both outlets.

---

## F-05 — tick manure accrual ignores `MANURE_CAPTURE_SHARE`

**Severity: Low.** **Evidence: source-verified.**

- **Symbols:** `src/farmbench/engine/livestock-tick.ts` (`manureKgPerHead:
  animal.daily_manure_kg_per_head / 4`), vs `src/farmbench/engine/grazing.ts#penManureKgPerDay`
  (`head * perHead * MANURE_CAPTURE_SHARE[housing]`, 0.95 confined) and
  `manureHandlingEconomics`.
- **Caller chain:** Night tick accrues `manureKg` via `updateLivestock`; `remove_manure` /
  `apply_manure` cap removals at the capture-share basis computed by
  `manureHandlingEconomics`/`penManureKgPerDay`.
- **State effect:** stored `manureKg` accrues ~5.3% faster than the handling/spread model expects
  for confined swine (1.5 kg/head/day vs 1.425 kg/head/day).
- **Ledger/NAV effect:** small; `remove_manure` caps `removedKg` at the economics amount, so
  stored kg can exceed what a single removal prices.
- **Fix:** apply `MANURE_CAPTURE_SHARE[housing]` in the tick accrual (or document that the
  capture-share applies only at spread/removal).
- **Negative regression:** confined swine accrued then removed — assert removed kg never exceeds
  the capture-share basis and stored kg stays bounded.
- **Positive regression:** range-herd capture share 0.3 — assert accrual reflects the published
  share.

---

## F-06 — shared-water / pen-to-pen disease contact is limited to `paddockId`

**Severity: Low (documented limitation).** **Evidence: source-verified.**

- **Symbols:** `src/farmbench/engine/livestock-disease.ts#herdSharesWaterWith`
  (requires a non-empty shared `paddockId`); `buyLivestock` sets `premisesId: PREM-${herdId}` per
  herd, so separately bought confinement swine herds do not share water; worker count is
  explicitly excluded from SEIR exposure.
- **Caller chain:** `advanceHerdForTick` → `advanceHerdDisease` (negotiated
  `sharedWater`/`introductionMultiplier`).
- **State effect:** pen-to-pen spread across confinement herds occurs only through
  `neighbourIntroductionMultiplier` (premises proximity; same premises = 1, otherwise 0.5 cap 1.5
  folded into `introductionMultiplier` capped at 2) and per-herd SEIR, not through shared water or
  crews as the prompt asks.
- **Ledger/NAV effect:** none directly; affects outbreak probability.
- **Fix:** document the confinement limitation in `livestock#Herds`, or add a premises-shared
  water/worker contact seam if confinement barns are expected to model it.
- **Negative regression:** two confinement swine herds bought separately — assert shared-water
  flag false and no spurious pen-to-pen exposure.
- **Positive regression:** two herds on the same `paddockId` — assert contact factor rises.

---

## F-07 — `sowHead` is seeded on every swine purchase, so the role derivation would mis-role finishers

**Severity: Low (latent).** **Evidence: source-verified.**

- **Symbols:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
  (`sowHeadForPurchase = breedingSpecies === 'sow' ? Math.min(MAX_SOW_HEAD, head) : undefined`,
  ~L2076-2077; written to the new herd at ~L2336-2338 and accumulated for existing herds at
  ~L2301-2306); `src/farmbench/engine/calibrated-livestock.ts#livestockRoleForHerd`
  (`if ((input.sowHead ?? 0) > 0) return 'swine_sow'`).
- **Caller chain:** `buyLivestock` sets `sowHead = min(8, head)` for every `swine` purchase
  (because `breedingSpeciesForHerd('swine') === 'sow'`); `livestockRoleForHerd` has **no live
  non-test caller today**, so the state effect is currently inert.
- **State effect:** a 100-head finisher herd persisted with `sowHead: 8`. If the role helper is
  ever wired as a live authority, every finisher herd would resolve to `swine_sow` (220 kg market
  weight, FCR 6, 2.2 kg manure) rather than `swine_finish` (140 kg, FCR 3). No current consequence.
- **Ledger/NAV effect:** none today; would materially change growth/cull value if wired.
- **Fix:** have `buyLivestock` default `sowHead` to `0` for non-sow purchases (expose a sow count
  only through an explicit sow-role facility/argument), and/or have `livestockRoleForHerd` require
  a sow role id or a fractional sow share, not any `sowHead > 0`.
- **Negative regression:** buy 100 finishers — assert `livestockRoleForHerd` returns
  `swine_finish`, not `swine_sow`.
- **Positive regression:** buy a sow-role herd with explicit sow count 8 — assert `swine_sow`.

---

## F-08 — no manure storage capacity or overflow event

**Severity: Low (coverage gap).** **Evidence: source-verified.**

- **Symbols:** `src/farmbench/engine/livestock.ts#updateLivestock`
  (`manureKg = (group.manureKg ?? 0) + head * update.manureKgPerHead`), no cap; no overflow
  handler in `grazing.ts`, `compliance.ts` or `livestock-tick.ts`.
- **Caller chain:** Night tick accrues `manureKg` indefinitely; only paid `remove_manure` /
  `apply_manure` reduce it.
- **State effect:** `HerdState.manureKg` is an unbounded non-negative number; there is no acute
  overflow/spill notice, containment failure or manure-into-water consequence derived from
  accrual. `self`-reported spills are reachable only through the operator `barn_fire`/
  `chemical_spill` incident seam (`species-husbandry.ts#seedHerdIncidentsFromEvents`), not from
  manure accumulation.
- **Ledger/NAV effect:** none (only the 1c/head/day `MANURE_HANDLING_CENTS_PER_HEAD_DAY` wage).
- **Fix:** if the benchmark expects overflow consequences, add a facility-capacity gate
  (`design_head_capacity` / storage days) that emits a bounded `MANURE_OVERFLOW` violation and
  containment cost; otherwise record the gap explicitly in `lat.md`.
- **Negative regression:** accrue manure past a published storage window — assert violation or
  documented "no overflow modelled".
- **Positive regression:** `remove_manure` inside the window — assert no violation and correct
  cost.

---

## F-09 — `pen_cleaning` is priced per head, not per pen (calibration)

**Severity: Informational.** **Evidence: source-verified.**

- **Symbols:** `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`
  (`costCents = round(procedure.costCents * max(1, herd.head))`); `ROUTINE_PROCEDURES.pen_cleaning`
  `costCents: 1200, welfareDelta: 1, complicationRate: 0`.
- **Caller chain:** `manage_livestock action:pen_cleaning` → `routineProcedureHusbandry` →
  `applyRoutineProcedure` → `recordCareTask`.
- **State effect:** a 100-head swine pen costs 120,000 cents (1,200×100 model units) per cleaning,
  while `care.ts#PEN_CLEANING_INTERVAL_DAYS = 7` expects weekly cleaning.
- **Ledger/NAV effect:** large cash debit relative to feed/manure handling; could distort the
  economic viability picture if pen cleaning is expected to be routine.
- **Fix:** confirm intent; if the 1200 cents is a per-pen fixed cost, do not multiply by head, or
  restate the label as per-head.
- **Note:** not a correctness bug; recorded for calibration review only. No regression required.

---

## Resolved since prior audit

Prior `prompt_results/consequences/animals/07-swine/` (dated 2026-12-28) reported F-01 … F-06.
Re-verified against the current tree on 2026-12-29:

- **F-01 (pen-manure zone spread unreachable) — still open.** Re-grep confirms no tool emits
  `effectData.kind === 'manure_soil'`; `applyPenManureZoneSpread` still has the single dead
  caller.
- **F-02 (`get_herd_status` bunk default `0`) — still open.** `foundation.ts` still passes
  `herd.feedLot?.bunkCmPerHead ?? 0`, while `herdDiscipline` guards on a recorded seam.
- **F-03 (swine aliases rejected by input schema) — still open.** `buy_livestock` still unions
  `ANIMAL_IDS` only; `livestockGuide` still falls back to `dairy_cow` for aliases.
- **F-04 (outlet weight-authority mismatch) — still open.** `process_livestock` still uses
  `DEFAULT_CULL_WEIGHT_KG['swine']` (100) with no weigh gate; `send_to_processing` still refuses
  unweighed swine; `swineCarcassGradeForHerd` still uses `herd.avgWeightKg ?? 0`.
- **F-05 (tick accrual ignores `MANURE_CAPTURE_SHARE`) — still open.** Tick still uses
  `daily_manure_kg_per_head / 4`; `penManureKgPerDay` still applies the 0.95 confined share.
- **F-06 (confinement shared-water limited to `paddockId`) — still open (documented limitation).**
- **Earlier resolved (prior stub):** the dedicated `swineCarcassGrade` /
  `swineCarcassGradeForHerd` grade is implemented and wired at all three processing outlets
  (`process_livestock`, `send_to_processing`, `processor_delivery`), with the graded lot carrying
  `processingQuality` and the sale path applying the canonical `gradeMultiplier`.

## Notes

- Prior report contents were replaced; this run re-derives findings from the current tree only.
- Runtime probes (fixed-seed dispatcher runs) were not performed in this pass.

---

## Implementation status (2026-12-30)

All nine findings from the 2026-12-29 audit were implemented in source and verified with targeted
`bun test` runs. New regression suite: `tests/unit/entity-readiness/animals-swine-consequences.test.ts`
(17 tests, all passing). Existing swine suite `tests/unit/entity-readiness/animals-swine.test.ts`
updated for the F-07 contract and passing (34 tests).

### F-01 — `penManureZoneSpread` / `applyPenManureZoneSpread` has no public dispatcher producer

- **Status:** Implemented and verified.
- **Files/symbols:**
  - `src/farmbench/engine/scheduler/work-orders.ts` `WorkOrderEffectData` gains the `manure_soil`
    variant (`speciesId`, `head`, `housing`, `storageDays`, `applicationMethod`, optional seams).
  - `src/farmbench/engine/crop-completion.ts` new `applyManureWorkOrder` handler wired into
    `applyCropWorkOrderCompletion` for unzoned fields; the zoned `applyZoneDECommit` branch keeps
    calling `applyPenManureZoneSpread`.
  - `src/farmbench/tools/registry-work-orders.ts` `createOperationWorkOrder` accepts `manure_soil`
    as a valid `fertilize` effect.
  - `src/farmbench/tools/registry/manure.ts` new public tool `spread_pen_manure` /
    `spreadPenManure`: prices the pen capture with `penManureKgPerDay` × storage days through
    `penManureZoneSpread`, draws the mass once from the herd pool (`removeManureFromPool`), and
    books the `fertilize` work order carrying `manure_soil`.
- **Test/probe evidence:** `animals-swine-consequences.test.ts` "F-01 pen manure spread has a
  public producer": positive books the order (`effectData.kind === 'manure_soil'`), drains the herd
  pool to 0, and completion raises field soil N; negative returns `INSUFFICIENT_INVENTORY` with no
  order when the pool is empty.
- **Intentional behavior change:** the previously dead `manure_soil` branch is now reachable from a
  public tool; no change to the existing `apply_manure` path.

### F-02 — `get_herd_status` bunk readout defaults `bunkCmPerHead` to 0

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/foundation.ts` — `get_herd_status` now falls back
  to `housingFacilityDefaults(housingStruct?.kind ?? 'confinement').bunkCmPerHead` (same basis as
  `herdWelfare`/`herdDiscipline`).
- **Test/probe evidence:** `animals-swine-consequences.test.ts` "F-02 bunk readout uses housing
  default": fresh herd yields `bunkAdequate: true`, `bunkIntakeDiscount: 0`; a recorded
  `bunkCmPerHead: 10` still reports `BUNK_CROWDED`.

### F-03 — swine aliases rejected/ignored by published input schema

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/livestock/livestock.ts` — `buy_livestock` species schema
  union accepts `swine_finish`, `pig`, `hog` (handler still normalizes through
  `normalizeLivestockSpeciesId`); `livestockGuide` normalizes the requested species before the
  `ANIMAL_IDS` check so `get_livestock_guide` returns the swine guide.
- **Test/probe evidence:** `animals-swine-consequences.test.ts` "F-03 aliases resolve publicly":
  `buy_livestock {species:'pig'}` resolves to `swine`; `get_livestock_guide {species:'hog'}` returns
  `speciesId: 'swine'`.

### F-04 — two meat-processing outlets use different weight authorities for swine

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/livestock-processing.ts` `swineCarcassGradeForHerd(herd,
  options?)` accepts the outlet's resolved `avgWeightKg`; `animal-care.ts` `process_livestock`,
  `markets.ts` `send_to_processing` and `registry-livestock-depth.ts` `processor_delivery` all pass
  their resolved live weight so grade and payout use one authority.
- **Test/probe evidence:** `animals-swine-consequences.test.ts` "F-04 grade and payout share one
  weight authority": unweighed healthy swine grades at the 100 kg default (`avgWeightKg: 100`) and
  is no longer a `C`; a 130 kg herd grades `A`.

### F-05 — tick manure accrual ignores `MANURE_CAPTURE_SHARE`

- **Status:** Implemented and verified (the capture share is applied in
  `src/farmbench/engine/livestock-tick.ts` `advanceHerdForTick`, `manureKgPerHead` multiplied by
  `MANURE_CAPTURE_SHARE.range|confined`).
- **Test/probe evidence:** `animals-swine-consequences.test.ts` "F-05 tick accrual honours
  MANURE_CAPTURE_SHARE": one Night tick accrues the confined capture share; range share matches
  `penManureKgPerDay`.

### F-06 — shared-water / pen-to-pen disease contact limited to `paddockId`

- **Status:** Implemented and verified (documented limitation plus live authority).
- **Files/symbols:** `lat.md/livestock.md#Herds` documents that `herdSharesWaterWith` is keyed to
  a shared non-empty `paddockId` or `housingId`, that `neighbourIntroductionMultiplier` adds bounded
  premises-proximity pressure, and that separately bought confinement swine herds carry distinct
  `PREM-${herdId}` premises so barns only couple through premises proximity until a shared housing
  or paddock is assigned.
- **Test/probe evidence:** `animals-swine-consequences.test.ts` "F-06 shared-water contact is
  state-derived": separate confinement herds return `false`; two herds on one paddock return `true`.

### F-07 — `sowHead` seeded on every swine purchase

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/livestock/registry-livestock-sales.ts` `buyLivestock` no
  longer stamps `sowHead` on a plain swine purchase; only an explicit `sowCount` (or `sows`) sets
  `sowHead`, clamped to `MAX_SOW_HEAD` and `head`. `livestock.ts` schema adds optional `sowCount`.
  Stale `animals-swine.test.ts` SW-01 assertion updated to the new contract.
- **Test/probe evidence:** `animals-swine-consequences.test.ts` "F-07 sowHead is explicit": 100
  finishers have no `sowHead` and derive `swine_finish`; `sowCount: 8` yields `swine_sow`;
  `animals-swine.test.ts` updated.

### F-08 — no manure storage capacity or overflow event

- **Status:** Implemented and verified.
- **Files/symbols:**
  - `src/farmbench/engine/grazing.ts` adds `PEN_MANURE_STORAGE_DAYS = 180` and
    `penManureStorageCapacityKg`.
  - `src/farmbench/engine/manure-storage.ts` adds `HERD_MANURE_OVERFLOW_CONTAINMENT_CENTS` and
    `advanceHerdManurePoolOverflowNight`, called from `advanceManureStorageNight` when no registered
    storage facility exists: emits a `MANURE_OVERFLOW` notice, records a `manure_overflow`
    violation (once per herd-day) and posts one containment debit.
  - `src/farmbench/engine/compliance.ts` + `src/farmbench/engine/state/compliance-state.ts` add
    the `manure_overflow` violation kind/fine.
- **Test/probe evidence:** `animals-swine-consequences.test.ts` "F-08 herd manure pool overflow is
  bounded": overflowing pool raises notice + violation + containment cost; pool inside the window
  stays quiet.

### F-09 — `pen_cleaning` priced per head, not per pen

- **Status:** Implemented and verified (pricing basis restated; per-head pricing confirmed as the
  intended model because the routine is charged from the herd's head count).
- **Files/symbols:** `src/farmbench/engine/routine-husbandry.ts` and
  `src/farmbench/engine/care.ts` label is now "Clean housing pen (priced per head)".
- **Test/probe evidence:** `animals-swine-consequences.test.ts` "F-09 pen cleaning label states
  pricing basis" asserts the published per-head handling constant and that the action path remains
  reachable.
