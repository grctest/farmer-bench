# Findings and fixes - chicken farmer

Evidence labels: **source-verified** (read in current source this session), **committed-artifact** (checked-in artifact/lat.md statement), **runtime-probed** (none in this audit), **historical** (prior audit lead only).
Severity: **Critical** = core-loop blocker, state corruption, harness crash, or money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction; **Low** = localized schema/document/helper drift.

No Critical finding was confirmed. Prior chicken-farmer report ids are referenced where a finding confirms or supersedes one (historical lead only).

---

## CHK-01 - Registered layer program can only reduce egg output (High)

- **Evidence class:** source-verified. Confirms prior CHK-01.
- **Where:** `src/farmbench/engine/poultry.ts#layerProductionFactor`, `#layerLayMultiplier`, `#layerAgeFactor`; consumed by `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` (lines 566-575); `src/farmbench/engine/livestock-sale-gate.ts` consumers of shell quality via `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`.
- **What:** The registered branch multiplies the base rate by `min(1, layingHead/headAfterFox)` and by a bird-weighted average of `lightFactor x shellFactor x ageFactor`, each in `[0,1]`; a molting batch is fixed at 0.15. The seeded registration batch starts at 0.85 (age factor at mature day 0), reaches 1.0 only at 150 mature days, then tapers to 0.6. Placed cohorts start at 12 h light (0.5) and 96% shell (0.96). The unregistered branch receives none of these factors. Registration therefore cannot raise egg output and normally lowers it; the sale-side shell multiplier lowers egg price too.
- **Why it matters:** the advertised opt-in layer programme (photoperiod, shell, molt) is economically dominated by ignoring it. This is not a dead loop - it runs - but the intended production variable moves the wrong way, and the prompt's own notes list it as still open.
- **Exact fix:** in `layerProductionFactor`, normalize by the maximum attainable factor for the flock's age (`ageFactor` peak) or give registered flocks a persistency premium so the expected multiplier at full light/health is `>= 1` versus the unregistered baseline. Keep the `layingHead/head` cap. Alternatively, apply the same age/light factors to the unregistered baseline so registration is not a penalty.
- **Positive regression:** register a mature 60-head layer flock at 14 h light and assert daily egg units are `>=` the unregistered same-flock baseline, with the age taper as the only reduction.
- **Negative regression:** a flock at 8 h light must still lay far less than one at 14 h, and `layingHead` must never exceed herd head.

---

## CHK-02 - Forced molt is net-negative and never resets the lay curve (High)

- **Evidence class:** source-verified. Prior CHK-02 (historical, Medium) confirmed and raised.
- **Where:** `src/farmbench/engine/poultry.ts#startForcedMolt` (2,500c, shell -6), `#advanceLayerProgramNight` (lines 849-865: after 45 days delete molt stamps, shell +4), `#layerProductionFactor` (molt -> 0.15), `#layerAgeFactor` (unchanged by molt).
- **What:** During the 45-day window output is 15%. At recovery the stamp is deleted and shell rises by 4 (net -2 from the molt), but the placement-based age curve is untouched, so the flock never returns to a higher laying level; it returns to the same or lower point on the same declining curve. The molt costs 2,500c and about 38 lost lay-days per bird.
- **Why it matters:** the action is advertised as a persistency reset (`livestock.md`: "a forced molt is a priced persistency reset") but it can never pay back. It is also recommended by `poultryFlockObservation` whenever a laying batch exists (CHK-15).
- **Exact fix:** persist a `layCycleStartYearIndex/layCycleStartDay` (or `persistencyResetDays` offset) on the batch at molt recovery and have `layerAgeFactor` measure from that stamp; restore shell quality to at least its pre-molt value. If that is not intended, remove the "persistency reset" claim, remove molt from next-action hints, and price it as a shell treatment.
- **Positive regression:** molt a late-cycle flock, advance 45+ nights, and assert the post-recovery daily multiplier exceeds the pre-molt multiplier by a documented margin and that 2,500c posted exactly once.
- **Negative regression:** a batch already molting returns `ALREADY_MOLTING` with no second charge; a two-batch herd without `batchId` returns `BATCH_REQUIRED` and no charge.

---

## CHK-03 - On-farm processing over-values meat versus the processor outlet (High)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` (lines 160-195) called from `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`process_livestock`, lines 1332-1341); compared with `src/farmbench/tools/registry/markets.ts` (`send_to_processing`, lines 1688-1725).
- **What:** For lb-priced products the process lot quantity is `head x avgWeightKg / KG_PER_LB` - live weight - and is valued at the full meat price. The processor outlet applies a dressing share (broiler 0.72, swine 0.74, feedlot 0.62). The process outlet also charges no processing fee, needs no processor slot, and skips processor acceptance, transport settlement and standing. One 3.5 kg broiler yields 1,003c at the process outlet versus 722c at the processor (before welfare/transport terms).
- **Why it matters:** the same birds are worth ~39% more through the less-gated outlet, so the benchmark rewards avoiding the realistic processing chain. It is economically exploitable and materially misleading. It is not a cash mint in the strict sense (feed and grow-out time are still paid), but it is the largest confirmed valuation gap in the loop.
- **Exact fix:** pass a species dressing share into `livestockProductLotAmounts` for meat products (broiler 0.72, swine 0.74, feedlot 0.62) from a single engine constant shared with `send_to_processing`, and/or charge the processor fee and capacity on `process_livestock`. Reject a caller-supplied dressing share as ignored.
- **Positive regression:** process 100 mature broilers and assert the minted meat lb equals `send_to_processing` carcass lb for the same herd within grade terms; the two lot values must be within the published grade band.
- **Negative regression:** a caller `dressingPct`/`yieldPct` argument is echoed as ignored and does not change the lot quantity.

---

## CHK-04 - Purchased restock head never joins the poultry cycle (High)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (merges into the first herd of the species; never writes `poultryCycle`); `src/farmbench/engine/poultry.ts#layerProductionFactor` (`layingHead = min(head, totalBirds)`); `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (apportions head to batches only on removal).
- **What:** After registration, buying more layers raises `herd.head` but not the batch bird counts. Total egg units become `base x layingHead`, so the new birds add no eggs, while feed, water and mortality scale with head. Every restock is a pure cost until a hatchery cohort matures. Buy also merges into the first herd of the species, so a second flock cannot be formed as a separate herd.
- **Why it matters:** the normal acquisition path silently defeats the programme; an agent that registers early and then buys more pullets loses money without any rejection or warning.
- **Exact fix:** in `buyLivestock`, when the target herd has a `poultryCycle`, enroll purchased layer head into a laying batch (append a batch seeded like `registerPoultryCycle`, or extend the oldest laying batch's `birdCount` and stamp placement), and apportion the denominator so head outside the cycle does not dilute laying. Alternatively cap the production denominator at batch head (`layingHead/max(1,totalBirds)`) and refuse or warn on unenrolled head.
- **Positive regression:** register 60 layers, buy 60 more, and assert total daily egg units roughly double and a warning/enrollment record names the new head.
- **Negative regression:** buying 60 broilers must not create a laying batch on the layer herd, and a herd with no cycle is unchanged.

---

## CHK-05 - No fixed-seed poultry-only margin; economic result unestablished (High)

- **Evidence class:** committed-artifact (absence) + historical lead. Prior CHK-03.
- **Where:** `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS` (no poultry-only driver); `docs/reference/scripted-year-baseline.json` (mixed scripted year); no committed poultry-only baseline.
- **What:** The only committed economic anchor is a mixed-enterprise scripted year that is unprofitable on its published seeds. No authorized runtime probe was run this audit, so persona profitability is unknown. Source arithmetic in stage 8 is a ceiling with assumptions, not evidence.
- **Why it matters:** the persona's core question - can a chicken farmer turn a profit over 365 days - cannot be answered from the repository.
- **Exact fix:** add a poultry-only lifecycle driver (buy layers, register/light/collect/sell eggs; a broiler batch through process or processor) and a committed paired baseline with a provisional band, following the existing driver pattern.
- **Positive regression:** the poultry driver runs 365 days to a terminal state, invariants hold, and NAV is reported with `basis: provisional-interim`.
- **Negative regression:** the no-op run still returns its frozen golden hash and a non-finite opening NAV raises.

---

## CHK-06 - `set_eggs` planning feedback is dropped at the tool surface (Medium)

- **Evidence class:** source-verified. Contradicts the "resolved" note at the agent surface.
- **Where:** `src/farmbench/tools/registry/poultry.ts` (lines 168-183) vs `src/farmbench/engine/poultry.ts#setIncubatorEggs` return (`batchesPlanned`, `expectedPlacementDays`).
- **What:** The engine computes and returns the planned batch count and expected placement days, but the tool handler returns only `{ id, eggs }`. The remediation is present in `PoultryResult` but not in what an agent sees.
- **Why it matters:** the agent cannot plan placement/housing from the response and must re-read status; the claimed fix does not reach the public surface.
- **Exact fix:** in `poultryToolEntries`'s `set_eggs` branch, forward `batchesPlanned` and `expectedPlacementDays` (and `costCents`) from `result.data`.
- **Positive regression:** setting 1,200 eggs returns `batchesPlanned: 3` and three expected placement dates.
- **Negative regression:** a 13th pipeline batch is refused with the capacity detail and no cash moves.

---

## CHK-07 - `manage_poultry status` lay multiplier disagrees with live production (Medium)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/tools/registry/poultry.ts` (line 265: `layMultiplier: layerLayMultiplier(batch)`).
- **What:** `layerLayMultiplier` is called without the clock (so `layerAgeFactor` returns 1) and without the molt suppression (`0.15`) that `layerProductionFactor` applies. A molting or late-cycle flock reports a higher multiplier than it produces.
- **Why it matters:** the status read is the agent's main feedback for lighting/molt decisions; it can say a flock is at 1.0 while it is at 0.15.
- **Exact fix:** publish a per-batch projection from one shared helper (e.g. `layerBatchProjection(batch, clock)` used by both `layerProductionFactor` and the status handler), including `moltSuppressed` and the age factor.
- **Positive regression:** a molting batch's status multiplier is 0.15 and matches `layerProductionFactor`.
- **Negative regression:** an incubating batch still reports no lay multiplier and is not counted as laying.

---

## CHK-08 - Egg collect/sell hints name wrong or incomplete tools (Medium)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/engine/poultry.ts#poultryNextActions` (lines 1116-1133); `src/farmbench/engine/observe-alerts.ts` (lines 4245-4252).
- **What:** Egg inventory is announced with `enablingTool: 'manage_livestock action=sell'`, but `manage_livestock action=sell` sells live animals (`sellLivestock`), not eggs; eggs sell through `sell_product product=eggs`. The collect hint is `manage_livestock action=collect` without the required `product` argument. The herd `eggLay.enablingTool` is `perform_species_chore action=collect_eggs`, but `perform_species_chore` reads `choreId`/`chore`, not `action`, and that chore also refuses unregistered flocks (CHK-19).
- **Why it matters:** text-only agents follow these hints; two of them cannot succeed as written.
- **Exact fix:** in `poultryNextActions`, use `enablingTool: 'sell_product'` (with `enablingArgs: { product: 'eggs' }`) and `enablingTool: 'manage_livestock action=collect product=eggs'`. In `observe-alerts.ts`, use `perform_species_chore` with `enablingArgs: { choreId: 'collect_eggs' }` or `manage_livestock action=collect product=eggs`.
- **Positive regression:** every published hint resolves to a registered tool and to an argument key that tool reads.
- **Negative regression:** a hint naming an unknown action still fails the enabling-tool integrity check.

---

## CHK-09 - Species chores bypass crew-hour and herd-chore capacity (Medium)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (flat labour posting, lines 553-569); `src/farmbench/engine/herd-work.ts#recordDirectHerdChore`; `src/farmbench/tools/registry/animal-care.ts` husbandry crew-hour gate (lines 443-525).
- **What:** `husbandry_task` and `manage_livestock` reserve crew hours / count against `HERD_CHORE_PHASE_CAP` (8) with overtime pricing. `perform_species_chore` does neither: its only bound is one claim per chore per phase. It also does not echo a supplied `skill` as ignored on success.
- **Why it matters:** capacity is the persona's core operational constraint; a route that escapes it makes the labour model inconsistent and lets an agent book unlimited chores across a phase (bounded only by the number of chore kinds).
- **Exact fix:** route poultry chores through `recordDirectHerdChore` (or the same phase-hour gate as `husbandry_task`) and include the resulting `choreCount`/`overtimeCents` in the result; echo ignored `skill` on every branch.
- **Positive regression:** the ninth direct chore in one phase posts the overtime charge and reports `choreCapacityBound: true`.
- **Negative regression:** a chore rejected for `WRONG_SPECIES` consumes no capacity and posts no ledger entry.

---

## CHK-10 - `husbandry_task deworm` records no treatment or withdrawal (Medium)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/tools/registry/animal-care.ts` (`husbandry_task`, `CARE_TASK_SPECS.deworm` at `src/farmbench/engine/care.ts` lines 91-96); compare `src/farmbench/tools/livestock/registry-livestock-parasites.ts` (line 155, 48 ticks) and `src/farmbench/engine/herd-work.ts` (line 540, 56 ticks).
- **What:** The deworm route records a care task and +1 health but never calls `recordTreatment`, so no withdrawal clock is written and the sale gate stays open. The same act through the parasite or herd-work path blocks sale for 48/56 ticks.
- **Why it matters:** a farmer can deworm and sell eggs/meat immediately; residue withdrawal is a hard food-safety gate and the outlets disagree.
- **Exact fix:** in the `deworm` branch of the husbandry handler, call `recordTreatment(herd.id, product, ticks, withdrawalTicks, ...)` with the shared parasite withdrawal constant and append the treatment to the herd (or delegate to `handleParasiteActions`).
- **Positive regression:** deworm via `husbandry_task` blocks a live and product sale for the published withdrawal and the countdown appears in `get_herd_status`.
- **Negative regression:** a care task with no drug (bedding) writes no treatment and does not block sale.

---

## CHK-11 - Water test persists caller-supplied quality and heater values (Medium)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock` (lines 2178-2181: `nitratePpm`, `salinityPpt`, `heated` from input), persisted into `herd.waterQuality` and read by `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd`.
- **What:** A paid test accepts the sample values from the caller instead of deriving them from state or a seeded lab draw; `heated: true` sets the frozen fraction to zero regardless of weather or whether a heater exists. A caller can therefore clear frozen/undrinkable water for the 4,500c test fee.
- **Why it matters:** caller-forged values feed production and mortality, and the persisted flags outlive the call.
- **Exact fix:** derive `heated` from the water system's effective heater (`waterSystemStatus.heaterEffective`) and draw nitrate/salinity from a seeded lab stream keyed by herd/year/day; echo any caller values in `ignoredArgs`.
- **Positive regression:** a paid test on a frozen, unheated trough still reports a non-zero frozen fraction.
- **Negative regression:** caller `nitratePpm: 0` cannot overwrite a persisted unsafe result; the value is echoed as ignored.

---

## CHK-12 - Duplicate poultry alerts and missing enabling tools (Medium)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/engine/observe-views.ts#buildObservationTail` (lines 5063-5064 merges both `poultryAlerts` and `poultryNextActions`); `src/farmbench/engine/poultry.ts#poultryAlerts` (place alert lines 956-961 has no `enablingTool`); `src/farmbench/tools/registry/poultry.ts` (`status` returns alert ids only).
- **What:** The same condition (e.g. chicks needing placement) is published twice with different ids (`poultry:place:*` and `poultry:next:place:*`). The place/hatch/molt/shell alerts carry no enabling tool, and status discards message/severity/tool.
- **Why it matters:** alert noise and missing next-step guidance are material friction in a text-only loop.
- **Exact fix:** keep one source (fold `poultryAlerts` into `poultryNextActions` or de-duplicate by condition key), add `enablingTool` to every alert, and return full alert objects from status.
- **Positive regression:** one rearing batch produces exactly one place alert carrying `manage_poultry action=place`.
- **Negative regression:** distinct conditions (place vs light) still produce distinct alerts.

---

## CHK-13 - `expectedPlacementDays` ignores year rollover (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/poultry.ts#setIncubatorEggs` (line 386: `clock.day + INCUBATION_DAYS`).
- **What:** A set on day 350 reports day 371; the day field is 1..365 and the year index is dropped.
- **Why it matters:** planning a placement date in late December is wrong by a year boundary.
- **Exact fix:** return `{ yearIndex, day }` or absolute ordinals from `dateFromOrdinal(clock.yearIndex*365 + clock.day + INCUBATION_DAYS)`.
- **Positive regression:** day 350 reports yearIndex+1, day 6.
- **Negative regression:** day 10 still reports day 31 of the same year.

---

## CHK-14 - `MANAGE_LIVESTOCK_ACTIONS` is dead and incomplete (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts` (line 3597). No callers outside the file; the tool description in `livestock.ts` is the real advertisement.
- **What:** The constant omits handler-supported actions (`fec_test`, `drench`, `housing_check`, `programme_status`, `manage_feed_safety`) and includes actions that are only aliases. Because `manage_livestock` has no input schema, unreachable-looking actions still dispatch.
- **Why it matters:** the published enum and the handler disagree; an agent reading the description cannot discover the parasite controls.
- **Exact fix:** build the tool description/schema from the constant, or delete it and publish the actual dispatch table; add the missing actions.
- **Positive regression:** every action the dispatch chain handles is advertised, and an unknown action returns `VALIDATION_ERROR`.
- **Negative regression:** an alias (`famacha_score`) still routes as documented.

---

## CHK-15 - Molt recommended on any laying flock (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/poultry.ts#poultryFlockObservation` (lines 1027-1049).
- **What:** `daysToMolt` is 0 whenever a laying batch exists, so `enablingAction` becomes `manage_poultry action=molt` for a young, high-producing flock whenever no molt is active - the exact action that is net-negative (CHK-02).
- **Why it matters:** the observation actively steers the agent into the dominated action.
- **Exact fix:** base the molt recommendation on the age/persistency band (e.g. multiplier below a published threshold and past a minimum age), or remove it until molt resets the curve.
- **Positive regression:** a late-cycle flock gets the molt hint; a freshly registered flock does not.
- **Negative regression:** a flock already molting reports recovery remaining, not another molt.

---

## CHK-16 - Batch bird counts drift above live head after mortality (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock.ts#updateLivestock` (head falls, `poultryCycle` unchanged); `src/farmbench/engine/livestock-value.ts#withUpdatedBatchCounts` (only on removal); `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` (no batch/head check).
- **What:** Nightly deaths reduce `herd.head` but not `batch.birdCount`, so status and observation can show more birds in batches than are alive. `layerProductionFactor` caps at head, so this cannot mint eggs, but it is hidden state drift.
- **Why it matters:** molt/placement/compaction decisions read stale counts, and the invariant does not notice.
- **Exact fix:** apply a mortality apportionment patch in the livestock tick (reuse `withUpdatedBatchCounts` with the post-mortality head) and add `sum(birdCount) <= head` to `assertPoultryState`.
- **Positive regression:** after a mortality event the sum of batch bird counts equals herd head.
- **Negative regression:** a hand-built state with more batch birds than head fails closed.

---

## CHK-17 - `collect_eggs` chore is dominated by the free `manage_livestock collect` (Medium)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`collect_eggs`, 700c, capped at `floor(layingHead*0.08)` dozen) vs `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (no fee, draws all accrued units).
- **What:** Both draw the same persisted egg bucket, but the chore costs 700c and collects at most 8% of head in dozens per day, while the direct collect is free and takes everything.
- **Why it matters:** the advertised chore is strictly worse and the agent has no signal which route to use.
- **Exact fix:** either remove the egg chore or make it the automated/worker-scoped route with a real benefit (e.g. it can run while the owner is elsewhere and it applies the cold-chain/grade stamps); at minimum make the direct collect charge the same labour and cap.
- **Positive regression:** whichever route is advertised prices and collects the same units.
- **Negative regression:** a second draw in the same day still cannot double-collect the bucket.

---

## CHK-18 - `manage_predation action=dispose` charges without adding a disposal record (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/predation.ts#chooseDisposalMethod` (pays first, then `recordDisposalCareTask`).
- **What:** `recordCareTask` is a no-op when a `dispose` task was already claimed this tick, but the fee was already posted; the action also succeeds with no dead stock. A second call in the same tick pays twice with no extra clock benefit.
- **Why it matters:** small cash leak and a misleading success.
- **Exact fix:** check `careTaskClaimedThisTick` and `uncollectedCarcassCount` before paying; return `PRECONDITION_FAILED` with no ledger write.
- **Positive regression:** disposing two carcasses requires two paid calls on different ticks/days.
- **Negative regression:** a first disposal still clears exactly one carcass.

---

## CHK-19 - `FLOOR_EGG_DEGRADED` names a chore that refuses unregistered flocks (Medium)

- **Evidence class:** source-verified (new).
- **Where:** `src/farmbench/engine/species-husbandry.ts#floorEggNightPatch` notice text ("perform_species_chore chore=collect_eggs") and `#performSpeciesChore` collect branch (`layerProductionFactor(herd).layingHead <= 0` -> `PRECONDITION_FAILED` for an unregistered layer flock); `src/farmbench/engine/poultry.ts#layerProductionFactor` returns zero when `poultryCycle` is absent.
- **What:** Unregistered layer flocks accrue eggs and suffer floor-egg aging, but the advertised collection chore refuses them ("no active laying batch"). The only working route is `manage_livestock action=collect product=eggs`, which the notice does not name.
- **Why it matters:** the recovery message points at a dead end for the default (unregistered) flock.
- **Exact fix:** in the collect branch, fall back to `herd.head` as laying head when no cycle is registered (the flock still lays through the generic path), or name `manage_livestock action=collect product=eggs` in the notice.
- **Positive regression:** an unregistered flock with accrued eggs can collect through the advertised route.
- **Negative regression:** a flock with no accrued units still returns `INSUFFICIENT_PRODUCTION`.

---

## CHK-20 - Procedure-history multiplier is not applied at every poultry outlet (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; callers `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (line 2617) and `#sellLivestock` (line 2797); `src/farmbench/tools/registry/markets.ts` (`send_to_processing` layer/broiler payout, lines 1709-1711).
- **What:** The procedure multiplier prices live sales and the beef/dairy processor quote, but layer/broiler processor delivery pays the catalog per-head/per-lb value without it, and the processed-lot `sell_product` path does not apply it either. A flock with a calving/health complication is docked at one outlet and not another.
- **Why it matters:** the same flock history should not be priced differently by choosing an outlet; the drift is local and bounded, so Low.
- **Exact fix:** apply `procedureAdjustedSaleCents` once in the shared per-head/per-lb settlement used by `send_to_processing` and the processed-lot sale, or document explicitly which outlets are procedure-priced.
- **Positive regression:** the same herd's quote and settlement agree within rounding across live, processor and product outlets.
- **Negative regression:** a clean procedure history stays at the base price (multiplier 1).

---

## Summary

| Severity | Findings |
|---|---|
| Critical | none |
| High | CHK-01, CHK-02, CHK-03, CHK-04, CHK-05 |
| Medium | CHK-06, CHK-07, CHK-08, CHK-09, CHK-10, CHK-11, CHK-12, CHK-17, CHK-19 |
| Low | CHK-13, CHK-14, CHK-15, CHK-16, CHK-18, CHK-20 |

Resolved-in-prompt items re-checked: `set_eggs` multi-batch planning is implemented in the engine but **not surfaced by the tool** (CHK-06); caller-forged husbandry skill is not read (but is not echoed on success, CHK-09); unified `livestockSaleGate` is used by every outlet traced, with the noted valuation (not gate) disparity (CHK-03).
