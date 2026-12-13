# Findings and fixes - broilers

Severity-ranked. All evidence is **source-verified** unless stated otherwise;
runtime is **not re-probed**. Counts: Critical 0 - High 2 - Medium 5 - Low 6.

## Resolved since prior audit

Prior artifacts in this folder (historical) reported B-01..B-04 and NEW-01. None
is resolved in current source; each is re-adjudicated below with current evidence.

| Prior id | Status | Current evidence |
|---|---|---|
| B-01 | Still open (Low after re-grade) | `livestock-processing.ts#processorDeliveryAcceptance` still declares `carcassGrade` (:943-944) and returns `grade: input.carcassGrade ?? 'A'` (:1022). The grade is echoed, not priced; live callers pass state-derived grades. |
| B-02 | Still open (Medium; strengthened) | `meatChickenGrade` FCR leg (:919-927) vs `feedConversionAtWeight` (:194-205), whose broiler maximum is `1.8 * 1.2 = 2.16 < 2.2`; both bands are unreachable. |
| B-03 | Still open (Low) | `broilerPhaseForAge` uses `safe <= entry.untilDay` (:120-128); `broilerPhaseReadout` reports 0 days to next phase at the boundary while still returning the old phase (:130-143). |
| B-04 | Still open (Low) | Canonical owner `allocateProportionalShares` (:513) still has the deprecated alias `allocateSequentialShares` (:548). |
| NEW-01 | Still open (Low) | `poultryAlerts` branches for placement, hatch-due, molt, shell quality and photoperiod still omit `enablingTool` (:952-991); only the housing and eggs-per-batch alerts carry one. |

---

## H1 - `placeChicks` resets the whole herd's age and weight when a new cohort is placed (High)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/poultry.ts#placeChicks` (:496-521)
  writes `daysSinceBirth: 0` and `avgWeightKg: weightAtAgeKg('broiler', 0)`
  (= 0.04 kg) on the **herd**, not on the placed batch. Caller chain:
  `manage_poultry action=place` -> `poultryToolEntries` (`tools/registry/poultry.ts` :184-199)
  -> `placeChicks`; the herd can already hold older birds because
  `buyLivestock` merges a same-species purchase into the existing herd
  (`registry-livestock-sales.ts` :2190-2233) and nightly mortality never splits
  batches.
- **Persisted before/after:** a herd at day 45, 3.1 kg, 600 head becomes day 0,
  0.04 kg, 600 + hatched head. Next Night `advanceLayerProgramNight` restores
  `daysSinceBirth` to the oldest batch's placement age (:869-895) but never
  restores `avgWeightKg`.
- **Ledger/NAV effect:** no ledger posting and no `valueCents` change, so NAV is
  unchanged, but the sale gate (`IMMATURE_BATCH` weight leg, `livestock-sale-gate.ts` :712-743),
  `meatChickenGrade`, and the tick's starting weight
  (`finalizeHerdTick`, `livestock-tick.ts` :549-553) all read the collapsed weight.
- **Severity:** High.
- **Exact fix:** make age and weight per-cohort: keep `PoultryBatchState` placement
  stamps authoritative for the placed cohort and derive the herd stamp from the
  oldest live cohort (as `advanceLayerProgramNight` already tries to do). Never
  overwrite `avgHeadWeightKg` below the existing value in `placeChicks`; compute a
  head-weighted average of old and new cohorts instead.
- **Positive regression:** buy 600 broilers, advance 45 days, place 200 hatched
  chicks -> `get_herd_status` still reports age >= 45 and mean weight >= the old
  mean; the sale gate does not report `IMMATURE_BATCH` for the old birds.
- **Negative regression:** place chicks into an empty (head 0) herd -> age 0 and
  birth weight are stamped exactly as today.

## H2 - The brooder chore sets a temperature the discipline grades as cold, killing 2% of the flock per night for days 4-20 (High)

- **Evidence class:** source-verified (arithmetic).
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
  `check_brooder` sets `brooderTempC = max(20, 33 - min(10, ageDays))` (:329-337);
  `src/farmbench/engine/livestock-ration.ts#assessBrooder` targets
  `max(24, 33 - floor(age/7)*3)` and returns `BROODER_COLD` below target - 3
  (:662-690); `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
  applies `-3` health and `headLost = ceil(newbornHeadFor(herd, herd.head) * 0.02)`
  (:452-469). Caller chain: `perform_species_chore` -> `performSpeciesChore` ->
  persisted `brooderTempC` -> Night `advanceHerdForTick` -> `herdDiscipline`.
- **Persisted before/after:** `herd.brooderTempC` and `speciesDetail.brooderTempC`
  set to e.g. 29 C at day 4 (target 33, cold threshold 30); that Night `healthPct`
  drops 3 and head drops by `ceil(head*0.02)`.
- **Ledger/NAV effect:** 900 cents per chore; head loss writes down `valueCents`.
- **Severity:** High.
- **Exact fix:** expose one `brooderTargetC(ageDays)` from `assessBrooder` and have
  the chore set exactly that target (or clamp the set point to target +/-2), and
  grant the chore's `+1` health only when the assessment is `BROODER_OK`.
- **Positive regression:** perform `check_brooder` at day 4 -> persisted temp is within 2 C of the day-4 target and the next Night reports no `BROODER_COLD`.
- **Negative regression:** at day 0 the chore still sets ~33 C and the assessment stays `BROODER_OK`; a manually set 20 C still reports `BROODER_COLD`.

## M3 - Brooder expiry clears only the `speciesDetail` copy; the top-level temperature keeps penalising the herd (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`
  removes `speciesDetail.brooderTempC` after 7 days (:961-970);
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` reads the
  **top-level** `herd.brooderTempC` (:452-459); no production writer clears the
  top-level field (grep of `brooderTempC` writers shows only the chore and
  `manage_livestock action=microclimate`).
- **Persisted before/after:** after expiry, `speciesDetail.brooderTempC` is
  absent but `herd.brooderTempC` is unchanged, so the cold/heat assessment keeps
  firing every Night until day 21.
- **Ledger/NAV effect:** ongoing health and head loss after the stated expiry.
- **Severity:** Medium.
- **Exact fix:** on expiry, return a patch that clears both `speciesDetail.brooderTempC`
  and top-level `brooderTempC` (or delete one of the fields and read a single
  authority).
- **Positive regression:** check brooder on day 0, advance 8 days -> neither field remains and no brooder penalty is applied.
- **Negative regression:** a fresh check (day 3) still applies while its 7-day life is current.

## M4 - Two independent litter authorities: the poultry litter chore cannot affect ammonia (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** ammonia reads `predation.beddingConditionPct`
  (`livestock-husbandry.ts#ammoniaPpmForHerd` :1919-1941; `herdDiscipline` :537-545);
  only predation Night decay and paid pen remediation write it (`predation.ts` :901-915;
  `registry-livestock.ts#remediatePenLivestock` :3423). The poultry chore writes
  `speciesDetail.litterConditionPct` (`species-husbandry.ts` :338-344) and Night
  decays that field 2/night with a health debit below 40 (:951-977).
- **Persisted before/after:** `manage_litter` raises `speciesDetail.litterConditionPct`
  by 20 and pays 1,400c, but ammonia (from `predation.beddingConditionPct`) is
  unchanged; on a herd with no predation seam ammonia is always 0 even at
  litterCondition 0.
- **Ledger/NAV effect:** paid chore with no effect on the priced consequence.
- **Severity:** Medium.
- **Exact fix:** publish one litter authority - have `ammoniaPpmForHerd` read the
  same litter field the poultry chore writes (mapping condition to bedding
  dryness), or make `manage_litter` write `predation.beddingConditionPct` and
  delete the duplicate decay track.
- **Positive regression:** litter at 20% -> `manage_litter` -> ammonia ppm falls (or is computed from the new value).
- **Negative regression:** a clean, ventilated pen still reads ~0 ppm.

## M5 - Poultry batch `birdCount` is never reconciled with herd head after mortality (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** the only batch head apportionment is
  `livestock-value.ts#withUpdatedBatchCounts` (:90-134), called from
  `removeHeadAndValue` on sale/processing. Nightly mortality (`settleMortality`,
  `livestock-tick-helpers.ts` :363-470), fox raids (`applyFoxRaid` :32-78), brooder
  loss and disease mortality reduce `herd.head` without touching
  `poultryCycle.batches[].birdCount`.
- **Persisted before/after:** herd head 500 -> 450 after mortality, batch
  `birdCount` stays 500; `advanceLayerProgramNight` keeps aging a batch with
  `birdCount > 0`; `get_herd_status` publishes phantom birds; a later removal
  apportions across stale rows.
- **Ledger/NAV effect:** none directly (herd `valueCents` is authoritative), but
  the batch record misstates the asset and can misroute a removal.
- **Severity:** Medium.
- **Exact fix:** apply the same `apportionHead` reconciliation on every persisted
  head loss (or derive batch live counts from herd head at read time), and retire
  zero-bird batches.
- **Positive regression:** after a 10% mortality night, batch bird counts sum to herd head.
- **Negative regression:** a sale still retires the sold head exactly once.

## M6 - Hatchery egg cost is capitalised on the `livestock` account but never carried into herd value or relieved (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `poultry.ts#pay` posts `livestock` debit / `cash` credit
  (:91-110) from `setIncubatorEggs` (:361-375); `placeChicks` raises `head` with
  no ledger entry and no `valueCents` (:496-521); `computeNav` values livestock
  from `herd.valueCents` sum (`scoring.ts` :831-836), not the ledger account.
- **Persisted before/after:** after 500 eggs (60,000c) and placement, cash is
  60,000c lower, herd value is unchanged, and the `livestock` account still holds
  the 60,000c debit. A later processing sale books the full carcass value as
  gain against zero removed book value.
- **Ledger/NAV effect:** NAV drops by the cash cost and never recognises the
  hatched asset; the ledger keeps a dangling asset balance.
- **Severity:** Medium.
- **Exact fix:** on placement credit the accumulated hatchery cost into
  `herd.valueCents` (with a per-batch basis relieved at removal), or expense the
  egg cost at set time (e.g., to `feed`/`livestock_expense`) so no asset is left
  dangling.
- **Positive regression:** set eggs, hatch and place -> `valueCents` rises by the capitalised cost and the subsequent sale's gain is measured against it.
- **Negative regression:** a failed hatch (zero hatched) leaves no herd value and the cost is an expense exactly once.

## L7 - A finished broiler batch has no next action, and the observation recommends an impossible molt (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `advanceLayerProgramNight` moves a broiler batch to
  `finish` after `BROILER_GROWOUT_DAYS` (:823-843); `poultryAlerts` has no
  `finish` branch (:944-994); `poultryFlockObservation` computes
  `daysToMolt = 0` at grow-out completion and returns
  `enablingAction: 'manage_poultry action=molt'` (:1023-1045) while
  `startForcedMolt` accepts only `laying` batches (:587-616).
- **Persisted before/after:** no state change; the batch stays `finish` until
  another egg set compacts it.
- **Ledger/NAV effect:** none.
- **Severity:** Low.
- **Exact fix:** for `kind === 'broilers'` return a processing action
  (`process_livestock` / `send_to_processing`) and emit a `finish` alert with an
  `enablingTool`; never advertise molt to broilers.
- **Positive regression:** a finish broiler batch produces an alert naming a processing tool and `poultryFlockObservation.enablingAction` is not `molt`.
- **Negative regression:** a laying batch still gets the molt guidance at day 0.

## L8 - Live, auction and cull outlets bypass the late-sale waste haircut (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `livestock-sale-gate.ts#livestockSaleGate` computes
  `lateSaleFeedWaste` only inside the maturity block skipped by
  `allowImmatureLiveSale: true` (:707-743); live callers pass it
  (`registry-livestock.ts` :2652, `registry-livestock-sales.ts` :1408,
  `registry-livestock-depth.ts` :288); only processing outlets apply
  `applyLateSaleDiscountCents` (`animal-care.ts` :1394-1398; `markets.ts` :1806-1813).
- **Persisted before/after:** a 300-day broiler sold live has no late-sale flag or discount.
- **Ledger/NAV effect:** full live proceeds without the processor's 5% waste haircut.
- **Severity:** Low (documented as a market-readiness exemption).
- **Exact fix:** keep the maturity exemption but still compute and publish
  `lateSaleFeedWaste` (and apply the bounded discount) on live/cull/auction outlets.
- **Positive regression:** a 300-day live sale reports `lateSaleFeedWaste: true` and a discount.
- **Negative regression:** a 50-day live sale is unchanged and still allowed.

---

## Prior findings re-adjudicated (details)

### B-02 (Medium) - Meat-chicken FCR grade bands are unreachable

`meatChickenGrade` (`livestock-processing.ts` :891-928) docks `A -> B` at FCR
>= 2.2 and caps at `C` at >= 2.6, but every live caller supplies
`feedConversionAtWeight` (`livestock-growth.ts` :194-205), whose broiler value is
`1.8 * (0.8 + min(1, w/3.5)*0.4)`, i.e. at most `2.16`. The "ate badly cannot hold
grade A" promise is dead code. **Fix:** measure realised FCR from consumed feed and
gain (persisted), and derive the bands from `calibratedFeedConversionRatio('broiler')`.
**Positive regression:** a batch fed 2x maintenance for its gain grades below a
well-converted batch at the same weight. **Negative regression:** a healthy batch
at the calibrated 1.8 FCR keeps A.

### B-01 (Low) - Processor acceptance echoes a caller carcass grade with an 'A' default

`processorDeliveryAcceptance` (`livestock-processing.ts` :943-944, :1022) still
accepts `carcassGrade` and defaults to `'A'`; `lat.md/livestock-systems.md:117`
claims "There is no `A` default and caller-supplied grade or weight is ignored"
(doc drift). The grade is echoed, not priced. **Fix:** require a state-derived grade
or refuse when absent. **Positive regression:** omitting the grade no longer yields
A. **Negative regression:** the three live callers keep their current multipliers.
