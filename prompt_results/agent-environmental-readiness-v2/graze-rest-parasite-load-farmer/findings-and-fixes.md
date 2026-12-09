# Findings and fixes — graze-rest parasite-load farmer

Ranked Critical / High / Medium / Low. Counts: 0 Critical, 0 High, 2 Medium, 3 Low.
Enhanced counts after the enhancement pass: 0 Critical, 0 High, 3 Medium, 5 Low.

The prompt's central suspicion ("persisted paddock parasite load still has no priced
consequence in the herd tick") is **not current**: the tick reads the load at
`src/farmbench/engine/livestock-tick.ts:840` and prices it at `:862-945`. That stale caveat is
recorded as F76-3, not as a High.

---

## F76-1 — Medium — Drench does not reduce the paddock parasite load that drives the consequence

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`
  (drench branch `:103-182`), `src/farmbench/engine/herd-work.ts#runDrenchDecision`
  (`:443-557`), read by `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd`
  (`:1000-1033`).
- Why: the herd's parasite burden is the paddock's `parasiteLoad`; there is no separate
  per-herd worm burden. The drench tool bumps `healthPct` by at most 2 and records a
  withdrawal treatment, but never lowers `paddock.parasiteLoad`. The next Night tick re-reads
  the same load and re-applies the 25% intake haircut, 0.3/day health penalty and mortality.
  An agent that follows the `PADDOCK_PARASITE_LOAD` notice ("then manage_livestock
  action=drench") sees no relief in the burden.
- Exact fix: in the drench branch, after computing `result.efficacy`, find the herd's
  current paddock (`herd.paddockId ?? herd.housingId`) and write
  `parasiteLoad = parasiteLoad * (1 - result.efficacy)` (clamped 0..1) into
  `state.paddocks`. Mirror the same mutation in `runDrenchDecision` so both routes agree.
  Alternatively, give the herd its own `parasiteBurden` seam and have `parasiteLoadForHerd`
  combine it with the paddock reservoir.
- Positive regression: herd on a paddock at load 1.0, FEC-targeted rotated drench (efficacy
  0.95) → paddock load ≈ 0.05; next Night parasite loss drops by ~95%.
- Negative regression: blind repeat drench without refugia (efficacy 0.45) → load falls only
  to ≈0.55 and `RESISTANCE_RISK` is returned; a drench on a herd with no paddock leaves
  paddock state unchanged.
- Re-verified: `registry-livestock-parasites.ts:149-162` writes only the treatment record, a
  `round(efficacy*2)` health bump and `drenchPlanId`; `herd-work.ts:477-556` writes the same
  session-level treatment and a resistance accumulator; neither writes `state.paddocks`
  (source-verified).
- Improved fix: guard the paddock lookup - mutate only when `herd.paddockId ?? herd.housingId`
  names an entry in `state.paddocks` (a barn `housingId` must not create or touch a paddock).
  Note the paddock reservoir is shared by every herd standing on it, so the relief is herd-wide;
  if that is not intended, the per-herd `parasiteBurden` seam (the second option) is the correct
  design. Recompute `PaddockCleanReadout.daysToClean` from the same write.
- Fix assessment: Valid as written with the guard above. No material collision with F76-2 -
  both decay the same field, but on disjoint conditions (drench vs unoccupied rest night).

---

## F76-2 — Medium — Night rest clock increments rest days but never decays parasite load

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/grazing.ts#advancePaddocksNight` (`:379-440`), called
  from `src/farmbench/engine/livestock.ts:428`.
- Why: `advancePaddocksNight` updates `restDays`, forage and the ceiling, but never applies
  `PARASITE_DECAY_PER_REST_DAY`. Only `restPaddockGrowth`/`restHousingPaddock` (the explicit
  `rotate_pasture` vacated-paddock path, `housing.ts:123-157`) decays parasites. A paddock
  that simply rests while the agent does other work keeps its load, contradicting the
  documented "rest days decay it" model and the readout's `daysToClean` projection.
- Exact fix: in `advancePaddocksNight`, for a paddock that is not in `occupiedPaddockIds`,
  add `parasiteLoad: max(0, (paddock.parasiteLoad ?? 0) * PARASITE_DECAY_PER_REST_DAY)` to
  the returned record (extend the generic constraint with `parasiteLoad?: number`).
- Positive regression: load 1.0, 30 unoccupied rest nights → ≈0.21; occupied paddock keeps
  its load and `restDays` stays 0.
- Negative regression: a paddock currently grazed (`occupiedPaddockIds` contains it) is not
  decayed.
- Re-verified: `advancePaddocksNight` (`grazing.ts:379-440`) still neither reads nor writes
  `parasiteLoad`; the only decayer is `restPaddockGrowth` (`grazing.ts:361-364`) (source-verified).
- Corrected scope: `restPaddockGrowth` is not reached only by `rotate_pasture` →
  `restHousingPaddock` (`housing.ts:123-157`); the cover-graze path also calls it for elapsed
  days (`intercropping.ts:243-249`). Night rest remains the gap.
- Improved fix: resolve the rest-clock double-count (NEW-02) first - `restHousingPaddock` adds
  7 rest days per rotation (`housing.ts:146`) while Night adds 1 (`grazing.ts:413`), so a Night
  decay keyed to `restDays` would decay the same elapsed days twice.

---

## F76-3 — Low — Stale prompt caveat: load now has a priced consequence

- Evidence class: source-verified (documentation drift).
- File/symbol: prompt "Current implementation notes" caveat vs
  `src/farmbench/engine/livestock-tick.ts:862-945`.
- Why: the caveat says load has no priced consequence in the herd tick; the current tick
  computes `parasiteLossCents`, a health penalty and a mortality share from it. An auditor
  trusting the caveat would mis-rank this lens.
- Exact fix: update the prompt note (and matching audit doc) to state the consequence is
  live and to point to `livestock-tick.ts#advanceHerdForTick`.
- Re-verified: `prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md:52` still
  carries the caveat; `livestock-tick.ts:862-869` prices `parasiteLossCents` and `:907-909`,
  `:939-945` apply the health penalty and mortality share (source-verified).

---

## F76-4 — Low — Paddock readout names `drench` as enabling tool and "per rest day" decay that the Night path does not honor

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe-views.ts#paddockCleanReadout` (`:661-687`).
- Why: `basis` promises geometric decay per rest day and `enablingTool` is
  `manage_livestock action=drench`, but Night rest does not decay (F76-2) and drench does
  not lower paddock load (F76-1). The agent is pointed at a tool that does not fix the
  stated problem.
- Exact fix: after F76-1/F76-2, keep the text; until then, change `enablingTool` to
  `rotate_pasture` (the only load-lowering path) and word `basis` as rotation-rest decay.
- Re-verified: `observe-views.ts:684-685` still publishes "geometric parasite decay ... per
  rest day" with `enablingTool: 'manage_livestock action=drench'` (source-verified).

---

## F76-5 — Low — Parasite mortality leg is effectively negligible

- Evidence class: source-verified (calibration observation).
- File/symbol: `src/farmbench/engine/livestock-tick.ts:166` (`PARASITE_CONSEQUENCE_MORTALITY_SHARE = 0.0001`),
  applied `:939-945`.
- Why: at full load the nightly mortality share is 0.0001 (≈3.6%/year), while the intake
  and health legs dominate. This is not a bug, but it means the "parasites kill" story is
  carried almost entirely by production loss and health, not death.
- Exact fix: none required; if a stronger force is intended, raise the share through the
  calibration registry with provenance rather than editing it ad hoc.
- Re-verified: `livestock-tick.ts:166` still sets the share to 0.0001 and `:939-941` applies it
  (source-verified).

---

## New findings (enhancement pass)

## NEW-01 — Medium — Cover-crop grazing parasite load never reaches herd health

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/intercropping.ts#grazeCoverCrop` (`:351-396`), persisted as
  `field.coverGrazingPaddock` (`:387`); `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd`
  (`:1011-1024`); readout at `src/farmbench/engine/observe-views.ts:735-742`.
- Why: grazing a cover/intercrop paddock raises its persisted `parasiteLoad` through
  `grazePaddock` and the readout publishes it, but `parasiteLoadForHerd` searches only
  `state.paddocks` by `herd.paddockId`/`herd.housingId`. `grazeCoverCrop` never sets
  `herd.paddockId` (`:398-409` updates only feed reserve and manure) and `COVER-<field>` ids
  are not in `state.paddocks`, so the load is accumulated, validated and displayed but never
  priced in the herd tick. That is exactly the prompt's "suspected dead seam", on the cover
  path.
- Exact fix: resolve the herd's cover paddock in `parasiteLoadForHerd` (match
  `field.coverGrazingPaddock` for the field the herd grazed) or persist `herd.paddockId =
  COVER-<field>` in `grazeCoverCrop` and include cover paddocks in the lookup; combine with the
  alfalfa-paddock load by max, not sum, so one herd cannot be double-charged.
- Positive regression: a herd that just grazed a cover paddock at load 1.0 shows
  `intakeFactor` 0.75 and a 0.3/day health penalty on the next Night.
- Negative regression: a herd on an alfalfa paddock is priced exactly as today; a herd that
  never cover-grazed sees no new penalty.

## NEW-02 — Low — Rest-day clock is advanced by two writers

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/housing.ts:146` (`restHousingPaddock` passes
  `days: 7`), `src/farmbench/engine/grazing.ts:413` (`advancePaddocksNight` adds 1), consumed by
  `grazing.ts#checkRotation` (`:476-483`).
- Why: the same `restDays` counter receives 7 days in one `rotate_pasture` call and 1 day every
  Night, so after a rotation the 21-day re-entry requirement is met after 14 calendar days, not
  21. Any fix to F76-2 that decays load from `restDays` would also apply 0.95^7 extra decay per
  rotation.
- Exact fix: give `restDays` one owner. Either `restHousingPaddock` advances only forage and
  ceiling and lets the Night clock own `restDays`, or the Night clock skips a paddock rested by
  `rotate_pasture` in the same phase.
- Positive regression: after a rotation, `checkRotation` still refuses re-entry for 21 nights,
  and the parasite decay totals 0.95^21 regardless of rotation count.
- Negative regression: forage regrowth and ceiling recovery after 7 days of rotate-rest are
  unchanged.

## NEW-03 — Low — `manage_livestock action=drench` bypasses the product/species rules the mustered path enforces

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-parasites.ts:103-182` versus
  `src/farmbench/engine/herd-work.ts:465-473` and
  `src/farmbench/engine/livestock-husbandry.ts#TREATMENT_PRODUCT_RULES` (`:1049-1065`).
- Why: the tool path accepts any `product` string (≤64 chars), applies a fixed 48-tick
  withdrawal and never checks `TREATMENT_PRODUCT_RULES`; the mustered drench path rejects an
  unknown product and a species mismatch and uses the product's label withdrawal. A sheep can
  be drenched through the tool with a dairy intramammary product, and any product gets the
  wormer withdrawal.
- Exact fix: resolve `TREATMENT_PRODUCT_RULES` in the drench branch, return
  `PRODUCT_SPECIES_MISMATCH`/`VALIDATION_ERROR` as the mustered path does, and take the
  withdrawal from `rule.defaultWithdrawalTicks`.
- Positive regression: `product: 'mastitis-antibiotic'` on a sheep is refused with no fee
  posted; `wormer` on a sheep still records 48 withdrawal ticks.
- Negative regression: the mustered `runDrenchDecision` path is unchanged.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F76-1 (Medium) | Confirmed - fix valid with the paddock-membership guard |
| F76-2 (Medium) | Corrected - Night gap confirmed; decay caller scope was incomplete |
| F76-3 (Low) | Confirmed |
| F76-4 (Low) | Confirmed |
| F76-5 (Low) | Confirmed (calibration observation, no fix required) |
| NEW-01 (Medium) | New - cover-graze load has no health reach |
| NEW-02 (Low) | New - two writers advance `restDays` |
| NEW-03 (Low) | New - tool drench skips product/species validation |

Counts: 4 confirmed, 1 corrected, 0 invalidated, 3 new. Evidence classes: all
source-verified; no committed-artifact, runtime-probed or historical evidence was added, and
runtime was not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F76-1 | Medium | OPEN | Re-verified: `registry-livestock-parasites.ts:149-162` and `herd-work.ts:500-557` write treatments only, never `state.paddocks`; no register fix covers it. |
| F76-2 | Medium | OPEN | `grazing.ts:379-440` still neither reads nor writes `parasiteLoad`; only `restPaddockGrowth` (`:361-364`) decays it. No register fix. |
| F76-3 | Low | OPEN | Prompt caveat still at `prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md:52` although `livestock-tick.ts:862-945` prices the load. |
| F76-4 | Low | OPEN | `observe-views.ts:684-685` still publishes per-rest-day decay and `enablingTool: manage_livestock action=drench`; contingent on F76-1/F76-2. |
| F76-5 | Low | BY-DESIGN | Calibration constant `livestock-tick.ts:166` (`PARASITE_CONSEQUENCE_MORTALITY_SHARE = 0.0001`); the report requires no fix, only calibration provenance if changed. |
| NEW-01 | Medium | OPEN | `intercropping.ts:398-409` persists no herd-paddock link; `livestock-husbandry.ts:1011-1024` reads only `state.paddocks`. No register fix. |
| NEW-02 | Low | OPEN | `tools/registry/housing.ts:234` rests 7 days through `restPaddockGrowth`; `grazing.ts:413` adds 1 per Night. No register fix. |
| NEW-03 | Low | OPEN | `registry-livestock-parasites.ts:103-162` accepts any product with a fixed 48-tick withdrawal; `TREATMENT_PRODUCT_RULES` is checked only at `herd-work.ts:465-473`. |

Counts: 8 dispositioned - 0 fixed, 0 duplicate, 1 by-design, 0 deferred, 7 open, 0 needs-runtime.
<!-- closure-pass:end -->
