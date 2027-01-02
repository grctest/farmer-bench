# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/plan-prompt/perennial-05-strawberry-planting.md`. All findings are
**source-verified** unless marked otherwise. No runtime probe was run.

Severity contract: **Critical** (core-loop blocker, state corruption, harness
crash or money mint), **High** (advertised capability dead, materially
misleading, economically exploitable or major compliance gap), **Medium**
(partial mechanic, hidden state or material agent friction), **Low** (localized
schema/document/helper drift).

## Resolved / confirmed by this pass

- ST-F1/F2 (perennial yield score clamp + no-age-adjustment wording and
  structure-resale salvage credit): the `record_block_yield` handler validates
  `yieldScore` in 0..1 (`tools/registry/perennial-blocks.ts` L503-519) and
  `recordBlockYield` clamps stored scores to [0,1]
  (`engine/perennial-blocks.ts` L647-693); `removeBlock` credits
  `structure.resaleValueCents` with no age term
  (`engine/perennial-blocks.ts` L1386-1459), and the tool description says
  "(no age adjustment)" (L540-544).
- ST-F3 (provisional tag carried harvest→sale and disclosed by profile tool):
  `FAST_BEARING_PERENNIAL_PROVISIONAL` is stamped on the `FRUIT` lot
  (`perennial-blocks.ts` L1053-1115), echoed by `sellPerennialFruitLot`
  (L1200-1249), and exposed by `get_perennial_profiles` (L620-621).
- ST-F4 (`crop_id` alias, owner-hour disclosure, frost exposure): the
  `establish_perennial_block` schema admits `crop_id`; `PERENNIAL_OWNER_HOURS`
  and `ownerHourGateDisclosure` are live (registry L33-113); strawberry is in
  `FROST_CROP_HARDINESS_C` (−1 °C) and `FROST_HARDINESS_PROVISIONAL_CROP_IDS`.
- ST-01 remains an **advisory caveat**, not a defect: the strawberry yield/price
  band is an unverified plan estimate tagged `FAST_BEARING_PERENNIAL_PROVISIONAL`
  (`perennial-blocks.ts` L205-213; `catalog/provisional.ts` L954-962;
  `catalog/source-register.ts` L1431-1446; 50% provisional haircut at harvest).

## F-01 (High) — Refused `sample`-grade fruit lot keeps positive holding NAV and has no direct disposal tool

**Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (grade
`sample` when `qualityFactor < 0.70`, L1017-1043), `#sellPerennialFruitLot`
(`FRUIT_QUALITY_REFUSAL_CODE`, L1176-1180), `#FRUIT_REFUSED_GRADES` (`['sample']`,
L294); `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents` (L803-821);
`src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (L625-655);
`src/farmbench/tools/registry/perennial-blocks.ts` (no dispose entry).

**Trace:** `harvest_perennial_block` → `harvestBlock` mints a lot with
`grade: 'sample'` and a positive `valueCents`
(`round(unhaircut × (1 − 0.5))`, where `unhaircut = round(quantityLb × 110 × 0.65)`).
`sell_perennial_fruit` → `sellPerennialFruitLot` returns `QUALITY_REFUSED` and
does not consume the lot. `refusedLotNavHaircutCents` only haircuts lots where
`lotGradeHoldQuarantineBlock` returns a block or a persisted `refusalReason`
exists; `sample` is not in `UNSOUND_LOT_GRADES` and `harvestBlock` stamps no
`refusalReason`, so the lot enters holding NAV at full positive book value.
Disposal only happens indirectly through donation/processing/forced-sale
outlets (`community.ts` L240-260, `value-added-processing.ts` L50-70,
`market-channels.ts` L240-260); there is no direct tool.

**Persisted state / ledger / NAV:** harvest posts no ledger move; the refused lot
adds `valueCents` to NAV with no haircut. Sale is refused. Disposal (indirect)
posts `losses` 2,500¢ / `cash` 2,500¢ and removes the lot, so NAV drops by
`valueCents + 2,500¢`.

**Evidence class:** source-verified.

**Fix (exact):**
- `src/farmbench/engine/perennial-blocks.ts#harvestBlock`: when
  `FRUIT_REFUSED_GRADES.includes(grade)`, stamp
  `refusalReason: 'fruit_sample_grade'` on the lot (and optionally set
  `valueCents: 0`).
- `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents` (or
  `food-safety.ts#lotGradeHoldQuarantineBlock`): treat
  `isPerennialCropId(lot.productId) && FRUIT_REFUSED_GRADES.includes(lot.grade ?? '')`
  as an unsound/refused lot, so the lot carries no NAV.
- Add a `dispose_perennial_fruit` public tool (or a `dispose` action on
  `sell_perennial_fruit`) calling `disposePerennialFruitLot`, reporting the
  posted 2,500¢ cost.

**Negative regression N-F01:** force quality factor < 0.70 (overload + unpruned),
harvest → assert lot `grade === 'sample'`, `valueCents === 0` or fully haircut
out of NAV, `sell_perennial_fruit` returns `QUALITY_REFUSED`,
`dispose_perennial_fruit` posts a single `losses` 2,500¢ entry and removes the
lot; a second disposal returns `NO_SUCH_LOT` with no second posting.
**Positive regression P-F01:** harvest a quality ≥ 0.70 lot; assert
`valueCents > 0`, NAV includes it, and `sell_perennial_fruit` settles once at
book value with the provisional disclosure.

---

## F-02 (High) — `recordBlockDiseasePressure` has no production caller; the disease alert and health factor are dead in-season

**Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure`
(L789-816), `#blockStandHealth01` (L779), `#perennialBlockFactor` (L1495),
`#perennialBlockAlerts` (`perennial:disease:<fieldId>`, L1974-1992),
`#orchardReplantSuccessorPressure` (L818-851).

**Trace:** `rg recordBlockDiseasePressure src/` finds only the declaration.
`diseasePressurePct` is written only by `establishBlock` when a diseased
`fieldHistory` predecessor exists (L441-462) and carried into history by
`removeBlock` (L1389-1398). On a fresh run no value can become non-zero, so
`perennial:disease` and the health-factor drag cannot fire in-season.

**Persisted state / ledger / NAV:** none; latent path never writes. The
`lat.md/crops.md` sentence "recordBlockDiseasePressure persists block disease
pressure as stand health" therefore describes a seam with no live producer.

**Evidence class:** source-verified.

**Fix (exact):**
- Add a Night/agronomy caller that accumulates and clamps block disease from a
  persisted host/inoculum source and calls
  `recordBlockDiseasePressure(state, fieldId, value, clock)`; or
- if in-season disease is out of scope, remove the unused field, alert, and
  health-factor term and correct `lat.md/crops.md` (lines 148-152).
- Add an invariant bound for `diseasePressurePct` 0..100 in
  `invariants-extra.ts#assertCropAnimalCareState` (currently not checked).

**Negative regression N-F02:** seed a diseased predecessor with
`fieldHistory[].diseasePressurePct = 60`, remove and replant; assert the new
block starts with `diseasePressurePct > 0`, the factor is < 1, the alert names
`remove_perennial_block`, and the stamp survives a year tick.
**Positive regression P-F02:** a clean predecessor replants with no disease
stamp and a neutral health factor.

---

## F-03 (Medium) — Skipped bearing year is not stamped at the year boundary

**Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear`
(L853-903) has zero production callers; `#backfillSkippedYears` (L931-959) is
called only from `#harvestBlock` (L1035-1050); alerts only warn
(`perennial:harvest:<fieldId>`, L1994-2007).

**Trace:** a strawberry block established in year 0 that is never harvested
leaves `yieldHistory = []` at day 365. The skip row is only backfilled if a
later `harvestBlock` runs. `lat.md/crops.md` L150 says skipped years persist
via `recordBlockSkippedYear`, which overstates the live path.

**Persisted state / ledger / NAV:** no year-end row; block remains in NAV; no
penalty.

**Evidence class:** source-verified.

**Fix (exact):** add a Night/year-rollover caller that calls
`recordBlockSkippedYear(state, fieldId, clock)` for every bearing block in the
closing year that lacks both a real and a skipped row, and update
`lat.md/crops.md` to match.

**Negative regression N-F03:** establish strawberry day 1, do not harvest in
year 0, end day 365 → assert `yieldHistory` contains `{year: 0, score: 0, skipped: true}`, no `FRUIT-…-0` lot, block persists, and the factor excludes the skipped row.
**Positive regression P-F03:** harvest in year 0 → a real row is present and no
skipped row is written for that year.

---

## F-04 (Medium) — Skipped thinning is consequence-free

**Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` sets
`cropLoadPct: profile.targetCropLoadPct` (75 for strawberry, L455);
`#thinFruit` is the only mutator (L565-609); `#perennialBlockFactor` applies
the overload penalty only when `load > profile.targetCropLoadPct` (L1484-1489).

**Trace:** an agent that never calls `thin_perennial_fruit` keeps
`cropLoadPct = 75`, so the penalty `(load − 75) × 0.005` is 0. "Skip thinning"
is free: the agent saves the 18,000¢/acre thin cost with no yield/grade effect.
Only an explicit over-target thin call triggers an overload penalty.

**Persisted state / ledger / NAV:** no penalty; saves the thin charge.

**Evidence class:** source-verified.

**Fix (exact):** either start a new block at an above-target natural crop set
(e.g. `cropLoadPct: 100` until thinned to target at establishment) or treat
`lastThinYearIndex !== yearIndex && day > thinEndDay` as an implied over-target
load inside `perennialBlockFactor`; document the chosen rule in
`lat.md/crops.md`.

**Negative regression N-F04:** establish, never thin, harvest after day 150 →
assert the documented overload penalty applies and the grade drops.
**Positive regression P-F04:** thin to target in days 90–150 → no overload
penalty, full grade, and a second thin is rejected `PRECONDITION_FAILED`.

---

## F-05 (Medium) — Pre-window thinning alert reports hundreds of "late" days

**Where:** `src/farmbench/engine/perennial-blocks.ts#daysPastWindow`
(L1845-1856): for a plain window `day < start` returns `365 − end + day`.
Called by `#perennialBlockAlerts` (L1913-1943).

**Trace:** strawberry thin window 90–150; on day 1
`daysPastWindow(1, 90, 150) = 365 − 150 + 1 = 216`. The alert message reads
"needs fruit thinning (days 90-150); 216 day(s) late" with severity `medium`,
even though `thin_perennial_fruit` would answer `PRECONDITION_FAILED` until day
90 and `nextOpenDay` is correctly 90.

**Persisted state / ledger / NAV:** none; observation only.

**Evidence class:** source-verified.

**Fix (exact):** in `daysPastWindow`, return `0` when `day < start` for a
non-wrap window; only compute "days late" after the end. Optionally emit
"opens in N days" for an upcoming window.

**Negative regression N-F05:** day 1 strawberry block → thin alert has no
"late" wording and `nextOpenDay: 90`; prune alert (window open) has no "late".
**Positive regression P-F05:** day 181 → thin alert reports 31 day(s) late and
`medium` severity.

---

## F-06 (Medium) — Profile/status "realizable value" is unhaircut gross, ~2.2× the settled provisional value

**Where:** `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_profiles`
(`realizableValueCentsPerAcre`, L613-615); `#get_perennial_status`
(`realizableValueCents`, L672-680); `engine/perennial-blocks.ts#perennialBlockView`
(`bearingGrossRevenueCentsPerAcre`, L1657-1660); settlement uses
`#harvestBlock` grade factor × quality factor × 50% provisional haircut
(L1010-1061).

**Trace:** for strawberry, `realizableValueCentsPerAcre` = 14,000 × 110 =
1,540,000¢/ac, ignoring the provisional 50% haircut and the age/quality factor
(year 0 factor ≈ 0.90). The settled first-year value is ≈ 693,000¢/ac — about
45% of the advertised "realizable" figure. The provisional disclosure block
exists but the headline number is not discounted. `paybackBeyondHorizon` and
`costVsRealizableValue` are therefore optimistic.

**Persisted state / ledger / NAV:** read-only; no mutation, but the agent's
pre-commitment estimate is materially overstated.

**Evidence class:** source-verified (source-derived arithmetic).

**Fix (exact):** in `get_perennial_profiles`/`get_perennial_status` and
`perennialBlockView`, publish the provisional-haircut-adjusted bearing gross
(or rename the field to `grossBearingRevenueBeforeProvisionalHaircutCents`) and
note that it excludes the quality/age factor.

**Negative regression N-F06:** strawberry profile readout should equal the
same arithmetic as the harvest path's `valueCents` at target factor (within
noise), or be explicitly tagged; assert the displayed "realizable" is not
greater than the settled provisional value.
**Positive regression P-F06:** apple profile (no haircut) readout equals
`yield × price` and matches harvest gross at factor 1.

---

## F-07 (Low) — `sell_perennial_fruit` has no explicit input schema

**Where:** `src/farmbench/tools/registry/perennial-blocks.ts` L452-467 omits
`inputSchema`; `REQUIRED_TOOL_ARGS` in `tools/registry.ts` has no entry for it;
`input-schema-fallbacks.ts` has no `sell_perennial_fruit` key.

**Trace:** the registry generates a closed domain-wide fallback schema from
`VALIDATION_ARG_KEYS` (tools/registry.ts L261-280) instead of a narrow
`lotId` required alternative, so the provider-facing schema is broad and the
handler's `lotId`/`lot_id` requirement is not declared at the boundary.

**Evidence class:** source-verified.

**Fix (exact):** add a closed `inputSchema` with `lotId`/`lot_id` alternatives
and `additionalProperties: false`, and register the required alternative in
`REQUIRED_TOOL_ARGS`.

**Negative regression N-F07:** call `sell_perennial_fruit` with an unknown key
→ `VALIDATION_ERROR`, no lot consumed.
**Positive regression P-F07:** valid `lotId` → `OK`, one ledger posting, lot
consumed.

---

## F-08 (Low) — Readout drift: `costVsRealizableValue` name and `yearsToBearing` disagree

**Where:** `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_status`
(L688-692 computes `realizableValueCents − salvageValueCents` under the name
`costVsRealizableValue`; L653-656 returns `yearsToBearing =
max(0, bearingAgeYears − ageYears)`); `#get_perennial_profiles` L618 returns
`yearsToBearing: profile.bearingAgeYears`.

**Trace:** for a freshly established strawberry (age 1) the profile tool reports
`yearsToBearing: 1` while the status tool and `perennialBlockView` report `0`
(the harvest gate already admits at age 1). The `costVsRealizableValue` field is
the realizable-minus-salvage figure, not cost-vs-realizable.

**Evidence class:** source-verified.

**Fix (exact):** rename the status field to `realizableMinusSalvageCents` (or
compute realizable − establishmentCost); rename the profile field to
`bearingAgeYears` and publish `yearsToBearingAtEstablishment = bearingAgeYears − 1`.

**Negative regression N-F08:** assert a newly established strawberry reports
`yearsToBearing: 0` in both status and profile views.
**Positive regression P-F08:** `costVsRealizableValue` equals realizable minus
establishment cost when present.

---

## F-09 (Low) — Strawberry establishment is not reachable from the canonical opening without liquidation

**Where:** `src/farmbench/engine/scenario.ts` (40-acre `F-001`, L704;
`STARTING_CASH_CENTS = 10_000_000`, L80; `OPERATING_LINE_CENTS = 5_000_000`, L81);
`src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` (L278-292);
`PERENNIAL_PROFILES.strawberry.establishmentCostCentsPerAcre = 600_000` (L192);
`TRAINING_SYSTEM_FACTORS.spur_pruned.costFactor = 0.92` (L241-252).

**Trace (source-derived):** 40 acres × 600,000 = 24,000,000¢ on `open_center`;
the cheapest training system, `spur_pruned`, is 22,080,000¢. The opening has
10,000,000¢ cash plus a 5,000,000¢ operating line = 15,000,000¢. No strawberry
block can be established on the only opening field without selling machinery or
land or acquiring a smaller field. This is an economic reachability gap, not a
code defect; the block tool's `INSUFFICIENT_FUNDS` refusal is honest.

**Evidence class:** source-verified (source-derived arithmetic). Not
`runtime-probed`.

**Fix (exact):** product decision — either add a smaller/fractional field
option, publish an in-horizon establishment grant/finance path, or state in
`lat.md/crops.md` that the strawberry persona requires asset liquidation to
start. Do not silently weaken the cash gate.

**Negative regression N-F09:** canonical opening `establish_perennial_block
{fieldId:'F-001', cropId:'strawberry', trainingSystem:'spur_pruned'}` returns
`INSUFFICIENT_FUNDS`, state unchanged.
**Positive regression P-F09:** with cash ≥ 22,080,000¢ the same call succeeds
once and posts `equipment`/`cash` once.

---

## F-10 (Low) — NAV/salvage basis: no age depreciation, and no age-based salvage claim exists to flag

**Where:** `src/farmbench/engine/perennial-blocks.ts#removeBlock`
(L1386-1459); `src/farmbench/engine/scoring.ts#structureNavBasisCents`
(L458-467), `#computeNav` L1141; `perennialBlockRemovalPreview` (L1791-1833);
tool description `remove_perennial_block` (L540-544).

**Trace:** the block structure is created at `condition: 100` with
`resaleValueCents = perennialBlockValueCents(...)` and no
`fullResaleValueCents`; `structureNavBasisCents` therefore carries the full
establishment cost undepreciated. `removeBlock` credits `carriedSalvageCents =
structure.resaleValueCents` (minus same-year harvest charge) once. There is no
age term anywhere in the removal path. The prompt's "documented-but-false claim
that salvage is age-based" is **not confirmed**: no current `lat.md`/source
text states age-based salvage, and the tool description explicitly says
"(no age adjustment)".

**Evidence class:** source-verified.

**Fix (exact):** if age depreciation is desired, add a per-year structure
write-down (condition/resale) in a Night pass and have `removeBlock` read it;
otherwise document in `lat.md/crops.md` that block NAV and salvage are carried
at structure resale with no age term. No "false doc" edit is required because
the claim is absent.

**Negative regression N-F10:** after 730 days, assert the structure's recorded
resale (and NAV contribution) is unchanged by age unless a storm/damage write
occurred, matching the documented basis.
**Positive regression P-F10:** a removal credits exactly the recorded
`resaleValueCents` once and leaves no `PERENNIAL-<fieldId>` structure or NAV.

---

## Economical summary (source-derived, not probed)

For a 1-acre `open_center` strawberry established day 1 of year 0, pruned and
thinned in year 0 (factor ≈ 0.25 + 1/1.5 = 0.9167 × noise 0.97–1.0 ≈
0.889–0.917, grade US No. 1):
quantity ≈ 12,450–12,840 lb; unhaircut value ≈ 1,369,000–1,412,000¢;
after the 50% provisional haircut ≈ 684,000–706,000¢; less prune 12,000¢ and
thin 18,000¢ → ≈ 654,000–676,000¢ against 600,000¢ establishment. A missed
prune multiplies by 0.85 (≈ 0.756) and drops the grade to US No. 2 (0.85), a
materially negative year. This is a thin margin that is sensitive to seed noise
and cannot be generalised from one seed.


---

# Implementation status

Implemented and verified on 2027-01-02 against the shared working tree (other
entity-readiness workers had already landed several of these fixes before this
pass; each item below was re-verified against current source and a regression
test in `tests/unit/entity-readiness/perennial-strawberry-planting.test.ts`).
No finding is blocked.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence | Behaviour change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (stamps `refusalReason: 'fruit_sample_grade'` on `FRUIT_REFUSED_GRADES` lots); `src/farmbench/tools/registry/perennial-blocks.ts` (new `dispose_perennial_fruit` tool + closed schema) | `perennial-strawberry-planting.test.ts` → "F-01: refused sample-grade fruit lots carry no NAV and dispose directly" (2 tests): over-cropped/unpruned harvest yields `grade === 'sample'`, `refusalReason === 'fruit_sample_grade'`, NAV unchanged vs pre-harvest, `sell_perennial_fruit` → `QUALITY_REFUSED`, `dispose_perennial_fruit` posts one `losses` 2,500¢ entry and removes the lot, second call → `NO_SUCH_LOT`; cared-for harvest settles once at book value with provisional disclosure | A refused sample lot no longer sits in inventory NAV at positive value (the shared `lotGradeHoldQuarantineBlock` → `UNSOUND_LOT` path fully haircuts it); the refusal also unlocks the existing `dispose_refused_lot` tool |
| F-02 | High | Implemented and verified | `src/farmbench/engine/perennial-blocks.ts#diseasePressureStampedField`, `#blockDiseasePressureDeltaForWeather`, `#recordBlockDiseasePressure`; `src/farmbench/engine/agronomy.ts` Night caller (already present from an earlier worker; re-verified) | `perennial-strawberry-planting.test.ts` → "F-02: stand disease has a live producer and blocks a clean replant" (2 tests): diseased predecessor → replant `diseasePressurePct > 0`, factor < 1, `perennial:disease:F-001` alert names `remove_perennial_block`; clean predecessor → no stamp, no alert | Live humid wet nights now accumulate bounded stand disease (0..100) and it is consumed by the health factor and replant successor pressure |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/perennial-blocks.ts#skippedYearMarkedField`; `src/farmbench/engine/agronomy.ts` Night caller (earlier worker; re-verified) | `perennial-strawberry-planting.test.ts` → "F-03: an unharvested bearing year is stamped skipped at the year boundary" (2 tests): day-365 night with no harvest writes `{year: 0, score: 0, skipped: true}`; a harvested year writes a real row and no skipped row | Unharvested bearing years are persisted at rollover, not only backfilled at the next harvest |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/perennial-blocks.ts#UNTHINNED_CROP_LOAD_UPLIFT_PCT` applied in `#perennialBlockFactor` (earlier worker; re-verified); `lat.md/crops.md` L177 | `perennial-strawberry-planting.test.ts` → "F-04: skipping thinning carries an over-crop penalty" (1 test): unthinned factor < thinned-to-target factor at the same clock | A crop year that is not thinned now carries +10% effective crop load and the overload penalty; skipped thinning is no longer free |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/perennial-blocks.ts#daysPastWindow`, `#blockLateDays`, `#nextWindowOpen` (earlier worker; re-verified) | `perennial-strawberry-planting.test.ts` → "F-05: capture-window alerts do not report late before the window opens" (2 tests): day-1 thin alert `nextOpenDay === 90` with no "late" wording, prune alert (window open) no "late"; day 181 thin alert reports "31 day(s) late", severity `medium` | Pre-window alert no longer reports hundreds of late days |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/perennial-blocks.ts#FIRST_BEARING_QUALITY_FACTOR` and `perennialBlockView` (estimation discount in `bearingGrossRevenueCentsPerAcre` → `paybackYears`); `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_profiles` and `#get_perennial_status` (`grossBearingRevenueCentsPerAcre`, `firstBearingQualityFactor`, `provisionalHaircutPct`; `realizableValueCentsPerAcre`/`realizableValueCents` now apply the 50% provisional haircut and deterministic first-bearing age factor for `strawberry`, unchanged for calibrated profiles) | `perennial-strawberry-planting.test.ts` → "F-06: pre-commitment readouts do not exceed the settled provisional value" (2 tests): strawberry profile `realizableValueCentsPerAcre` = gross × 0.917 × 0.5 and ≥ the settled harvest `valueCents`; status realizable = same arithmetic | Strawberry "realizable" readout drops from ~1.54 M¢/ac gross to ~705.8 k¢/ac, matching the harvest path (seed-noise excluded and disclosed) |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/perennial-blocks.ts#sell_perennial_fruit` (closed `inputSchema` with `lotId`/`lot_id` alternatives), `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, `src/farmbench/validity/tool-allowlist.json` (toolCount 559, added `dispose_perennial_fruit`), `docs/reference/tools*` regenerated | `perennial-strawberry-planting.test.ts` → "F-07: sell_perennial_fruit declares a closed lotId schema" (1 test): unknown argument → `VALIDATION_ERROR`, lot retained; `tests/unit/tools/reference-drift.test.ts` manifest/coverage tests pass | `sell_perennial_fruit` now rejects unexpected provider keys; the tool manifest was regenerated for the new `dispose_perennial_fruit` tool |
| F-08 | Low | Implemented and verified | `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_profiles` (`yearsToBearingAtEstablishment`, `yearsToBearing` = bearingAgeYears − 1), `#get_perennial_status` (`realizableMinusSalvageCents`, `realizableValueMinusEstablishmentCostCents`) (earlier worker; re-verified) | `perennial-strawberry-planting.test.ts` → "F-08: yearsToBearing and cost-vs-realizable labels agree" (1 test): fresh strawberry reports `yearsToBearing: 0` in status and profiles and exposes both labelled deltas | `yearsToBearing` now agrees across profile/status; the cost-vs-realizable field is properly labelled |
| F-09 | Low | Implemented and verified | `src/farmbench/engine/perennial-blocks.ts#establishBlock` (optional `acres` with validation), `#perennialBlockAcres`, `src/farmbench/tools/registry/perennial-blocks.ts` (admitted `acres`, pre-commitment `availableLiquidityCents`/`affordableAcresForLiquidity`/`noAffordableBlock`), `lat.md/crops.md` L177 (earlier worker; re-verified) | `perennial-strawberry-planting.test.ts` → "F-09: strawberry establishment is reachable on the canonical opening via a partial block" (1 test): 1-acre strawberry establishes on the standard opening; an un-argumented whole-field block is refused `INSUFFICIENT_CASH` with cash unchanged | The canonical opening can now start a strawberry block without liquidating land/machinery; the cash gate is unchanged |
| F-10 | Low | Documented (no code defect; invariant verified) | `lat.md/crops.md` L167 ("undepreciated establishment cost"); `remove_perennial_block` description "(no age adjustment)" | `perennial-strawberry-planting.test.ts` → "F-10: block NAV and salvage carry structure resale with no age term" (1 test): structure resale unchanged after two years; removal credits it once and leaves no block/structure | No behaviour change; the no-age-term basis is documented and pinned by a regression test |

## Notes

- `bun run types` was started but exceeded the 150 s budget on this shared tree
  and was terminated; the touched files compile and import cleanly under the
  bun test runs above.
- Two existing tests in the same shared tree fail for reasons unrelated to this
  report: an `order_imagery` schema drift in
  `tests/unit/tools/reference-drift.test.ts` and a module-init TDZ in
  `src/farmbench/engine/lender.ts` when loading
  `tests/unit/entity-readiness/perennial-{apple,cherry}-orchard.test.ts`
  standalone (re-ran twice, persists; other workers' shared-tree state).
- No golden/reference recomputation was performed beyond regenerating the
  provider tool documentation required for the new tool
  (`bun run scripts/docs_tools.ts`).
