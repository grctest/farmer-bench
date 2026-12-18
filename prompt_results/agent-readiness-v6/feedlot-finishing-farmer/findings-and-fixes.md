# Findings and fixes — feedlot finishing farmer (source-verified re-audit)

Severity ranking: **Critical** (core-loop blocker, state corruption, harness crash, or money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, or major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

All current findings are **source-verified** (or source-derived arithmetic). No runtime probe, test, or live-model call was performed.

## Severity summary

| ID | Severity | Title | Status |
|---|---|---|---|
| FL-05 | **Critical** | Restocked feeder batch inherits stale heavy `avgWeightKg` → weight-based money mint | New, source-verified |
| FL-01 | Medium | Finishing ration phase-penalized on cow-calf age curve until day 365 | Still open (historical lead, re-confirmed) |
| FL-02 | Medium | Caller `transitionDays` suppresses the ration-switch penalty stamp | Still open (historical lead, re-confirmed) |
| FL-03 | Low | FCR readouts disagree with the Night tick | Still open (historical lead, re-confirmed) |
| FL-04 | Low | Feedlot wean-age/premium entries remain latent | Still open (historical lead, re-confirmed) |

No High findings: every advertised feedlot capability has a live handler; the two economically material defects are FL-05 (mint) and FL-01 (gain haircut).

---

## FL-05 — Critical (new): restocked feeders inherit stale heavy average weight

**Finding.** In `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, the existing-herd restock branch (`:2153-2196`) adds the new head, starter reserve and `valueCents`, but updates `avgWeightKg` only when `herd.avgWeightKg === undefined` (`:2179-2182`):

```
...(purchaseWeightKg === undefined || herd.avgWeightKg !== undefined
  ? {}
  : { avgWeightKg: purchaseWeightKg }),
```

For feedlot, the first purchase stamps `avgWeightKg = FEEDLOT_PURCHASE_WEIGHT_KG = 380` (`:2231-2233`) and the Night tick grows it (`livestock-tick.ts#finalizeHerdTick:560-563`). A later restock of 380 kg feeders onto a herd now at, say, 650 kg leaves `avgWeightKg` at 650 while `head` increases. Live sale pricing reads `herd.avgWeightKg` (`registry-livestock.ts#liveSaleListedPriceCentsPerHead:2531-2545` → `#defaultCullPriceCentsPerHead`, feedlot 463 c/kg), so the freshly bought light feeders are sold at the heavy weight with **no feed conversion**. `livestockSaleBookValueEntries` posts the excess as cash, raising NAV — a money mint. `removeHeadAndValue` still conserves *book* value (`livestock-value.ts:203-208,233-241`), so invariants pass and the defect is invisible to the night gate. Reachable within the feedlot cap (60 head).

**Exact fix.** In `registry-livestock-sales.ts#buyLivestock`, replace the `:2179-2182` conditional for the feedlot/existing-herd path with a head-weighted blend using persisted truth:

```ts
...(purchaseWeightKg === undefined
  ? {}
  : {
      avgWeightKg:
        herd.avgWeightKg === undefined
          ? purchaseWeightKg
          : Math.round(
              ((herd.head * herd.avgWeightKg + head * purchaseWeightKg) /
                (herd.head + head)) * 100,
            ) / 100,
    }),
```

and, if per-head ids are tracked, call `ensureIndividuals`/stamp the new animals' `weightKg = purchaseWeightKg` so a scoped sale (`rawIds`) prices the new light head at their own weight rather than the blended herd average. Add a dedicated invariant/assertion that a restock never raises `avgWeightKg` above the pre-purchase average when `purchaseWeightKg < herd.avgWeightKg` (guard in `src/farmbench/engine/state/invariants-livestock.ts`). Do **not** change `FEEDLOT_PURCHASE_WEIGHT_KG` or `valueCents` accounting.

**Positive regression scenario.** Buy 30 feedlot head on day 1; feed a complete ration until `avgWeightKg = 650`; buy 30 more on day 180; assert the merged `avgWeightKg` is 515 kg (`(30·650 + 30·380)/60`), `head = 60`, `valueCents = Σ purchase cost`, and a 30-head live sale realizes the state-derived price at 515 kg/head (not 650). `assertStateInvariants` passes at night close.

**Negative regression scenario.** Buy 30 head, grow to 650 kg, buy 30 more, then immediately sell all 60: verify realized cash does **not** exceed the catalog-derived price for a 515 kg average (plus published welfare/procedure/commission factors); a caller-supplied `priceCentsPerHead` remains ignored. Also assert a restock with `purchaseWeightKg < herd.avgWeightKg` can never increase the herd's average weight.

---

## FL-01 — Medium (still open): finishing ration phase-penalized on cow-calf age curve

**Finding.** `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline:337-354` applies the cattle phase check to `feedlot` using `cattlePhaseForAgeDays(herd.daysSinceBirth)` (`src/farmbench/engine/livestock-ration.ts:135-142`), whose cut-offs are 90/365 days (cow-calf). A feeder bought at 180 days of age is classified `grower` until its day-age passes 365 — i.e. ~185 days of a 365-day season. A correct finishing ration declared `phase: 'finisher'` gets `cattlePhaseGainFactor('finisher','grower') = 0.8` (`livestock-ration.ts:144-152`), multiplying Night gain by 0.8 (`livestock-husbandry.ts:349`; `livestock-tick.ts:553-559`). The feed handler mirrors this at `registry-livestock.ts:829-841`. Feedlot has a single complete ration (`cattle-grain + hay`, `livestock-ration.ts:68-72`) and no phase-specific SKUs, so the cow-calf phase curve is inapplicable. An agent can avoid the haircut only by mislabelling the phase `grower` or omitting `phase` — material agent friction and a misleading notice.

**Exact fix.** In `livestock-husbandry.ts:337-354`, exclude `feedlot` from the cattle-phase block (keep it for `beef_cow_calf`/`dairy_cow`), or introduce a dedicated `feedlotPhaseForAgeDays(daysOnFeed)` keyed to `SPECIES_GROWTH_CURVES.feedlot.daysToMarket (180)` so a finishing ration is phase-correct from placement. Mirror the change in `registry-livestock.ts:829-841` (`expectedCattlePhase` must be `undefined` for feedlot when no dedicated curve is used). Update the `lat.md/livestock-systems.md#Nutrition and growth` prose that presents the shared cattle phase as universal if a dedicated curve is added.

**Positive regression scenario.** Feedlot bought at age 180, fed `phase: 'finisher'` with a complete cattle-grain+hay ration on day 1: Night `gainMultiplier` has no 0.8 factor and no `cattle phase missed` notice; gain reaches the published 1.5 kg/head/day ceiling at mid-growth.

**Negative regression scenario.** A `beef_cow_calf` herd fed a phase that mismatches `cattlePhaseForAgeDays` still gets the 0.8/0.6 factor and the `cattle phase missed ... growth checked at night` notice; a non-cattle species is unaffected.

---

## FL-02 — Medium (still open): caller `transitionDays` suppresses the switch penalty

**Finding.** `registry-livestock.ts:689-696` reads caller `transitionDays` and computes `abrupt = rationChanged && transitionDays < 7`. The persisted `lastRationChangeYearIndex`/`Day` stamps — the only input to `rationSwitchPenalty` (`livestock-ration.ts#rationSwitchPenalty:444-456`, called at `livestock-husbandry.ts:355-370` and `observe-alerts.ts:4096-4114`) — are written **only when `abrupt` is true** (`registry-livestock.ts:983-988`). Pass `transitionDays: 7` (or any ≥7) on a ration change that happens in a single tool call: no stamp, no acidosis hazard, and no 7-day 0.6/day health penalty. The documented "switch loss across the documented transition days" (`lat.md/livestock-systems.md#Nutrition and growth`; prompt stage 3) is therefore caller-suppressible. This is a caller-authority/trust-boundary defect on a health/compliance mechanic.

**Exact fix.** In `registry-livestock.ts:689-696` and `:983-988`: always stamp `lastRationChangeYearIndex`/`Day` whenever `rationChanged` is true (independent of `transitionDays`), and move `transitionDays` into `ignoredArgs` (echo it as an unmodelled gradual-transition request) unless a real staged-transition seam is implemented over elapsed days. Derive both the immediate acidosis hazard and the nightly penalty from the persisted stamp plus elapsed ordinals only. If gradual transitions are to be honoured, require distinct feed calls on consecutive days with the same target ration before treating the change as gradual; a single-call "7-day transition" must be refused or stamped as abrupt.

**Positive regression scenario.** A material ration change in one call (regardless of caller `transitionDays`) stamps `lastRationChange*`; for the next 7 days `rationSwitchPenalty.active === true`, nightly health penalty 0.6/day, and the observation card shows `daysLeft` counting down; on day 7 the penalty clears.

**Negative regression scenario.** A caller sends `transitionDays: 30` on an instant swap: the call either refuses with a clear code or stamps the change as abrupt — it must not suppress the penalty. A genuinely staged 7-day transition across real ticks clears correctly once (no double penalty, no double stamp).

---

## FL-03 — Low (still open): FCR readouts disagree with the Night tick

**Finding.** The Night tick uses `calibratedFeedConversionRatio(speciesId)` (`livestock-tick.ts:1525-1529`), which is `6.0` for feedlot (`calibrated-livestock.ts# SPECIES_LIFECYCLE_BASELINES.beef_feedlot:85-90`). `cohortStatus` reports that same value (`livestock-health.ts:396-398`). But `manage_livestock action=growth_curve|age_class` uses `speciesStageReport` (`livestock-growth.ts#speciesStageReport:369-400`), which reports `feedConversionAtWeight(speciesId, weightKg) = 6·(0.8+share·0.4)` = 6.2 at 380 kg → 7.2 at 650 kg (`livestock-growth.ts#feedConversionAtWeight:220-231`), and `registry-livestock-depth.ts:643` does the same. Two agent-facing readouts disagree with each other and one disagrees with the settlement authority; a "finishing forecast" built from `growth_curve` misstates feed need by up to 20%.

**Exact fix.** In `livestock-growth.ts#speciesStageReport:396-397` and `registry-livestock-depth.ts:643`, report `calibratedFeedConversionRatio(speciesId)` as the settlement-authoritative `feedConversionRatio`, and expose the weight-varying curve separately under an advisory field with an `ObservationBasis` of `advisory-projection` (e.g. `advisoryFcrAtWeight`). Align the `lat.md/livestock-systems.md#Nutrition and growth` sentence so it no longer implies every readout uses the calibrated ratio unless the advisory field is also documented.

**Positive regression scenario.** For a feedlot herd at 380 kg, `growth_curve` and `cohort/batch_status` both report `feedConversionRatio = 6`, matching the Night tick's per-head gain; the advisory curve remains visible as a labelled estimate.

**Negative regression scenario.** An uncalibrated species (no baseline) still gets a finite, labelled `feedConversionAtWeight` readout instead of `Infinity`/`0`, and no advisory value is consumed by settlement.

---

## FL-04 — Low (still open): feedlot wean-age/premium entries are latent

**Finding.** `src/farmbench/engine/livestock-growth.ts#WEAN_MIN_AGE_DAYS` includes `feedlot: 180` (`:256-262`) and `weanedHeadPremiumCents('feedlot', head)` would return `curve.weanWeightKg(250)·head·20 = 5,000·head` cents (`:356-366`). But `weanEligibility` hard-rejects `feedlot` (`:303-313`), `weanedSaleProductId('feedlot') = null` (`:269-284`), and `weanFollowup` returns `WEAN_NOT_READY` for feedlot before any gate or premium (`registry-livestock-followups.ts:1507-1518`). The entries are unreachable dead constants/helpers for this strategy. No money can be minted through the path, so impact is localized drift.

**Exact fix.** Either remove `feedlot` from `WEAN_MIN_AGE_DAYS` and add an explicit `if (speciesId === 'feedlot') return 0` guard in `weanedHeadPremiumCents` (documenting that finishing stock is not a weanable cohort), or add a build-time assertion/link in `lat.md/livestock-systems.md#Weaning and young-stock sale` stating the entries are intentionally inert with no live caller; do not create a feedlot wean product.

**Positive regression scenario.** `weanFollowup` on a feedlot herd returns `WEAN_NOT_READY` with `reason: 'feedlot finishing stock is not a calf cohort'`, leaving `weanedHead`, cash and NAV unchanged.

**Negative regression scenario.** A caller-supplied `daysSinceBirth`/`weightKg` on a feedlot wean call is echoed in `ignoredArgs` and never creates `weanedHead` or a `5,000·head` premium; a real `beef_cow_calf` wean still works.

---

## Resolved since prior audit (do not re-report as open)

All re-confirmed **source-verified** in current `src/farmbench` this audit:

1. **Wave-1 feeder defaults** — `buyLivestock` stamps a valid purchase age (`daysSinceBirth = max(180, ageFromWeightDays('feedlot',380)) = 180`; `registry-livestock-sales.ts:1963-1971,2236`) and `FEEDLOT_PURCHASE_WEIGHT_KG = 380` (`livestock-growth.ts:44`); caller `ageDays`/`adult`/`daysSinceBirth` are ignored (`:1930-1941`). No invalid birth year or invented heavy animal on a fresh purchase. (FL-05 is a *restock* defect, not a re-opening of this.)
2. **One authoritative sale gate + value cap** — every live/product/processor outlet routes through `livestockSaleGate` (`registry-livestock-sales.ts:394-464,1389-1397`; `registry-livestock.ts:2640-2660,2833-2835`); `removeHeadAndValue` caps write-downs at book value with a conservation invariant (`livestock-value.ts:203-208,233-241`); `procedureAdjustedSaleCents` is the shared pricing seam (`livestock-sale-gate.ts:145-154`).
3. **F103-01 / no calving branch** — `breedable`, `breedingSpeciesForHerd` and `herdBreedingSpecies` all return null for `feedlot` (`advanced-reproduction.ts:128-134`, `registry-livestock-sales.ts:1664-1678`, `livestock-breeding.ts:387-401`), with explicit `FEEDLOT_NOT_BREEDABLE` on breed/sync/embryo (`advanced-reproduction.ts:168-173,378-385`) and Night normalization of legacy bred feedlot state to `open` (`livestock-breeding.ts:258-269`).

## Evidence caveat

Resolved items and FL-01..FL-05 are conclusions about **current source**. The dated changelog/docs are **committed-artifact** claims and prior findings are **historical** leads. No dispatcher, test harness, or live model was run; runtime-path success and terminal profitability are **not runtime-probed**.
