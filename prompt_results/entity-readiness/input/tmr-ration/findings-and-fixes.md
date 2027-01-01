# Findings and fixes

Re-derived from the current tree on **2026-12-29** for
`prompts/plan-prompt/input-10-tmr-ration.md`. Method: static source
verification (`source-verified`). No `bun test`, no full check chain and no live
model provider were used; no fixed-seed runtime probe was authorized or run.
Prior audit finding IDs are preserved.

Severity legend: Critical — impossible to use the entity or mints value;
High — published rule bypassed or silently wrong outcome; Medium — wrong value
or capability gap on a reachable path; Low — robustness, evidence or
transparency gap.

---

## TMR-01 — Caller `transitionDays` evades the ration switch penalty

- **Severity:** High
- **Symbols:** `src/farmbench/tools/livestock/registry-livestock.ts:695-702`
  (`transitionDays` read, `const abrupt = rationChanged && transitionDays < 7`),
  `:988-994` (`lastRationChange*` stamp),
  `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` (`:444`),
  `src/farmbench/engine/livestock-husbandry.ts:356-375`.
- **Evidence class:** source-verified.
- **What is wrong:** the only writer of `feedLot.lastRationChange*` is gated on
  a caller-supplied `transitionDays`; passing `7` suppresses the stamp and the
  Night pass never sees an active acidosis window.
- **Fix:** derive the transition window from persisted state instead of a
  caller number. Always stamp `lastRationChangeYearIndex/Day` on a component
  change (or persist a `rationTransition` record with the new component set and
  its start day), and let `rationSwitchPenalty` compute elapsed days from that
  record; echo any supplied `transitionDays` in `ignoredArgs`.
- **Positive regression:** switch a dairy herd from a hay-only feedLot to a
  complete mixed TMR with `transitionDays: 7`; assert
  `feedLot.lastRationChangeYearIndex` is set, `herdDiscipline` emits the
  acidosis notice, and `rationSwitchPenalty` is active with
  `healthPenaltyPerDay: 0.6`.
- **Negative regression:** feed an unchanged component set on day 10 after the
  window; assert no new stamp and `rationSwitchPenalty.active === false`.

---

## TMR-02 — A component-declared `tmr-ration` (no persisted mix) still scores 0.75

- **Severity:** Medium
- **Symbols:** `src/farmbench/engine/livestock-ration.ts:241-251`
  (early return when `fed.has('tmr-ration') && mixedComponents === undefined`),
  `src/farmbench/tools/livestock/registry-livestock.ts:646-652`
  (`evaluateRation(..., persistedMix)` where `persistedMix` is undefined for a
  bought lot), `:607-616`.
- **Evidence class:** source-verified.
- **What is wrong:** the label-only branch runs before the component set is
  inspected. A purchased `tmr-ration` lot (no `lot.components` seam) fed with
  the correct declared `components: [...TMR_COMPONENTS]` is charged out of the
  declared lots but scored as a 0.75 substitute, not 1.0.
- **Fix:** gate the label-only branch on the absence of any TMR component
  (`!TMR_COMPONENTS.some((component) => fed.has(component))`); otherwise
  evaluate the available set and report exact `missing`.
- **Positive regression:** build a `tmr-ration` lot with zeroed/absent
  `components`; feed it with `components: ['hay','silage','cattle-grain','mineral-mix']`;
  assert `complete === true`, `outputMultiplier === 1` and the Night pass keeps
  yield/health intact.
- **Negative regression:** feed the same lot with no `components`; assert
  `RATION_INCOMPLETE`, `missing: [...TMR_COMPONENTS]`, `outputMultiplier: 0.75`
  and the published health penalty.

---

## TMR-03 — Catalog `tmr-ration` has no default supplier, so `order_input` cannot buy it by id alone

- **Severity:** Medium
- **Symbols:** `src/farmbench/catalog/data/products/feed.json:101-116`
  (`supplier_id: null`, `price_index: null`);
  `src/farmbench/tools/registry/inputs.ts:179-188` (supplier resolution);
  `src/farmbench/catalog/products.ts:86`.
- **Evidence class:** source-verified.
- **What is wrong:** `order_input` with `product: 'tmr-ration'` and no
  `supplier` fails with `UNKNOWN_ID` because the row has no supplier, even
  though the row carries a price (45 cents/kg) and the audit context calls it a
  purchased product; a caller must know to name `feed_mill`/`coop_standard`.
- **Fix:** decide the product intent explicitly. Either set
  `supplier_id: 'feed_mill'` on the row (if a bought TMR is supported), or add
  an explicit non-purchasable marker and have `order_input` return a specific
  refusal naming `mix_tmr` as the enabling tool instead of `UNKNOWN_ID`.
- **Positive regression:** `order_input` `tmr-ration` with no supplier returns
  either a priced order (if purchasable) or a specific `NOT_PURCHASABLE` with
  `enablingTool: 'mix_tmr'`; never a bare `UNKNOWN_ID` with `supplierId: null`.
- **Negative regression:** with a named supplier, the order debits
  `prepaid_expenses`/`cash` at the catalog/quote cents and no caller price key
  changes the debit.

---

## TMR-04 — Automatic feeder consumes TMR without the ration seam or the top-dress

- **Severity:** Medium
- **Symbols:** `src/farmbench/engine/automation-effects.ts:53-60`
  (`FEED_PRODUCTS` puts `tmr-ration` first), `:102-205` (`autoFeed` only tops up
  `feedReserveKg`/`feedReserveValueCents`), `src/farmbench/engine/automation.ts:238`
  (`applyAutomationEffect` caller).
- **Evidence class:** source-verified.
- **What is wrong:** on a farm with an `auto_feeder`, feeding a TMR lot never
  writes `herd.feedLot.components` or `fedTMRUntil*`, so the Night completeness
  path is skipped (or reads a stale seam) and the documented top-dress is not
  applied — the entity behaves differently depending on whether a human or the
  automation delivered the feed.
- **Fix:** in `autoFeed`, when the drawn product is `tmr-ration`, persist
  `feedLot` (`components` from `lot.components` if present else `['tmr-ration']`)
  and stamp `fedTMRUntil*` for dairy, reusing the manual feed path's helper so
  the switch stamp and completeness are identical.
- **Positive regression:** auto-feed a mixed four-component TMR lot to a dairy
  herd; assert `feedLot.components` holds the four components and
  `fedTMRUntilDay` is set; the next Night `herdDiscipline` multiplier is 1.
- **Negative regression:** auto-feed a label-only purchased TMR; assert the next
  Night applies the 0.75 haircut and emits the incomplete-TMR notice.

---

## TMR-05 — `mix_tmr` grants the 7-day +10% milk top-dress at mix time (not feeding) and can report an unwrapped due day

- **Severity:** High
- **Symbols:** `src/farmbench/tools/registry/inputs.ts:1123-1146` (target herd
  selection and `fedTMRUntil*` stamp inside `mix_tmr`), `:1176`
  (`data.fedTMRUntilDay: untilDay`, unwrapped),
  `src/farmbench/engine/livestock-tick-helpers.ts:540-561` (1.1× consumption),
  `src/farmbench/engine/observe*.ts` (no `fedTMRUntil*` projection).
- **Evidence class:** source-verified.
- **What is wrong:** calling `mix_tmr` alone (with a single dairy herd, or an
  explicit `herdId`) stamps the 1.1× milk multiplier for the next 7 days without
  any TMR being consumed, and the stamp is invisible in observation. On days
  359–365 the response's `fedTMRUntilDay` is the raw day (e.g. 371) while the
  persisted value is wrapped (6).
- **Fix:** remove the `fedTMRUntil*` write from `mix_tmr`; stamp it only in
  `manage_livestock action=feed` (and `autoFeed`) when a `tmr-ration` lot is
  actually fed, keyed to the clock day and the lot id; expose the remaining days
  in `herd.ration`; compute the wrapped day once and return that value.
- **Positive regression:** call `mix_tmr` on a dairy herd; assert
  `fedTMRUntilDay` is unchanged and the milk multiplier stays 1.0; feed the lot;
  assert the stamp equals the wrapped due day and the multiplier 1.1.
- **Negative regression:** feed a non-TMR lot after the window expires; assert
  the multiplier returns to 1.0 and no top-dress is refreshed.

---

## TMR-06 — Milk fat/protein is volume-only; the ration never reaches `deriveMilkComponents`

- **Severity:** Medium
- **Symbols:** `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents`
  (`:1098-1131`, `rationBasis: 'volume-only'`), `milkSettlementMultiplier`
  (`:1141`), `livestock-tick-helpers.ts:533-561`.
- **Evidence class:** source-verified.
- **What is wrong:** the documented dairy chain prices fat/protein, but the
  component derivation takes only `daysInMilk`, `scc` and `mastitisCases`; a
  complete TMR cannot change milk components, only volume.
- **Fix:** feed a bounded persisted ration signal (the `herd.feedLot`
  completeness output multiplier, and/or an active top-dress) into
  `deriveMilkComponents` as a small published fat/protein adjustment and set
  `rationBasis` to reflect it; absent state stays neutral.
- **Positive regression:** two identical lactating herds, one fed a complete
  TMR and one fed a bare label or hay; assert fat/protein differ within the
  published band and `milkSettlementMultiplier` prices them differently.
- **Negative regression:** a herd with no `feedLot` seam keeps the legacy
  fat/protein exactly.

---

## TMR-07 — Economics not evidenced

- **Severity:** Low
- **Symbols:** no fixed-seed lens or probe artifact for this entity; recorded
  scenario in [README.md](README.md).
- **Evidence class:** source-verified (absence of evidence only).
- **What is wrong:** a source-only audit proves wiring and the defects above but
  not the realized economics (component kg, fuel, wear, overdue calibration
  debit vs. milk volume response and top-dress).
- **Fix/proposal:** add a fixed-seed lens scenario (seed, ruleset, opening,
  horizon recorded) that buys the four components, buys/delivers a `tmr_mixer`,
  mixes a complete TMR, feeds it for 14 days and compares NAV/milk against a
  hay-fed control; include an overdue-calibration case and a mix-without-feed
  negative case.
- **Positive regression:** the lens shows a non-decreasing NAV delta for the
  complete TMR vs a no-ration control on a profitable seed.
- **Negative regression:** the same lens with a label-only TMR or a missing
  component shows the published haircut.

---

## TMR-08 — `evaluateRation` is not species-normalised and treats an unknown species as a complete ration

- **Severity:** Low
- **Symbols:** `src/farmbench/engine/livestock-ration.ts:201-212`
  (`SPECIES_RATIONS[speciesId]`, unknown → `complete: true, outputMultiplier: 1`),
  `:357` (`feedHazardFromCatalog` uses `normalizeLivestockSpeciesId`),
  `src/farmbench/engine/calibrated-livestock.ts:167-177`
  (`normalizeCalibratedSpeciesId` has no `dairy_cow` mapping).
- **Evidence class:** source-verified.
- **What is wrong:** a herd carrying an alias/role species id (not reachable via
  `buy_livestock`, which canonicalises against the catalog) would fall into the
  unknown-species branch and receive a free complete ration; the ration path
  does not use the species normaliser that feed-hazard paths do.
- **Fix:** normalise at the top of `evaluateRation` with
  `normalizeLivestockSpeciesId`/`baseLivestockSpeciesId`, and return
  `complete: false` with an explicit unknown-species code instead of 1.0.
- **Positive regression:** `evaluateRation('dairy', ['tmr-ration'])` resolves the
  dairy card (0.75 substitute); `evaluateRation('dairy_cow', ['tmr-ration'])`
  unchanged.
- **Negative regression:** `evaluateRation('unknown_species', [])` returns
  `complete: false` with the unknown-species code and never a 1.0 multiplier.

---

## Preserved prior IDs

The prompt's "current implementation notes" list four previously reported
defects (TMR-01, TMR-02, TMR-05, TMR-06) and one open evidence gap (TMR-07). All
five were re-checked against today's source and **remain open**; TMR-03, TMR-04
and TMR-08 are new in this pass. Items the notes describe as resolved
(persisted component authority, 0.75 for label-only, unique at-most-once lots,
catalog price authority, closed schemas, non-destructive rejections,
observation/invariant coverage) were re-verified as present — see
[verification.md](verification.md).


---

## TMR-09 — A repeated mixed-ration feed re-stamped the switch clock daily

- **Severity:** Medium (discovered during implementation)
- **Symbols:** `src/farmbench/tools/livestock/registry-livestock.ts`
  (`rationChanged` comparison and `grainComponents`/`grainInclusionPct`),
  `src/farmbench/engine/livestock-ration.ts#rationChangedFromPersisted`.
- **Evidence class:** source-verified + runtime-probed (probe day-by-day trace).
- **What was wrong:** for a persisted mixed lot fed without a caller
  `components` argument, the handler's `components` list is only
  `['tmr-ration']` while `feedLot.components` holds the four mix components.
  The switch comparison used `components`, so every subsequent feed of the
  same mixed TMR read as a ration change and stamped a fresh 7-day acidosis
  window. The same label-only list was also fed to the sorting-waste share
  (`grainInclusionPct` read 100% grain).
- **Fix:** the switch comparison and the grain-inclusion share now read
  `rationComponents` (the persisted mix when one exists).
- **Positive regression:** `TMR-05b feeding the same mixed lot on consecutive
  days keeps one stamp`.
- **Negative regression:** switching from a hay feedLot to the mixed TMR still
  stamps the switch day.

---

# Implementation status (2027-01-01)

All findings are implemented and verified by the regression suite
`tests/unit/entity-readiness/input-tmr-ration.test.ts` (11 tests, all pass),
the aggressive equipment suite, and the fixed-seed economics lens
`probes/tmr-economics-probe.ts`.

| ID | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| TMR-01 | High | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` — `abrupt` derived from persisted `rationComponents` via `rationChangedFromPersisted`; `transitionDays` echoed in `ignoredArgs` (verified present on the tree; no caller value can suppress the stamp) | `tests/unit/agent-readiness-v6-feedlot-finishing-farmer.test.ts` (FF-03); `TMR-05b` repeated-feed test |
| TMR-02 | Medium | Implemented and verified | `src/farmbench/engine/livestock-ration.ts#evaluateRation` — the label-only 0.75 branch now requires no declared TMR component; a declared four-component set evaluates to complete 1.0 and reports exact `missing` | `TMR-02 component-declared TMR scores complete` (positive 1.0, negative 0.75) |
| TMR-03 | Medium | Implemented and verified | `src/farmbench/catalog/data/products/feed.json` — `tmr-ration` now `supplier_id: "feed_mill"`, `price_index: "feed"` | `TMR-03 catalog TMR is purchasable by id alone`: `order_input` returns `OK`, `supplierId: feed_mill`, `amountCents: 4500` |
| TMR-04 | Medium | Implemented and verified | `src/farmbench/engine/automation-effects.ts#autoFeed` — when the drawn product is `tmr-ration`, publishes `feedLot` (`components` from the lot or `['tmr-ration']`), `rationOutputDebitPct`, switch stamp (via `rationChangedFromPersisted`) and the 7-day `fedTMRUntil*` top-dress | `TMR-04 automatic feeder publishes the ration seam` (mixed complete + label-only negative) |
| TMR-05 | High | Implemented and verified | `src/farmbench/tools/registry/inputs.ts#mix_tmr` — removed the `fedTMRUntil*` stamp and response key, description updated; `src/farmbench/engine/observe-alerts.ts#herdRationProjection` — publishes wrapped `fedTMRUntilYear/Day`, `topDressActive`, `topDressDaysRemaining`; `src/farmbench/engine/livestock-ration.ts#tmrTopDressActive` shared helper; feed handler stamps the wrapped due day | `TMR-05 the top-dress is stamped by feeding, not mixing` (mix no stamp → feed stamps, observation 7 days); updated `equipment-tmr-mixer.test.ts` TM-01 |
| TMR-06 | Medium | Implemented and verified | `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents` — bounded persisted-ration fat/protein signal (`MILK_RATION_FAT_BAND_PCT` 0.3, `MILK_RATION_PROTEIN_BAND_PCT` 0.2, top-dress lift) and `rationBasis: 'volume-only' \| 'ration-adjusted'`; `src/farmbench/engine/livestock-ration.ts#persistedRationOutputMultiplier` wired into `registry-livestock.ts` collect, `registry-livestock-sales.ts` sale, `animal-care.ts` prediction, `livestock-tick.ts` herd tick, `foundation.ts` observation | `TMR-06 the persisted ration reaches milk components` (complete vs 0.75 differ and price differently; absent state bit-identical `volume-only`) |
| TMR-07 | Low | Implemented and verified | `prompt_results/entity-readiness/input/tmr-ration/probes/tmr-economics-probe.ts` — fixed-seed lens (`farmbench-tmr-ration-audit-01`, opening `buildStartingState(catalog)`, 14 nights) with complete / label-only / hay arms plus mix-without-feed and overdue-calibration negatives | Probe run: complete 574.97 milk units / NAV delta 81,182c vs label 479.14 / 70,961c vs hay 435.59 / 78,576c; `mixWithoutFeedStampsTopDress: false`, `mixedLotCalibrationDebitPct: 0.1`, `calibratedDebitPct: 0` |
| TMR-08 | Low | Implemented and verified | `src/farmbench/engine/livestock-ration.ts#evaluateRation` — species normalised with `baseLivestockSpeciesId`; unknown species returns `complete: false`, `code: 'UNKNOWN_SPECIES'`, `outputMultiplier: 0.5` | `TMR-08 evaluateRation normalises the species and never gifts an unknown one` |
| TMR-09 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts` — `rationChanged` and `grainInclusionPct` read `rationComponents` (persisted mix) instead of the bare `['tmr-ration']` label | `TMR-05b` consecutive mixed feeds keep one switch stamp |

### Intentional behavior changes

- A purchased `tmr-ration` row is now orderable from `feed_mill` and its price
  tracks the `feed` index (catalog change, TMR-03).
- `mix_tmr` no longer grants the 7-day top-dress; only feeding a `tmr-ration`
  lot does (TMR-05).
- A complete ration now lifts milk fat/protein by a bounded band; absent
  ration state is bit-identical to the legacy `volume-only` split (TMR-06).
- An unknown species is no longer handed a complete ration (TMR-08).
- Consecutive feeds of the same mixed TMR no longer re-open the acidosis
  window (TMR-09).

### Golden / reference artifacts

No golden or reference artifact was regenerated. The `feed.json` catalog change
(`supplier_id` / `price_index` on `tmr-ration`) and the new observation fields
may change a stored catalog-bundle hash or observation snapshot; those artifacts
were intentionally left stale per the run instructions.
