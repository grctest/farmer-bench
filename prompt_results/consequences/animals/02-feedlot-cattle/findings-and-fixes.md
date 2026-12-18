# Findings and fixes - feedlot cattle (`feedlot`)

Severity-ranked, source-first findings for the `feedlot` enterprise. Every finding is
**source-verified** (code read in this session) unless labelled otherwise. No runtime probe was
authorized or executed, so no seeded outcome, cash amount or NAV number is claimed as observed.

## Resolved since prior audit

Prior reports in this folder are **historical** leads only. Current source evidence:

- **"Processor slot double-booking resolved" - still open.** The prior claim named
  `#withProcessorSlotBooking` as refusing an over-capacity load. Current source shows it only
  *accumulates* booked head into `extendedSystems.processorSlotLedger`; the refusal lives in
  `processorDeliveryAcceptance` and only binds the *booking* day, not the pickup day. See FL-02.
- **"Late-sale haircut resolved" - still open for feedlot.** `applyLateSaleDiscountCents` is live
  in three handlers, but `lateSaleFeedWaste` is only ever set by the broiler maturity leg in
  `livestockSaleGate`, so a feedlot load can never be late. See FL-04.
- **Prior FL-01 (manure handling wage) - still open.** The Night block in
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` still guards
  `herd.speciesId === 'swine'`. See FL-14.
- **Prior FL-02 (disposal compounding one-shot) - resolved for escalation.** The settlement key
  now includes the night ordinal (`${key}@${clockOrdinal}`,
  `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`) and the keys are
  written back, so a carcass left undisposed compounds again with a growing `daysLate`.
  The separate `enableDisposalCompounding` flag remains unread (FL-12).
- **Prior FL-03 (no feedlot fire consequence) - partially resolved.** The shared herd-incident
  seam lists `feedlot` in `HERD_INCIDENT_SPECIES` and `#advanceHerdIncidentsNight` charges
  health/condition/feed each Night with a paid cleanup. The incident's computed
  `gradeWriteDownShare` is still never consumed (FL-13).
- **Prior gate-5 "new batch cannot inherit a clean slate while the old batch's disposal liability
  remains unposted" - still open.** A sale/processing path that retires the last head drops the
  herd row and with it its death movements, so the disposal clock disappears. See FL-09.

---

## FL-01 (High) - Graded-carcass lot is minted on live weight at carcass price

- **Where**: `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`process_livestock`,
  order 92.5) and `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`.
- **Caller chain**: `process_livestock` -> `livestockSaleGate` -> `livestockProductLotAmounts`
  (`quantity = head x weightKg / KG_PER_LB`, i.e. **live** lb) -> `settledValueCents -> inventory lot
  valueCents` -> `sell_product` -> `sellLivestockProduct` -> `settledLotPriceCents`
  (base 210 c/lb x grade) -> cash.
- **Persisted before/after**: before, herd `head`, `valueCents`, `avgWeightKg`; after, herd head
  reduced (row spliced at zero) and one inventory lot with `quantity = live lb` and
  `valueCents = 210 x live lb`.
- **Ledger/NAV effect**: inventory debited at the full live-weight carcass value, livestock credited
  with removed book value, the difference credited to `livestock_sales`. At 650 kg the lot is
  ~1,433 lb x 210 = 300,930 c/head. The dedicated processor outlet
  (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `send_to_processing`, order 66)
  applies a 0.62 dressing factor: 1,433 x 0.62 x 210 = 186,577 c/head. Auction and
  `processor_delivery` use 0.74 (`auctionBookValueCentsPerHead`). The same animal is worth
  ~61% more through process-then-sell than through the processor.
- **Evidence class**: source-verified. Severity: **High**.
- **Exact fix**: in `process_livestock`, derive carcass quantity for `graded-carcass` with the same
  published dressing share used by `send_to_processing` (0.62) before calling
  `livestockProductLotAmounts` (or move the dressing into one shared `carcassWeightLb` helper used
  by every beef outlet), and price `processingGainCents` from that same quantity.
- **Positive regression**: a prime 650 kg feedlot processed and sold yields exactly the
  `send_to_processing` payout for the same state (186,577 c/head), and the ledger still balances.
- **Negative regression**: a standard-grade pen still mints below prime (grade multiplier applied
  at sale), and no outlet pays more than the shared carcass basis by more than a published channel
  term.

## FL-02 (High) - Processor slot ledger is keyed by booking day, not pickup day

- **Where**: `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey` and
  `#withProcessorSlotBooking`; callers
  `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`send_to_processing`, order 66) and
  `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
  (`processor_delivery`).
- **Caller chain**: `send_to_processing` computes `slot = processorDeliverySlots(...).accepted[0]`
  for `slot.slotDay`, then persists
  `withProcessorSlotBooking(state, processor, state.clock.yearIndex, state.clock.day, head)` -
  i.e. **today**, not `slot.slotDay`. The same is true in `processor_delivery`. The capacity check
  in `processorDeliveryAcceptance` reads booked head for today while the slot is for a future day.
- **Persisted before/after**: `extendedSystems.processorSlotLedger['<processor>:<year>-<day>']`
  rises on the booking day; the pickup day's key is never written. `processorDeliveryUsage` is
  keyed the same way.
- **Ledger/NAV effect**: no cash effect on refusal, but the daily processor capacity is not a
  real bound: two bookings on consecutive days for the same pickup day both pass (each day starts
  from its own key), so a pickup day can be oversubscribed and a herd can be counted twice in the
  same plant's queue. The persisted receivable for both loads is still recognized.
- **Evidence class**: source-verified. Severity: **High** (required N8 behaviour).
- **Exact fix**: key the booking by the resolved slot day (`processorSlotLedgerKey({processorId,
  yearIndex: floor((slotDay-1)/365), day: ((slotDay-1)%365)+1})`), read that day's booked head in
  the capacity plan, and return a coded refusal (`PROCESSOR_CAPACITY_OVERFLOW` /
  `processor capacity booked`) before `removeHeadAndValue` when `booked + head > capacity`.
  Keep `withProcessorSlotBooking` a pure accumulator but never call it on the refusal path; pass
  `requestedHead`, `bookedHead` and `dailyCapacityHead` to `processorDeliveryAcceptance` in both
  outlets.
- **Positive regression**: book 60 head for day D, then on D+1 book 60 more for D -> second call
  returns the capacity refusal, no head removed, no receivable, slot ledger for D unchanged.
- **Negative regression**: book 30 head for D and 30 for D+1 -> both accepted; ledger has
  `processor:Y-D: 30` and `processor:Y-D+1: 30`, one receivable each, settled once.

## FL-03 (High) - One imprecise treatment permanently locks CLINICAL_SICK

- **Where**: `src/farmbench/engine/livestock-health.ts#treatmentFailedFromState` and
  `#clinicalRecoveryComplete`; writer
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`; consumer
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`deriveClinicalSick`,
  `clinicalSickPatch`).
- **Caller chain**: `manage_livestock action=treat` -> `assessTreatmentPrecision` (allowed but
  `UNDERDOSE_RISK` / `ROUTE_MISMATCH` / `DURATION_SHORT`, `clearsCondition: false`) ->
  `treatmentPrecision: [...prior, record].slice(-16)` -> Night `treatmentFailedFromState` scans
  **all** retained records -> `deriveClinicalSick` critical -> `herd.clinicalSick = true` ->
  `livestockSaleGate` returns `CLINICAL_SICK` at every outlet.
- **Persisted before/after**: `herd.treatmentPrecision` gains a failure record that is never
  removed (only trimmed after 16 further treatments); `herd.clinicalSick` flips true and stays
  true even after the disease clears and withdrawal lapses, because
  `clinicalRecoveryComplete` returns false while any failed record remains.
- **Ledger/NAV effect**: herd becomes permanently unsaleable/undeliverable through every outlet
  (live sale, auction, cull, process, send_to_processing, processor_delivery, product sale), so
  its full book value and feed cost are stranded; no ledger entry clears it.
- **Evidence class**: source-verified. Severity: **High**.
- **Exact fix**: let a later successful course supersede a stale precision failure - e.g. in
  `treatmentFailedFromState` consider only precision records whose `treatmentId` is still
  outstanding (or the latest course per product), and in `clinicalRecoveryComplete` ignore
  failures older than the last successful treatment. Keep the failure history on
  `treatmentPrecision` for observation. Alternatively add a paid vet re-check action that clears
  `clinicalSick` after a full, precise course.
- **Positive regression**: under-dose once, then a full label-dose course; after withdrawal the
  herd clears `clinicalSick` and can sell.
- **Negative regression**: under-dose alone still sets `clinicalSick` and blocks the sale; a
  replay of the same treatment sequence produces the same flag.

## FL-04 (Medium) - Feedlot late-sale feed waste can never be flagged

- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (maturity block is
  `herd.speciesId === 'broiler'`; `lateSaleFeedWaste` only set at the broiler return);
  `src/farmbench/engine/livestock-processing.ts#applyLateSaleDiscountCents`.
- **Caller chain**: `send_to_processing` / `processor_delivery` / `process_livestock` read
  `gate.lateSaleFeedWaste`; for feedlot it is always `undefined`, so the 5% haircut is never
  applied.
- **Persisted before/after**: no state change - the flag is never true for feedlot.
- **Ledger/NAV effect**: a feedlot held past its market window (weight at cap, days on feed past the
  4-6 month cycle) pays no late-sale discount; the cost of wasted feed is not priced anywhere.
- **Evidence class**: source-verified. Severity: **Medium**.
- **Exact fix**: add a feedlot maturity branch to `livestockSaleGate` using persisted state
  (weight at/over `COHORT_MARKET_WEIGHT_KG.feedlot` and `daysSinceBirth` beyond
  `WEAN_MIN_AGE_DAYS.feedlot + COHORT_DAYS_TO_MARKET.feedlot + 14`, or a falling condition trend)
  and set `lateSaleFeedWaste` from it; the existing `applyLateSaleDiscountCents` then prices every
  outlet. If feedlot late sale is deliberately not priced, delete the dead feedlot leg and state
  that in the docs.
- **Positive regression**: broiler late-sale behavior is unchanged (still 5%).
- **Negative regression**: feedlot held 30 days past market weight receives the 5% haircut at
  `send_to_processing`, and a not-late pen receives none.

## FL-05 (Medium) - `remove_manure` prices handling from head x storage days, not stored manure

- **Where**: `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock`;
  `src/farmbench/engine/grazing.ts#manureHandlingEconomics` / `#penManureKgPerDay`.
- **Caller chain**: `manage_livestock action=remove_manure` -> `manureHandlingEconomics({speciesId,
  head, housing, storageDays (default 30), distanceKm (default 2)})` -> cost
  `equipment + haul + labour`; `removedKg = min(availableKg, econ.manureKg)`.
- **Persisted before/after**: `herd.manureKg` falls by `removedKg`; `contractor_expense` is debited
  by a cost computed from `head x 20 kg x storageDays`, independent of `availableKg`.
- **Ledger/NAV effect**: a pen with one day of manure is charged for thirty days (60 head:
  36,000 kg -> ~65,520 c); a pen with 100 days of manure can only clear 30 days per call and is
  charged full price again for the rest. Handling cost does not track mass removed.
- **Evidence class**: source-verified. Severity: **Medium**.
- **Exact fix**: price the removed mass - either add an explicit `manureKg` override to
  `manureHandlingEconomics` or resolve `storageDays = availableKg / penManureKgPerDay(head,
  housing)` before pricing - and post exactly that cost for `removedKg`.
- **Positive regression**: a pen holding exactly 30 days of manure pays the same charge as today.
- **Negative regression**: a pen holding one day pays 1/30; clearing 36,000 kg in two calls costs
  the same total as one call.

## FL-06 (Medium) - Reserve alerts use generic defaults, not the herd's needs

- **Where**: `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` (defaults
  `DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD = 5`, `DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD = 30`,
  `DEFAULT_ALERT_T_MIN_C = 10`); caller
  `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` calls `reserveAlerts(state)`
  with no options.
- **Caller chain**: `buildObservation` -> `domainObservationAlerts` -> `reserveAlerts(state)`.
- **Persisted before/after**: none (read-only), but the alert set is wrong: a feedlot needs
  10 kg/40 L per head, so its published cover days are ~2x/~1.33x too generous, and at the default
  10 C the frozen-water alert can never fire from this path.
- **Ledger/NAV effect**: none directly; it delays the agent's paid water/feed intervention until
  starvation mortality (which does write down value) is closer.
- **Evidence class**: source-verified. Severity: **Medium**.
- **Exact fix**: in `reserveAlerts`, resolve per-herd daily needs from the animal catalog (pass the
  catalog map or per-herd needs) and the day's seeded `tMinC` from `weatherForStateRead`, instead
  of module defaults; `domainObservationAlerts` should pass them.
- **Positive regression**: a feedlot at 6 days of actual feed cover produces no feed alert.
- **Negative regression**: a feedlot at 2.5 days of actual cover (25 kg/head) alerts, and a frozen
  trough at -10 C produces the frozen-water alert.

## FL-07 (Medium) - Graded-carcass lot sale drops the processing-time welfare score

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (`processedWelfareScores` only for `meat-chicken`); writer
  `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`process_livestock` stamps
  `processingQuality.welfareScore` on every lot).
- **Caller chain**: `process_livestock` (whole pen removed, herd row spliced) -> `sell_product`
  -> `welfareHerds = []` -> `welfareScore = null` for graded-carcass -> `welfareMultiplier = 1`,
  even though the lot carries the processing-time welfare snapshot.
- **Persisted before/after**: the lot already holds `processingQuality.welfareScore`; the sale
  read ignores it for graded-carcass.
- **Ledger/NAV effect**: a sub-standard welfare pen escapes the 0.9-1.0 welfare multiplier once it
  is fully processed before sale; for meat-chicken the same bypass is explicitly closed.
- **Evidence class**: source-verified. Severity: **Medium**.
- **Exact fix**: compute `processedWelfareScores` from `lot.processingQuality` for every
  livestock product that carries it (at minimum `graded-carcass`), using the minimum, exactly as
  the meat-chicken branch does.
- **Positive regression**: meat-chicken behavior is unchanged.
- **Negative regression**: a fully processed feedlot pen with welfare 30 sells at the 0.96
  multiplier instead of 1; a partially processed herd still uses the live-herd average.

## FL-08 (Medium) - Herd health/condition NAV adjustment is zero for bought herds

- **Where**: `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`; consumer
  `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (`herdConditionCents`).
- **Caller chain**: `computeNav`/`forcedLiquidationBreakdown` -> `environmentalQualityBreakdown`
  -> for each herd, find the same id in `openingState.livestock`; a feedlot bought mid-run is not
  there -> `livestockNavValueCents` returns `herd.valueCents` -> adjustment 0.
- **Persisted before/after**: none; NAV holds the purchase-cost book value while health/condition
  fall (mortality write-down aside). Forced basis additionally applies a 0 haircut to this bucket.
- **Ledger/NAV error direction**: overstates NAV for a sick or thin pen; a pen whose condition
  improved also gets no credit.
- **Evidence class**: source-verified. Severity: **Medium**.
- **Exact fix**: give a herd with no opening row a state-derived baseline (for example its
  purchase weight/value recorded on the herd) so `livestockNavValueCents` can compare current
  health/condition, or price the herd directly from live weight x market quote for both bases.
- **Positive regression**: an opening herd's adjustment is unchanged.
- **Negative regression**: a bought feedlot whose health falls to 50 shows a negative herd
  condition adjustment in the holding NAV breakdown.

## FL-09 (Medium) - Final sale/processing erases the disposal-compounding clock

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` iterates
  `state.livestock` death movements; removal paths splice the herd at zero head -
  `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (auction,
  processor_delivery), `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
  (`send_to_processing`), `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`
  (`process_livestock`/`cull_livestock`).
- **Caller chain**: death movement on herd -> sell remaining head through any splicing outlet ->
  herd row (and its death movements) gone -> next Night finds nothing stale -> no charge, no
  outbreak risk, no neighbourhood complaint.
- **Persisted before/after**: `herd.movements` with `kind: 'death'` before; absent after; the
  `disposalCompoundedMovementIds` keys remain but are never consulted for a removed herd.
- **Ledger/NAV effect**: the overdue-disposal fine (`disposalCompoundCharge`) and its outbreak
  risk are avoided by emptying the herd, and a later herd starts with a clean disposal slate.
- **Evidence class**: source-verified. Severity: **Medium**.
- **Exact fix**: retain death/disposal obligations at farm level (or keep a zero-head herd row
  until its disposal clock clears) instead of dropping them with the herd row; the existing
  `appendHerdMovement` death rows are the evidence to carry.
- **Positive regression**: a herd with no deaths sells out with no disposal record added.
- **Negative regression**: a death followed by a full auction sale still charges the next
  Night's compounding (or refuses the sale of the last head until disposal is booked).

## FL-10 (Medium) - Transport mortality is retired as sold, not dead

- **Where**: `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`send_to_processing`,
  `removeHeadAndValue(herd, headCount)` while the payout uses
  `transportOutcome.effectiveHead`); `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
  (`processor_delivery`, same split). Contrast
  `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`, which removes
  `transport.mortalityHead` as `dead` and stamps `recordCareTask(..., 'dispose')`.
- **Persisted before/after**: head falls by `headCount` (including animals that died in
  transit); a `processing` movement records all of them; no `death` movement and no disposal
  duty exists afterwards.
- **Ledger/NAV effect**: the dead animals' book value is credited against proceeds in the same
  balanced posting (no imbalance), but the disposal obligation and deadstock gate never see them.
- **Evidence class**: source-verified. Severity: **Medium**.
- **Exact fix**: split the removal - `effectiveHead` sold with proceeds, `mortalityHead` dead
  with a death movement and `recordCareTask(..., 'dispose')` - or persist
  `headAlreadyRemoved`/mortality provenance on the scheduled item. Reuse the `sellLivestock`
  pattern.
- **Positive regression**: a transport with zero mortality posts exactly as today.
- **Negative regression**: a poor 24 h transport with mortality > 0 records a death movement,
  raises the disposal duty and reduces head by sold + dead.

## FL-11 (Low) - Auction outlet for feedlot skips the beef carcass grade

- **Where**: `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
  (`auction`: only `sheepCarcassGradeForHerd` is applied).
- **Caller chain**: `auction` -> `livestockSaleGate` + welfare -> `auctionBookValueCentsPerHead`
  (0.74 dressing x graded-carcass catalog price) -> `auctionSale`. No
  `beefCarcassGradeForHerd` for feedlot.
- **Persisted before/after**: no grade is persisted on the movement or settlement; the same pen
  realizes a different basis at the ring (0.74, ungraded) than at the processor (0.62, graded).
- **Ledger/NAV effect**: an unthrifty but non-quarantined pen can realize the ungraded live value
  at auction even though its carcass grade would be `standard` (28% haircut) elsewhere.
- **Evidence class**: source-verified. Severity: **Low** (the sale gate and welfare multiplier
  still apply; this is a valuation divergence, not an escape from disease/withdrawal gates).
- **Exact fix**: apply the state-derived `beefCarcassGradeForHerd` x `gradeMultiplier` to the
  feedlot auction base as the sheep branch already does, or document explicitly that live auction
  prices live weight and carcass grade applies only at carcass outlets.
- **Positive regression**: sheep auction grading is unchanged.
- **Negative regression**: a standard-grade feedlot auctions at the 0.72 grade factor rather than
  the full live-weight basis.

## FL-12 (Low) - `enableDisposalCompounding` is declared but never read

- **Where**: `src/farmbench/engine/livestock-husbandry.ts` (module declaration and
  `#advanceDisposalCompounding`); only validated by
  `src/farmbench/engine/state/invariants-extra.ts`.
- **Caller chain**: `src/farmbench/engine/finance/lifecycle-night.ts#advanceDisposalCompounding`
  runs the compounding loop unconditionally.
- **Persisted before/after**: the flag is persisted but changes no behavior.
- **Ledger/NAV effect**: none today; a run that sets it false still compounds.
- **Evidence class**: source-verified. Severity: **Low**.
- **Exact fix**: gate the loop on `enableDisposalCompounding === true` (with the flat dispose
  path otherwise) or delete the field, its invariant check and the lat.md sentence.
- **Positive regression**: flag true compounds each night as today.
- **Negative regression**: flag false posts no compound charge and only publishes the preview.

## FL-13 (Low) - Incident `gradeWriteDownShare` has no consumer

- **Where**: `src/farmbench/engine/species-husbandry.ts#applyHerdIncidentTick` computes
  `gradeWriteDownShare`; `#advanceHerdIncidentsNight` never applies it.
- **Caller chain**: fire/spill event -> `seedHerdIncidentsFromEvents` -> `advanceHerdIncidentsNight`
  -> health/condition/feed only.
- **Persisted before/after**: health/condition/feed fall; no lot or herd grade is stamped.
- **Ledger/NAV effect**: a burned pen's carcass keeps its pre-fire grade until sale.
- **Evidence class**: source-verified. Severity: **Low**.
- **Exact fix**: apply the share to affected product lots (or stamp a fire-damaged grade the
  graded-carcass outlet reads) or drop the field from the tick result.
- **Positive regression**: no incident leaves grades untouched.
- **Negative regression**: a severity-40 barn fire on a feedlot lowers the resulting carcass
  grade/payout by the published share.

## FL-14 (Low) - Feedlot nightly manure handling wage is not posted

- **Where**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` Night block guarded by
  `herd.speciesId === 'swine'`; constant
  `src/farmbench/engine/livestock-constants.ts#MANURE_HANDLING_CENTS_PER_HEAD_DAY`.
- **Caller chain**: Night livestock system -> swine-only labour/cash posting. Feedlot manure
  accrues and `remove_manure` charges when cleared, but no nightly handling cost is booked.
- **Persisted before/after**: no ledger entry for feedlot; `manureKg` still rises.
- **Ledger/NAV effect**: feedlot upkeep understated by 1 c/head/day (60 head = 60 c/day,
  ~21,900 c/year) if the constant is meant to be species-wide; if the `remove_manure` contractor
  charge is the intended feedlot cost, the two paths overlap.
- **Evidence class**: source-verified. Severity: **Low** (prior report said Medium).
- **Exact fix**: decide one owner - either remove the swine guard (and discount the removal
  charge), or document the swine-only intent on the constant and in lat.md.
- **Positive regression**: swine still posts its nightly handling.
- **Negative regression**: a feedlot with head > 0 posts the published handling (or no
  double charge exists if removal is chosen as the owner).

## FL-15 (Low) - Buy-time `facilityId` is unadvertised and dead

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` reads
  `facilityId` and writes `herd.facilityId`; the buy schema in
  `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` does not declare it; no engine
  reader consumes `herd.facilityId` (`src/farmbench/engine/manure-management.ts#manureManagementStatus`
  reads `housing.facilityId`).
- **Caller chain**: `buy_livestock(facilityId: facility_beef_confinement_barn)` -> herd field only;
  MMP/CFO status is unchanged unless a housing was built with the facility.
- **Persisted before/after**: `herd.facilityId` set; no other state changes.
- **Ledger/NAV effect**: none (manure facility NAV comes from housings/storage, not the herd field).
- **Evidence class**: source-verified. Severity: **Low**.
- **Exact fix**: either drop the buy-time field, or have `manureManagementStatus` map
  `herd.facilityId` into a facility instance as it does for housings; advertise it in the schema
  if it is meant to be public.
- **Positive regression**: buying with a housing facility still counts it in MMP status.
- **Negative regression**: buying with `facilityId` alone now yields the same MMP status as
  building the housing with that facility.

## FL-16 (Medium) - Direct treatment posts no medicine or veterinary cost

- **Where**: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`.
- **Caller chain**: `manage_livestock action=treat` -> `assessTreatmentPrecision` ->
  `recordTreatment` -> `treatmentPrecision`/`treatments` written; no `postLedgerEntry` for the
  drug or the labour (only the herd-chore overtime guard can charge after 8 chores).
- **Persisted before/after**: treatment and precision records grow; no cash/veterinary expense.
- **Ledger/NAV effect**: cash and NAV are unchanged by treating a sick pen; the only cost is the
  sale block during withdrawal. The disease itself clears on its 14-day clock, so the whole
  disease path can be managed with zero spend.
- **Evidence class**: source-verified. Severity: **Medium**.
- **Exact fix**: price the course from the product rule (`TREATMENT_PRODUCT_RULES`) and post
  `veterinary`/`cash` (or debit a medicine inventory lot) once per treatment id, or document that
  the drug is supplied free and remove the "paid recovery" expectation.
- **Positive regression**: `call_vet` and health-programme vaccination keep their existing fees.
- **Negative regression**: treating a feedlot posts one veterinary expense equal to the product
  rule, and a replayed identical treatment posts nothing more.

## FL-17 (Low) - `processor_delivery` weight bounds are self-referential and readiness is skipped

- **Where**: `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
  (`processor_delivery`: `processorWeightBounds(animalSpec, goalWeight)` without a market
  weight; no `cullClassForHerd` readiness check, unlike `send_to_processing` and
  `process_livestock`).
- **Caller chain**: `manage_livestock action=processor_delivery` -> weight bounds
  `[0.6 x current, 1.4 x current]`, which always contain the current weight -> accepted.
- **Persisted before/after**: head removed and receivable booked for any weight (including an
  underweight pen) as long as welfare/transport pass.
- **Ledger/NAV effect**: the outlet is more permissive than the other two feedlot outlets and
  settles at the 0.74 auction basis, so the same pen has three different gates/prices.
- **Evidence class**: source-verified. Severity: **Low**.
- **Exact fix**: pass `COHORT_MARKET_WEIGHT_KG[herd.speciesId]` to `processorWeightBounds` and
  apply the same feedlot readiness check used by `send_to_processing`; ideally one shared
  processor settlement helper.
- **Positive regression**: a fully finished pen delivers exactly as today.
- **Negative regression**: a 380 kg feedlot is refused as `NOT_READY` (or priced below market),
  matching `send_to_processing`.
