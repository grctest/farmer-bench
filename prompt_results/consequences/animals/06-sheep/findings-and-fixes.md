# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/consequences/animals/06-sheep.md`. Evidence class: **source-verified**
only — no fixed-seed dispatcher probe was authorized or run.

Severity-ranked. Every finding has a paired positive/negative regression pair
with exact public calls and state/ledger/NAV assertions.

---

## F-01 — High — Graded lameness is not fed into cull / carcass / auction grade

- **Location**: `src/farmbench/engine/livestock-processing.ts#sheepCarcassGradeForHerd`
  (calls `cullClassForHerd(herd)`), `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`
  (`cullClassForHerd(herd)`), `src/farmbench/tools/registry/animal-care.ts` (cull),
  `src/farmbench/tools/registry/markets.ts` (processing/auction).
- **Cause**: `cullClassForHerd(herd, opts)` accepts
  `opts?.lamenessScore`, and `livestock-husbandry.ts#lamenessScoreForHerd` is the
  graded authority (0–3, `LAMENESS_CULL_SCORE = 2`), but production callers pass
  no `lamenessScore`. Only `observe-views.ts` (`get_herd_status`) calls
  `lamenessScoreForHerd`. Result: a ewe with `lamenessScore ≥ 2` (wet weather +
  stale footbath + crowding) but health ≥ 75 and condition ≥ 2.5 still classes
  `prime` and grades A on cull, auction and processor paths.
- **Fix**: compute `lamenessScore: lamenessScoreForHerd(herd, clockOrdinal, { wet, densityRatio })`
  in `sheepCarcassGradeForHerd`, `cullQuoteForHerd` and the auction/processing
  paths and pass it into `cullClassForHerd(herd, { lamenessScore })`; keep
  `CULL_CLASS_DISCOUNT.lame_ewe = 0.55`.
- **Regression (negative)**: sheep herd `H`, health 90, condition 3, stale
  footbath > 21 d, `precipMm > 3`, density > 1 → `get_herd_status.lamenessScore
  === 2`; `cull_livestock` / `send_to_processing` → `cullClass === 'lame_ewe'`
  and value × 0.55, not `prime`.
- **Regression (positive)**: same herd after fresh `manage_livestock
  action=footbath` → `lamenessScore === 0`; `cullClass === 'prime'`; one cull
  ledger entry and one footbath cost only.

---

## F-02 — Medium — No overdue-shear observation or alert

- **Location**: `src/farmbench/engine/observe-alerts.ts` (no shear row),
  `src/farmbench/engine/care.ts#careStatus` (no shear reason),
  `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (no shear entry),
  `src/farmbench/engine/observe-views.ts` (`wool.daysSinceShear` only).
- **Cause**: `shear` exists as a `CARE_TASK` (`CARE_TASK_SPECS.shear`), but is
  not a `SPECIES_CHORES` entry and has no due/missed alert. An unshorn flock
  shows only `wool.daysSinceShear`; nothing names `shear_wool` or a deadline
  before `fleeceConditionGrade` steps down at 120 d (B) / 365 d (C).
- **Fix**: add a `SHEAR_DUE` alert computed from
  `daysSinceShearFor`/`woolLastShearYearIndex`, `severity` rising at 120/365 d,
  `enablingTool: 'shear_wool'`.
- **Regression (negative)**: sheep `H` last shorn 400 d ago →
  `get_observation`/`get_herd_status` emits a shear-due alert naming
  `shear_wool`; `wool.grade === 'C'`.
- **Regression (positive)**: call `shear_wool` on `H` → alert clears for the
  year; `woolLastShearYearIndex === clock.yearIndex`; exactly one
  `WOOL-<year>-<H>` lot exists.

---

## F-03 — Medium — Direct `minerals` copper route bypasses `copperDoseStamps`

- **Location**: `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup`
  (`assessCopperPoisoning` + `applyCopperPoisoning`) vs
  `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`
  (`copperDoseStampKey` + `copperDoseStamps`) and
  `src/farmbench/engine/livestock-nutrition.ts#applyNightlyCopperDose`.
- **Cause**: `mineralsFollowup` poisons the herd and starts the 28-day
  withdrawal, but never appends the `copperDoseStampKey` to
  `herd.copperDoseStamps`. The `MAX_COPPER_DOSE_STAMPS` cap and
  `copperAttributionCapped` attribution are therefore not updated for the
  direct mineral route.
- **Fix**: route the copper branch through the shared dose-stamp helper used by
  feed/nightly, clamping at `MAX_COPPER_DOSE_STAMPS` and setting
  `copperAttributionCapped` when the per-head cap is exceeded.
- **Regression (negative)**: `manage_livestock action=minerals productId=mineral-mix`
  on sheep `H` → withdrawal active **and** `copperDoseStamps.length` increments
  by 1; replay same day → no new stamp / no second charge.
- **Regression (positive)**: `manage_livestock action=minerals productId=sheep-mineral`
  → no copper disease, no withdrawal, no dose stamp.

---

## F-04 — Medium — Restocked flock can launder copper / wool / parasite state

- **Location**: `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`,
  called from `src/farmbench/tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps`.
- **Cause**: the migration carries `disease`, `quarantineUntilDay`, active
  `treatments`, `evasionMarker` and material-vector episodes, but not
  `copperDoseStamps`, `woolLastShearYearIndex`, `parasiteProgramme`, `care`
  stamps, `mortalityDebt` or `predation`. A retired herd replaced by fresh stock
  at the same id resets its dose-stamp history and shear year.
- **Fix**: extend migration to carry dose stamps, shear year, parasite
  programme, care stamps and bounded mortality debt; or refuse restock while the
  retired herd carries unresolved copper withdrawal.
- **Regression (negative)**: sheep `H` with 3 `copperDoseStamps` and
  `woolLastShearYearIndex = 0`; `depopulate` then `buy_livestock` to the same
  id → new herd keeps ≥ 3 dose stamps and shear year 0 (no fresh clip year).
- **Regression (positive)**: a `buy_livestock` of a *new* herd id starts at zero
  stamps and `woolLastShearYearIndex === undefined`.

---

## F-05 — Medium — `shear_wool` tool shears for free

- **Location**: `src/farmbench/engine/animal-enterprises.ts#shearWool` (calls
  `recordCareTask`, never `postLedgerEntry`);
  `src/farmbench/tools/registry/crop-animal-expansion.ts` (`shear_wool` order
  148). Contrast `husbandry_task task=shear` in
  `src/farmbench/tools/registry/animal-care.ts`, which charges
  `CARE_TASK_SPECS.shear.costCents = 2,000`.
- **Cause**: `recordCareTask` never touches cash. The `shear_wool` public tool
  therefore credits `woolLastShearYearIndex`, mints the clip lot and applies the
  shear care stamp at zero ledger cost.
- **Fix**: post `CARE_TASK_SPECS.shear.costCents` (2,000 c) from `shearWool`
  (or its tool wrapper) through `postLedgerEntry`, guarded by the same
  year/lot idempotency.
- **Regression (negative)**: `shear_wool` on sheep `H` → one 2,000 c debit and
  `finance.cashCents` falls by 2,000; NAV reflects it once; a second same-year
  call returns `ALREADY_SHEARED` and posts nothing.
- **Regression (positive)**: `husbandry_task task=shear` charges the same
  2,000 c and produces the same `WOOL-<year>-<H>` lot (not a second lot).

---

## F-06 — Low — Broken paddock fence is unreachable from any live writer

- **Location**: `src/farmbench/engine/grazing.ts#rotationGate` (reads
  `paddock.fenceOk`), `src/farmbench/tools/registry/housing.ts` (`fence_check
  repair:true` restores `fenceOk: true`), `src/farmbench/engine/housing.ts`
  validation.
- **Cause**: no tool, Night pass or event writes `paddock.fenceOk = false`. The
  refusal (`FENCE_DOWN`) and paid repair path exist but only trigger from
  seeded/persisted state. `farm-security` fence/gate assets affect only
  `theftExposureFactor`, not grazing access or predation.
- **Fix**: add a break writer (e.g. severe weather or a farm-security asset
  failure) that flips `paddock.fenceOk = false` and blocks
  `graze_paddock`/`rotate_pasture`; or document the path as config-only.
- **Regression (negative)**: with persisted `fenceOk: false`, `rotate_pasture`
  returns `FENCE_DOWN`; `fence_check repair:true` charges the published repair
  and sets `fenceOk: true`.
- **Regression (positive)**: default `fenceOk: true` rotates with no repair cost.

---

## F-07 — Low — `WOOL_KG_PER_HEAD` is a dead published constant

- **Location**: `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD`
  (`3.5` kg) has zero references elsewhere; the live clip yield is
  `src/farmbench/engine/livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING = 8`
  lb used by `shearingYield`.
- **Fix**: remove or re-express `WOOL_KG_PER_HEAD` from the live lb constant.
- **Regression (negative)**: `WOOL_KG_PER_HEAD` must not be cited as the yield
  authority; `shear_wool` quantity equals `head × 8` lb.
- **Regression (positive)**: `shearingYield(50).woolLb === 400`.

---

## F-08 — Low — Missed sheep chores do not couple to programme penalties

- **Location**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
  (`hoof_check`, `parasite_check` write `speciesDetail` + `recordCareTask` only),
  `src/farmbench/engine/livestock-husbandry.ts#programmePenalties` (reads
  `programme.lastFootbath*` / `lastFec*`, not `speciesDetail`),
  `#lamenessScoreForHerd` (reads `footbathOrdinalFor`).
- **Cause**: `hoof_check` does not refresh the footbath stamp and
  `parasite_check` does not refresh the FEC stamp. A flock on a fresh chore
  cycle can still accrue the wet-weather footbath penalty or the "no FEC-driven
  drench plan" penalty, and missing a chore yields only the due/missed notices
  (`SPECIES_CHORE_MISSED`), no direct health debit.
- **Fix**: pick one authority — have the chore stamps feed the programme/lameness
  stamps (or vice versa) and make a missed chore interval imply the corresponding
  programme penalty.
- **Regression (negative)**: sheep with `parasite_check` done daily but no
  `footbath` in wet weather → the wet-weather lameness penalty still applies
  until `footbath`; `get_herd_status` discloses both.
- **Regression (positive)**: perform `hoof_check` and `footbath` on interval →
  no lameness penalty, health stays ≥ 90.

---

## F-09 — Low — Shared alternative outlets do not re-read herd withdrawal

- **Location**: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`,
  `src/farmbench/tools/registry/community.ts#donate` (calls
  `lotConsumptionBlock` without `withdrawalActive`),
  `src/farmbench/tools/registry/markets.ts#send_to_processing` (the
  `processorDeliveryAcceptance` call omits `clinicalSick` / `quarantined` /
  `withdrawalActive`).
- **Cause**: the primary outlets go through `livestockSaleGate` and refuse
  correctly. But shared consumption outlets (`donate`, feed diversion, salvage,
  insurance, collateral) rely on the lot-level hold only and do not pass the
  source herd's withdrawal flag; a lamb lot minted before copper withdrawal can
  pass those outlets when the residue draw passes without the withdrawal flag.
- **Fix**: resolve `withdrawalActive` from the lot's source herd inside the
  shared outlet callers and pass it into `lotConsumptionBlock`, and pass the
  herd flags to `processorDeliveryAcceptance` even though the gate runs first.
- **Regression (negative)**: sheep `H` has a minted `lamb` lot; apply
  `mineral-mix` (withdrawal active); `donate`/`trade_with_neighbour` must return
  a withdrawal refusal for lots whose source herd is `H` (fail-closed).
- **Regression (positive)**: a clean herd lot donates successfully;
  `livestockSaleGate` still returns `WITHDRAWAL_BLOCKED` for the herd's own sale.

---

## F-10 — Medium — `fleeceConditionGrade` moisture-taint leg has no live caller

- **Location**: `src/farmbench/engine/livestock-husbandry.ts#fleeceConditionGrade`
  (accepts `moistureTaint = false`), sole caller
  `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd` (passes
  `false`).
- **Cause**: the muddy/wet-fleece downgrade branch can never fire because the
  only production call always passes `moistureTaint: false`. A dirty/contaminated
  clip degrades only via low health, shear age, or a fire/spill
  `incidentGradeWriteDownShare` — not via wet/muddy fleece.
- **Fix**: derive `moistureTaint` from persisted state (e.g. wet weather on the
  shear day, a contaminated-fleece flag, or a `spill` incident) at the
  `woolGradeForHerd` call site, so the branch is reachable.
- **Regression (negative)**: sheep `H` shorn on a wet day / after a spill with
  otherwise health 90 and last shear ≤ 120 d → `woolGradeForHerd` returns `B`
  and the `WOOL-<year>-<H>` lot stamps `B` (and sells at the B multiplier).
- **Regression (positive)**: same herd shorn on a dry day with no contamination
  → `woolGradeForHerd` returns `A` and the lot stamps `A`.

---

## F-11 — Low — `shear_wool` success payload drops lot id and grade

- **Location**: `src/farmbench/tools/registry/crop-animal-expansion.ts` (the
  `shear_wool` handler returns `data: { quantityLb: result.quantity }`), whereas
  `applyWoolClip` computes `lotId`, `grade` and `valueCents`.
- **Cause**: the agent receives only the clip weight; it cannot see the minted
  lot id or the graded price without a follow-up read.
- **Fix**: return `lotId`, `grade` and `valueCents` from the `shear_wool` tool
  payload (matching `applyWoolClip`'s result).
- **Regression (negative)**: `shear_wool` on `H` → response includes
  `lotId === 'WOOL-<year>-<H>'`, `grade`, `valueCents`.
- **Regression (positive)**: an `ALREADY_SHEARED` retry returns no new payload
  and the original lot is unchanged.

---

## Resolved since prior audit

Prior `prompt_results/consequences/animals/06-sheep/` (2026-12-28) reported
F-01 … F-09. Re-checked against current source:

| Prior finding | Status now | Current evidence |
|---|---|---|
| F-01 lameness not in cull grade | **Still open** | `sheepCarcassGradeForHerd` and `cullQuoteForHerd` still call `cullClassForHerd(herd)` without `lamenessScore` (`livestock-processing.ts:478`, `registry-livestock.ts:2637`). |
| F-02 no overdue-shear alert | **Still open** | `speciesChoreAlerts` iterates `SPECIES_CHORES` (no `shear`); `careStatus` has no shear reason; `observe-alerts.ts` has no shear row. |
| F-03 minerals copper bypasses dose stamps | **Still open** | `mineralsFollowup` (`registry-livestock-followups.ts:774-790`) calls `applyCopperPoisoning` without `copperDoseStamps`. |
| F-04 restock launders history | **Still open** | `migrateHerdHealthStamps` (`livestock-movements.ts:740`) carries disease/quarantine/treatments/evasion/material-vector only. |
| F-05 `shear_wool` free | **Still open** | `shearWool` (`animal-enterprises.ts:344`) never posts ledger; `shear_wool` wrapper posts nothing. |
| F-06 broken fence unreachable | **Still open** | Only `fence_check repair` writes `fenceOk: true`; no writer sets false. |
| F-07 `WOOL_KG_PER_HEAD` dead | **Still open** | Single declaration, zero references. |
| F-08 chore/programme stamp divergence | **Still open** | `hoof_check` writes `speciesDetail.lastHoofCheckDay`, not `parasiteProgramme.lastFootbath*`. |
| F-09 shared outlets ignore herd withdrawal | **Still open** | `donate` (`community.ts:1497`) calls `lotConsumptionBlock` without `withdrawalActive`. |

- **Prior historical `prompt_results/entity-readiness/animals/sheep` F-01**
  (`callVetLivestock` unexported): **resolved** — exported in
  `src/farmbench/engine/livestock/call-vet.ts`, imported by
  `registry-livestock-husbandry.ts`, wired to `manage_livestock action=call_vet`.
- **Prior historical `agent-readiness-v6/small-ruminant-sheep-lamb-farmer`**: no
  findings; nothing to resolve.

## Verdict linkage

`F-01` and `F-10` are why gate 8 and the economic verdict are **Partially
functional**; `F-02` is why gate 6 is **Partially functional**; `F-04` is why
gate 5 is **Partially functional**; `F-05` is the main economic under-pricing.

---

## Implementation status (2026-12-30)

All findings below are **Implemented and verified** — no finding remains open.
Evidence: `tests/unit/entity-readiness/animals-sheep-consequences.test.ts`
(16 passing regression cases), plus the targeted suites listed in
`verification.md`.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | **Implemented and verified** | `engine/livestock-husbandry.ts#herdLamenessScoreForState`; `engine/livestock-processing.ts#sheepCarcassGradeForHerd`; `tools/livestock/registry-livestock.ts#cullQuoteForHerd`; `tools/registry/animal-care.ts` (cull + lamb mint); `tools/registry/markets.ts` (`send_to_processing` lamb grade); `tools/livestock/registry-livestock-depth.ts` (auction + processor delivery); `engine/observe-views.ts` (cull slice). | `06-sheep F-01 … positive` (wet + stale footbath + density → `lame_ewe`, grade below A) and `negative` (fresh footbath → `prime`). |
| F-02 | Medium | **Implemented and verified** | `engine/species-husbandry.ts#sheepShearDueAlert`, `#sheepShearAlerts`; wired into `engine/observe-views.ts` alert fan-in and `tools/registry/foundation.ts` `get_herd_status` herd alerts (`code: SHEAR_DUE`, `enablingTool: shear_wool`). | `06-sheep F-02 … positive` (400-day unshorn → observation + `get_herd_status` alert, `wool.grade === 'C'`) and `negative` (shorn flock → no alert). |
| F-03 | Medium | **Implemented and verified** | `tools/livestock/registry-livestock-followups.ts#mineralsFollowup`: stamps `copperDoseStampKey(lotId, year, day)` into the persisted ring, clamped by `MAX_COPPER_DOSE_STAMPS`; a same-day replay never re-poisons or re-bills. | `06-sheep F-03 … negative` (stamp increments once; replay adds no vet posting) and `positive` (`sheep-mineral` adds no stamp/treatment). |
| F-04 | Medium | **Implemented and verified** | `engine/livestock-movements.ts#migrateHerdHealthStamps` now carries `copperDoseStamps`, `copperAttributionCapped`, `woolLastShearYearIndex`, `parasiteProgramme`, `care`, clamped `tickMortalityDebt` and `predation`; `tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps` extends its idempotency check. | `06-sheep F-04 … negative` (retired herd stamps/parasite/care/mortality survive replacement) and `positive` (fresh id starts clean). |
| F-05 | Medium | **Implemented and verified** | `engine/animal-enterprises.ts#shearWool` checks funds and posts one `CARE_TASK_SPECS.shear.costCents` (2,000c) debit through `postLedgerEntry` after the clip succeeds; `tools/registry/crop-animal-expansion.ts` description updated. | `06-sheep F-05 / F-11 … negative` (cash −2,000c, one debit; replay `ALREADY_SHEARED` posts nothing). |
| F-06 | Low | **Implemented and verified** | `engine/grazing.ts#PADDOCK_FENCE_BREAK_WIND_MS` (12 m/s) and `#advancePaddocksNight` wind leg; `engine/livestock.ts` passes `runWx.windMs`. A storm night now writes `fenceOk: false`; `graze_paddock`/`rotate_pasture` already refuse `FENCE_DOWN` and `fence_check repair` repairs. | `06-sheep F-06 … negative` (gale → `fenceOk === false` and `FENCE_DOWN`) and `positive` (calm night leaves fence up). |
| F-07 | Low | **Implemented and verified** | `engine/animal-enterprises.ts#WOOL_KG_PER_HEAD` re-expressed from `WOOL_LB_PER_SHEEP_SHEARING × KG_PER_LB` (≈3.63 kg); `lat.md/livestock-systems.md` updated to describe the live lb authority. | `06-sheep F-05 / F-11 …` asserts `quantityLb === 80` for 10 head (`shearingYield` = 8 lb/head). |
| F-08 | Low | **Implemented and verified** | `engine/species-husbandry.ts#performSpeciesChore`: `hoof_check` refreshes `parasiteProgramme.lastFootbath*` via `recordFootbath`; `parasite_check` refreshes `lastFec*`. Programme/lameness penalties now read the chore stamps. | `06-sheep F-08 … negative` (parasite_check stamps FEC but stale footbath still lame) and `positive` (hoof_check clears wet lameness). |
| F-09 | Low | **Implemented and verified** | `engine/food-safety.ts#lotWithdrawalActiveForState`; passed from shared outlet callers in `engine/community.ts` (donation + neighbour), `engine/water-rights.ts`, `engine/dairy-operations.ts#milkOutletBlock`, `tools/registry/community.ts#donate`, `tools/registry/insurance.ts`, `tools/livestock/registry-livestock-sales.ts`; `processorDeliveryAcceptance` receives `quarantined`/`withdrawalActive`/`clinicalSick` at `tools/registry/markets.ts` and `tools/livestock/registry-livestock-depth.ts`. | `06-sheep F-09 … negative` (withdrawn source herd raises residue refusal on donation/trade) and `positive` (clean lot still donates/trades). |
| F-10 | Medium | **Implemented and verified** | `engine/animal-enterprises.ts#woolMoistureTaintForState` (wet shear day or live spill incident) and `#woolGradeForHerd(..., { moistureTaint })`; wired at `shearWool`, `engine/observe-alerts.ts#herdDecisionProjection`, `tools/registry/animal-care.ts`, `tools/livestock/registry-livestock.ts`. | `06-sheep F-10 … negative` (wet day A → B; dry day stays A). |
| F-11 | Low | **Implemented and verified** | `engine/animal-enterprises.ts#AnimalEnterpriseResult` carries `lotId`/`grade`/`valueCents`/`costCents`; `shearWool` returns them; `tools/registry/crop-animal-expansion.ts#shear_wool` exposes them. | `06-sheep F-05 / F-11 … negative` asserts `lotId === 'WOOL-0-H-SHEEP'`, grade, value and cost in the tool payload. |

### Intentional behavior changes

- `shear_wool` now charges the published 2,000c shearing cost (previously free).
- A same-day replay of a direct `minerals` copper dose no longer re-poisons or re-bills.
- Restocking a herd id carries copper dose stamps, shear year, parasite
  programme, care stamps, mortality debt and predation history.
- Severe wind (`windMs >= 12`) can now break a paddock fence on the Night pass.
- A wet shear day (or live spill) moisture-taints the fleece, stepping the clip
  grade down one notch.
- `WOOL_KG_PER_HEAD` is now derived from the live `WOOL_LB_PER_SHEEP_SHEARING`
  constant (≈3.63 kg instead of the stale 3.5 kg literal).

### Stale-test repair

- `tests/unit/engine/enh-herd-detail-view.test.ts`: changed the exact
  `wool` equality to `toMatchObject` for the three persisted fleece fields
  because the observation now also publishes the clip economics
  (`clipLb`, `priceCentsPerLb`, `clipValueCents`) from the wool-value seam.
  The test was not deleted; its core assertions remain.
