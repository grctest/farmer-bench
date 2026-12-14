# Digest C41a - scenario-perspectives
Scope: 11 audits (agent-readiness-v6). Severity totals: C1 H13 M22 L24 I0.
Audits digested: routine-procedures, seasonal-hiring, seed-production, seed-supply-refuge, seedbed-plant-population, small-ruminant-sheep-lamb, solo-diy, specialist-consultant-second-opinion, species-chore-steward, spray-ticket-writer, sprayer-hygiene

## Clusters

### K1. Certified seed product loop does not exist (C1; 1 finding across 1 audit)
- Root cause: `SeedLotState` is written only by a seed order (`certified: !saved`) and an emergency replant; harvest completion writes ordinary grain lots with a `germinationPct` field, and no registered tool sells or conditions seed. The persona's certified-seed SKU can never become inventory or cash.
- Modules/files: crop-completion-harvest, input-market, foundation-seams (`SeedLotState`); `inputsToolEntries` (only `relicense_seed` is seed-named); `identityPreservedSettlementCents` settles bushel commodity lots.
- Representative findings: `seed-production-farmer#F99-01` - no way to produce, condition or sell certified seed
- Fix sketch: add a `condition_seed` action that converts a harvested lot into a certified `SeedLotState` (purity/germination/vigor from harvest tests plus a certification record); add a seed sale channel or seed-grower programme in `markets.json`/`specialty-contracts.ts`; carry it into NAV.
- Acceptance: positive - a harvested barley lot is conditioned, sold to a seed buyer and cash/inventory post once; negative - an uncertified or contaminated lot is refused and a grain sale of the same lot is unchanged.
- Priority: P0 - the persona's entire product cannot exist; the run is indistinguishable from a grain run.

### K2. Saved-trait-seed licence breach: non-idempotent fine and unreachable relicense (H2 M1; 3 findings across 2 audits)
- Root cause: `postStewardshipFine` posts cash with no once-key or lot id, while `relicense_seed` requires a `seed_receipt:<lotId>` application string that no tool or engine path ever writes. A refused trait-seed plant charges 50,000 c every retry and the licence can never be cleared.
- Modules/files: specialty-contracts (`#postStewardshipFine`, `#SAVED_TRAIT_SEED_FINE_CENTS`); `registry/inputs.ts#relicense_seed`; registry-work-order-planting; varieties (`#seedLotPlantingEligibility`).
- Representative findings: `seed-supply-refuge-farmer#S-01` - relicense can never succeed and the fine re-charges; `seed-production-farmer#F99-02` - stewardship fine not idempotent per lot; `seed-production-farmer#F99-04` - relicense relies on an untyped application-string receipt
- Fix sketch: mint the receipt when the licence is purchased (paid `order_input` line writes `seed_receipt:<lot>`), stamp the fine once per lot (`fine_posted:<lot>` or a lot field), and model the receipt as a typed record; alternatively remove `relicense_seed` and route the lot to disposal with an honest code.
- Acceptance: positive - after the licence purchase `relicense_seed` clears once and the plant succeeds; a second blocked attempt posts no second fine; negative - an unlicensed lot is still refused and a licensed lot is never fined.
- Priority: P0 - repeated cash charges on retry plus an unrecoverable saved-seed dead end.

### K3. Night emergency settlement is caller-authored and unkeyed (H2 L1; 3 findings across 2 audits)
- Root cause: the Night resolver updates only the bond and a notice, settling no stock/product losses or overtime cash, while the public resolver trusts caller `wageCentsPerHour`/`hoursNeeded`, has no once-key and bypasses the union-advice gate that payroll enforces.
- Modules/files: labor-system (`#resolvePersistedNightEmergencies`); `registry/labor.ts` (`#resolve_night_emergency`, `#hire_worker`); consultation (`unionRepLabourBlock`).
- Representative findings: `seasonal-hiring-farmer#SH-03` - Night path settles no losses or overtime; `seasonal-hiring-farmer#SH-04` - resolver trusts wage/hours and has no once-key; `specialist-consultant-second-opinion-farmer#F111-05` - hire and night-emergency wage paths bypass the union gate
- Fix sketch: reuse the tool's settlement helpers in the Night resolver for `stockLostHead`, `productLostUnits`, `repairBillCents` and overtime `labor`/`cash`; derive hours from `NIGHT_EMERGENCY_HOURS` and wage from the bound worker; refuse an existing kind/year/day notice; call `unionRepLabourBlock` on both wage-bearing branches.
- Acceptance: positive - a second same-day call returns `ALREADY_RESOLVED` with no state change, and an uncovered burst pipe at Night posts the repair bill; negative - a covered cooler failure debits overtime once and keeps product.
- Priority: P1 - losses can be skipped, an emergency cleared for 2 cents, or losses repeated.

### K4. Hiring-market levers are caller-declared (H2 M1; 3 findings across 1 audit)
- Root cause: `seasonPhase` and `noShowProb` come from the caller; the declared phase drives pool size, surge multiplier and cost while being echoed as "ignored", and no-show odds can undercut the reliability score. Timing profitability is unestablished.
- Modules/files: `tools/registry/labor.ts` (362-400, 552-608, 673-677); labor-system.
- Representative findings: `seasonal-hiring-farmer#SH-01` - caller-declared season phase prices hiring; `seasonal-hiring-farmer#SH-02` - no-show odds caller-authored with no market ceiling; `seasonal-hiring-farmer#SH-10` - timing levers partly caller-authored (economic)
- Fix sketch: always derive the phase from the clock (or refuse a mismatch) and drop the false `ignoredArgs` entry; floor `noShowProb` at `1 - reliabilityScore` and echo the discarded value.
- Acceptance: positive - a planting-window hire with a bogus off-peak phase is priced 1.35x and reports the clock phase, and `{reliability 0.6, noShow 0}` persists 0.4; negative - an off-peak hire keeps 1x and the 12-16 pool, and an explicit 0.5 stays 0.5.
- Priority: P1 - peak pricing can be dodged and worker reliability misrepresented.

### K5. Sprayer-hygiene records are a parallel collection to real state (H2 M1; 3 findings across 1 audit)
- Root cause: storage, pollinator-notice and changeover records are separate from the lots actually sprayed and from registered apiaries. `apiaryId` is stored verbatim and ignored by coverage, delivered pesticide lots carry no expiry while storage records carry arbitrary shelf life, and registration is opt-in so compliance depends on choosing the stricter path.
- Modules/files: `engine/sprayer-hygiene.ts` (`#notifyPollinators`, `#pollinatorNoticeActive`, `#inventoryPesticide`, `#storageEfficacyFactor`, `#recordSprayResidue`, `#changeoverReason`); `registry/sprayer-hygiene.ts`; registry-work-orders; input-market.
- Representative findings: `sprayer-hygiene-farmer#S36-R1` - pollinator coverage invented from an unvalidated apiary id; `sprayer-hygiene-farmer#S36-R2` - stored pesticide is a parallel record unlinked from sprayed inventory; `sprayer-hygiene-farmer#S36-R3` - unregistered sprayer has no changeover gate
- Fix sketch: validate `apiaryId` against `state.apiary` and match (field, apiary, date) in `pollinatorNoticeActive`; put catalog expiry on delivered crop-protection lots and consume it in `sprayEfficacyMultiplier`; derive changeover from spray history or refuse spraying from unregistered machines with an enabling `manage_sprayer register`.
- Acceptance: positive - an unknown apiary returns `UNKNOWN_ID` and a bloom spray with no matching notice takes the 0.9 cut; a 200-day-old lot shows efficacy below 1; an unregistered machine with a prior herbicide load refuses an insecticide load; negative - a valid in-date notice covers with no cut, fresh stock reports 1, and a never-used sprayer allows its first load.
- Priority: P1 - hygiene/compliance can be gamed or silently skipped.

### K6. Spray-ticket controls are caller-authored, not label-anchored (H1 M3 L2; 6 findings across 1 audit)
- Root cause: ticket fields are all optional unless strict policy; stop cutoff and buffer are checked only finite/non-negative; read-back identity is unvalidated; stop pause is gated on a caller flag; and the scheduler advice tells the agent to raise the cutoff.
- Modules/files: `spray-ticket-terms.ts` (`#extractSprayTicketFields`, `#parseSprayStopRule`, `#parseSprayReadBack`); `registry-work-orders.ts#createSprayWorkOrder`; `scheduler/index.ts` (643-663, 1076-1080, 1390-1410).
- Representative findings: `spray-ticket-writer-farmer#SP-01` - blank/vague tickets book and run; `spray-ticket-writer-farmer#SP-03` - stop cutoff unbounded and self-declared; `spray-ticket-writer-farmer#SP-04` - caller buffer buys drift immunity; `spray-ticket-writer-farmer#SP-09` - in-flight stop pause is caller-flag-only
- Fix sketch: default `ticketPolicy` to strict for `spray_field` with an explicit advisory opt-out, require `stopRule` and a positive `bufferM`, cross-check cutoff against label wind authority and persist the effective cutoff, clamp `bufferM` to the label buffer, validate read-back day/operator, enforce the stop rule by default, and rewrite the pause advice.
- Acceptance: positive - a spray with product/rate but no ticket is refused `INCOMPLETE_TICKET`, a cutoff above the label limit is refused, and `bufferM: 1e9` is clamped; negative - a scripted advisory run books unchanged (hash unchanged) and an order with no cutoff is never paused.
- Priority: P1 - the persona's core control has no default teeth, with drift/compliance exposure.

### K7. Planting pipeline trusts caller identity, drops setup validation, lacks stand defaults and double-pays partial seed (H1 M2 L1; 4 findings across 1 audit)
- Root cause: the zoned path accepts a caller `seedSkuId` as lot identity for the programme gate and persists it; planter setup is substring-validated and not copied on the zoned path; no catalog-default target population is stamped, so thin-stand/replant alerts are dead by default; partial seed stock is not consumed while full provisional cash is charged.
- Modules/files: `registry-work-order-planting.ts` (`#createZonedPlantingWorkOrder`, `#resolveSeedInventory`, `#postPlantingSeedExpense`); `crop-completion.ts#applyPlantCompletion`; `phenology.ts#createCropStand`; observe-alerts.
- Representative findings: `seedbed-plant-population-farmer#F-SP-01` - zoned planting trusts caller `seedSkuId` at the programme gate; `seedbed-plant-population-farmer#F-SP-02` - no catalog-default target population; `seedbed-plant-population-farmer#F-SP-03` - planter validation substring-based and dropped on zoned path; `seedbed-plant-population-farmer#F-SP-04` - partial seed inventory not consumed, full cash charged
- Fix sketch: derive the SKU from the seed lot exactly as the whole-field path and echo caller values as ignored; validate plate/meter against the catalog and fan setup fields into each zone's effectData (or reject/echo); derive the default target from the crop catalog in `applyPlantCompletion`; consume `min(matchingSeedQty, seedUnits)` and charge only the remainder.
- Acceptance: positive - an unapproved corn lot with `seedSkuId: 'seed-corn'` is refused naming the real SKU; default corn planting with 60% emergence raises the alert naming `get_replant_advice`; 100 units ordered with 50 in stock posts 50 inventory credit and 50 cash; negative - an approved lot plants with stored SKU equal to its productId, a 95% stand raises no alert, and full stock posts no cash.
- Priority: P1 - a compliance gate is bypassable and cash is double-paid.

### K8. Specialty seed programme gates fail open or are unreachable (H1 M1; 2 findings across 2 audits)
- Root cause: `seedSkuGateMet` returns true when the programme id is undefined, so an unlinked plant bypasses the approved-SKU gate; conversely no programme document list contains a refuge record, so the refuge gate can never activate and the planting-side checks are unreachable, while an attested order-time shortfall only warns and later forfeits the premium.
- Modules/files: specialty-contracts (`#seedSkuGateMet`, `#SPECIALTY_PROGRAMME_TERMS`); input-market (`#refugeRequirementForSeedProduct`, `#refugeOrderGate`); markets-specialty; registry-work-order-planting.
- Representative findings: `seed-production-farmer#F99-03` - SKU gate fails open without a programme id; `seed-supply-refuge-farmer#S-02` - refuge gate can never activate and the planting check is unreachable
- Fix sketch: fail closed for trait-bearing or IP-flagged seed with an unknown programme (or require a programme id on any approved-SKU lot); add a refuge document/identity requirement to at least one trait programme or drop the refuge surface; make the order-time gate fail closed on a short attested share.
- Acceptance: positive - planting an IP seed lot with no programme is refused with a specific code, and a refuge-requiring order without 20% refuge returns `REFUGE_REQUIRED`; negative - non-IP seed plants normally and a non-refuge product orders without refuge args.
- Priority: P1 - isolation/purity obligations are dodgeable or unenforceable.

### K9. Species/husbandry handlers duplicate engine authority (H1 M2 L1; 4 findings across 3 audits)
- Root cause: tool handlers implement partial copies of engine procedure logic - a chore with no effect branch, interval guards living only in alerts, a direct drench with a literal withdrawal and no once-guard, and divergent species-refusal codes - so the same action behaves differently by entry path.
- Modules/files: species-husbandry (`#SPECIES_CHORES`, `#performSpeciesChore`); `registry-livestock-parasites.ts#handleParasiteActions`; herd-work (`#runDrenchDecision`); registry-livestock-husbandry; routine-husbandry (`#procedureAllowsSpecies`).
- Representative findings: `species-chore-steward-farmer#F1` - `mortality_pickup` is a paid no-op; `species-chore-steward-farmer#F2` - chore intervals advisory at execution; `small-ruminant-sheep-lamb-farmer#F12-03` - direct drench bypasses catalog rules, uses literal withdrawal, no once-guard; `routine-procedures-farmer#RP-03` - species refusal codes differ between handler and engine
- Fix sketch: route chores through shared helpers (`recordCareTask(...,'dispose')`, dead-individual retirement, interval check), share a `drenchHerd(...)` helper and per-herd/day claim stamp between mustered and direct paths, and make `procedureAllowsSpecies` the single species authority returning `allowedSpecies`.
- Acceptance: positive - `mortality_pickup` clears the disposal clock and opens the deadstock gate, a second same-day `parasite_check` returns `PRECONDITION_FAILED` without charge, and a direct drench stamps the catalog withdrawal with a second call refused; negative - no dead stock posts no cost, mustered plus direct cannot both append in one day, and a valid species still proceeds under one code.
- Priority: P1 - a paid no-op and a 48-tick withdrawal against a catalog default (e.g. 56) are material.

### K10. Ticket quality never reaches drift or execution pricing (H1 M2 L2; 5 findings across 1 audit)
- Root cause: instruction wording is not passed into the drift multiplier; applicator skill is not consumed by spray efficacy; the only monetary ticket channels are the stop penalty and lottery fines (drift moves standing only); and two ticket fields plus rework hours are scored but unconsumed.
- Modules/files: `crop-operations.ts` (1215-1218, `#sprayCoverageEfficacy`); spray-ticket-terms (`#applySprayTicketDriftTerm`, `#sprayTicketReworkHours`, `#sprayTicketCompleteness`); registry-work-orders (2137); community (`#recordDriftComplaint`).
- Representative findings: `spray-ticket-writer-farmer#SP-02` - instruction wording never reaches drift pricing; `spray-ticket-writer-farmer#SP-10` - applicator skill does not change spray execution; `spray-ticket-writer-farmer#SP-11` - ticket-quality edge is only probabilistic standing; `spray-ticket-writer-farmer#SP-07` - `sprayTicketReworkHours` has no caller
- Fix sketch: pass `instructionText` at the drift call and settle through `applySprayTicketDriftTerm`; feed `workerSkillFactor(state, operatorId)` into `sprayCoverageEfficacy`; decide and publish the standing-to-priced-terms calibration; surface `mapRef` in verification or document completeness-only; wire or delete rework hours.
- Acceptance: positive - a 20-word instruction scores 0.75 versus 1.5 for "spray it", and a 0.9-skill operator has higher efficacy than 0.5 on identical state; negative - no instruction keeps the 1.5 vague outcome and owner-only runs keep factor 1.
- Priority: P2 - calibration/economic proof, no state corruption.

### K11. Consultation holds are enforced only on some outlets and paths (M2 L2; 4 findings across 1 audit)
- Root cause: contract-review and union blocks are called in some handlers but not `sell_spot`/`settle_elevator`; second-opinion eligibility is a two-pair list with a free bulletin-draw fallback; published standing multipliers reach only the vet fee; and the consultation alias exists in schemas but not in `providerVisibleTools()`.
- Modules/files: consultation (`#resolveSecondOpinion`, `#contractReviewBlock`, `#requestConsultation`); markets; market-channels; markets-tool-sell-spot; logistics; `registry/consultation.ts`; `registry.ts#providerVisibleTools`.
- Representative findings: `specialist-consultant-second-opinion-farmer#F111-01` - second opinion limited to two pairs and can clear for free; `specialist-consultant-second-opinion-farmer#F111-04` - contract-review block not enforced on every sale outlet; `specialist-consultant-second-opinion-farmer#F111-02` - alias schema absent from `providerVisibleTools()`; `specialist-consultant-second-opinion-farmer#F111-03` - standing published for three specialists but discounts only the vet
- Fix sketch: widen the second-opinion predicate and require a persisted paid reply id (or publish the bulletin path honestly); call `contractReviewBlock` in `sell_spot`/`settle_elevator` and return `enablingTool`; apply `reputationServiceFeeMultiplier` per specialist and keep the fee invariant in sync; append the alias to `providerVisibleTools()`.
- Acceptance: positive - a blocked review makes `sell_spot` return `CONTRACT_REVIEW_REQUIRED` with no cash/inventory movement, and two paid agronomist replies clear with the minimum confidence; negative - no consult behaves byte-identically, a vet reply cannot be cleared by a bulletin, and the alias creates no second registry entry.
- Priority: P1 - a legal/compliance hold is bypassable by choosing an outlet.

### K12. Alerts and descriptions point at unread or contradictory state (M1 L3; 4 findings across 2 audits)
- Root cause: a follow-up deadline is written but never read (and has no year index, so it wraps), an alert advertises an action that returns `VALIDATION_ERROR`, egg lots are minted without the holding temperature the Night haircut reads, and a chore description contradicts the handler.
- Modules/files: routine-husbandry (`#applyRoutineProcedure`, `#ROUTINE_PROCEDURES.pen_cleaning`); species-husbandry (`#advanceSpeciesChoresNight`, `#performSpeciesChore`); `registry/species-husbandry.ts#speciesHusbandryToolEntries`; species-husbandry alert at 680-686.
- Representative findings: `routine-procedures-farmer#RP-02` - complication follow-up deadline never read or alerted; `routine-procedures-farmer#RP-04` - alert advertises `pen_cleaning` with no public action; `species-chore-steward-farmer#F4` - egg warm-storage haircut unreachable; `species-chore-steward-farmer#F3` - `collect_eggs` description contradicts the handler
- Fix sketch: publish `followUpDueDay` plus a year index and alert on it (or drop it); add the `pen_cleaning` handler or point the alert at `remediate_pen`; stamp holding temp at collection (or remove the warm branch); correct the description.
- Acceptance: positive - a day-355 complication shows a next-year follow-up and alerts on day 4, and the alert's named action succeeds; negative - a clean procedure writes no follow-up, a clean pen raises no alert, and the description change alters no behaviour.
- Priority: P2 - misleading surface and lost follow-up, no cash exploit.

### K13. Worker schedule, housing, leave and bond state are caller-driven (M3 L2; 5 findings across 1 audit)
- Root cause: a candidate index is silently clamped, housing lifts morale without any cost or capacity check, an omitted `timeOffDays` clears approved leave, quit probability has a hidden 5% floor, and the reserve bond is only cash-checked at set time so the Night draw can spend unbacked cash.
- Modules/files: `labor.ts` (383-390, 966-1035, 1569-1581); `labor-system.ts` (96-98, 506-520, 803-806, 903-910).
- Representative findings: `seasonal-hiring-farmer#SH-05` - candidate index silently clamps; `seasonal-hiring-farmer#SH-06` - free worker housing improves morale; `seasonal-hiring-farmer#SH-09` - reserve bond not escrowed; `seasonal-hiring-farmer#SH-07` - omitted `timeOffDays` clears leave
- Fix sketch: refuse an out-of-range index with the pool size; price housing or check structure capacity before the morale effect; preserve `timeOffDays` when absent; publish (or continuously scale) the quit floor; escrow the bond or re-check cash at draw time.
- Acceptance: positive - index 99 returns `VALIDATION_ERROR`, housing without capacity/cash is refused, and spending bond cash leaves the draw unpaid with a notice; negative - index 0 hires the first candidate, paid housing lifts morale, and explicit `timeOffDays: 0` still clears leave.
- Priority: P2.

### K14. Owner capacity is a readout and cancellation books no sunk cost (M2; 2 findings across 1 audit)
- Root cause: the owner hour cap is enforced only at Night and uses `cap x overtimeMultiplier = 18h` as an hours allowance; `applyResumeCancel` is never fed `sunkCostPerAcre`, so `sunkCostCents` is always 0 and its posting would double-charge cash if fed.
- Modules/files: `scheduler/index.ts#availableOperatorIds` (1900-1935); `scheduler/capacity.ts#ownerHoursForState` (567-585); `labor.ts` (488-491); `scheduler/carry-over.ts#applyResumeCancel` (784-830).
- Representative findings: `solo-diy-farmer#F-SOLO-01` - owner hour cap is a readout, Night ceiling 18h; `solo-diy-farmer#F-SOLO-02` - cancellation never books sunk cost
- Fix sketch: check `ownerHoursUsed + tick <= cap` in every phase and keep overtime as a pay band; decide abandonment penalty versus pure sunk cost, rename/feed/post once accordingly.
- Acceptance: positive - at 12 bound hours further binding is refused with an enabling tool, and a cancel emits one notice plus at most one bounded posting; negative - a caller cannot change the cap or band, and no double cash charge occurs for consumed inputs.
- Priority: P2 - the persona's defining constraint is understated and recovery accounting is dead, with no corruption.

### K15. Input stock caps bound one order and delivery ids are fragile (M1 L2; 3 findings across 1 audit)
- Root cause: stock caps clamp a single order rather than on-hand plus in-transit, delivery throws `TypeError` on a malformed or duplicate scheduled row, and order ids derive from the ledger posting count.
- Modules/files: input-market (`#INPUT_STOCK_CAPS` 274-286 applied at 675-690; `#deliverDueInputOrders` 1048-1080; id at 839); `registry/market-input-quote.ts`.
- Representative findings: `seed-supply-refuge-farmer#S-03` - stock caps bound one order, not holdings; `seed-supply-refuge-farmer#S-07` - delivery throws instead of rejecting; `seed-supply-refuge-farmer#S-08` - order ids derive from the ledger posting count
- Fix sketch: compute delivered inventory plus in-transit per product/category and refuse or partially fill over-cap orders publishing both numbers; skip and mark a bad row with a notice; allocate ids from a persisted `inputOrderSequence`.
- Acceptance: positive - a second order that would exceed the cap is refused with `onHand + inTransit`, a corrupted row is skipped as `INPUT_DELIVERY_INVALID`, and ids stay unique after reload/compaction; negative - a first under-cap order is unchanged and a valid row delivers exactly once.
- Priority: P2.

### K16. Input-market surface declares arguments the handler ignores or cannot express (L3; 3 findings across 1 audit)
- Root cause: the exported schema and audited policy are maintained separately from the handler's key reads: `product_id` is declared but never read, `supplierStockUnits` is labelled honoured while ignored and echoed, and `relicense_seed`'s required `seedLotId` is absent from its schema.
- Modules/files: `registry/inputs.ts` (169, 404-410, 514-532); `input-schema-fallbacks.json`.
- Representative findings: `seed-supply-refuge-farmer#S-04` - `product_id` declared but handler reads only `product`/`item`; `seed-supply-refuge-farmer#S-05` - `supplierStockUnits` classified honoured but ignored; `seed-supply-refuge-farmer#S-06` - `seedLotId` missing from the exported `relicense_seed` schema
- Fix sketch: read all declared aliases (`product|item|productId|product_id`) or remove them, mark `supplierStockUnits` echoed (or remove it), and hand-write a `relicense_seed` schema declaring `seedLotId`.
- Acceptance: positive - `{ productId: 'seed-corn', quantity: 1 }` orders, the policy lists `supplierStockUnits` as echoed, and the schema requires `seedLotId`; negative - an unknown id still returns `UNKNOWN_ID`, passing supplier stock never changes the fill, and a call without the lot id still fails before any state change.
- Priority: P2.

### K17. Sprayer-hygiene calendar math ignores absolute days and run climate (L2; 2 findings across 1 audit)
- Root cause: storage expiry and notice validity clamp to 365 and compare `yearIndex`, truncating at the year boundary; the label checker calls `dailyWeather(seed, day)` without the run climate or year index.
- Modules/files: `sprayer-hygiene.ts` (841-847, 872-884); `work-order-label-checks.ts` (127-131); `weather.ts#weatherForRunDay` (1974-1992).
- Representative findings: `sprayer-hygiene-farmer#S36-R4` - expiry and notice validity truncate at the year boundary; `sprayer-hygiene-farmer#S36-R5` - label checker reads weather without run climate/year
- Fix sketch: compute expiry and notices on absolute day ordinals and store day/year; pass `state.climate` and `state.clock.yearIndex` to `weatherForRunDay` in the label checker.
- Acceptance: positive - a December 20 storage with a 90-day shelf life stays effective into March, and in a drought year-2 run the label wind equals the drift engine's weather; negative - same-year records keep today's numbers and year-1 normal weather is unchanged.
- Priority: P2.

### K18. Code and documentation drift (L3; 3 findings across 3 audits)
- Root cause: result naming, a duplicated validation throw, and prompt-referenced implementation maps have drifted from the code.
- Modules/files: `runner/dispatcher.ts` (1432-1440); `scheduler/capacity.ts` (500-510); specialty-contracts/input-market/emergency-response versus the prompt's `agronomy.ts` claim.
- Representative findings: `solo-diy-farmer#F-SOLO-03` - `advance_one_day` returns `skippedDay` on a normal advance; `solo-diy-farmer#F-SOLO-04` - duplicated throw in `phaseCapacity`; `seed-production-farmer#F99-05` - prompt-cited symbol owners have moved
- Fix sketch: rename the field (`advancedDay`), delete the duplicate throw, and update the prompt/implementation notes to current owners.
- Acceptance: positive - the result field is honest and every doc link resolves; negative - no behaviour change.
- Priority: P2.

## Cross-cutting root causes
- Caller input trusted as state - K4 (`seasonPhase`, `noShowProb`), K3 (`wageCentsPerHour`, `hoursNeeded`), K6 (`stopRule`, `bufferM`), K7 (zoned `seedSkuId`), K9 (drench `product`), K13 (`housing`, `timeOffDays`), K11 (free bulletin clear)
- Handler duplicates engine/catalog authority - K9 (species codes, drench rules, chore branches), K7 (zoned planter validation), K8 (programme gate), K12 (alert/enabling tool)
- Idempotency/once-key missing on cash or state - K2 (stewardship fine), K3 (night notice), K9 (direct drench), K15 (order ids)
- Written-but-never-read or advertised-but-dead state - K1 (seed sale/conditioning), K8 (refuge gate), K12 (follow-up, `pen_cleaning`, egg temp), K10 (`mapRef`, rework hours)
- Year/day indexing without absolute ordinals - K12 (follow-up wrap), K17 (expiry/notice truncation, weather lookup)
- Parallel compliance records instead of real state - K5 (storage/pollinator/changeover), K11 (standing multipliers)

## Backlog overlap hints
- Seed lot identity, saved seed and planting gates - likely overlaps CORE_BACKLOG modules: input-market (B546, B564, B1071, B544), crop-completion (B217, B236, B140, B337, B340)
- Spray label/drift/pollinator rules - pests (B344, B769, B125), labour-system (B838, B840), field-history (B547)
- Sprayer storage and pesticide handling - storage-logistics (B244, B227, B232), input-market (B346)
- Hiring, payroll, owner hours and night emergency - labour-system (B161, B802, B803, B805, B1105)
- Consultation, legal and union gates - contractor-capacity (B151, B159, B162)
- Husbandry chores, drench and withdrawal - livestock-husbandry (B806, B952, B087), livestock-health (B052, B180, B555, B1019)
- Input ordering, delivery and schema surface - input-market (B856, B550), storage-logistics (B913, B976)
- Weather/climate and cross-year persistence - weather (B133, B191, B533, B538)

## Context notes
- Every audit in this chunk is source-verified only and explicitly says runtime was not re-probed; no runtime claim is promoted here. Sprayer-hygiene's fixed setup (seed 42, realism_v1) and seed-production's seed 1 were not executed.
- Prior items marked resolved or not reproduced: routine RP-01 resolved; seed-supply M-64-1 resolved and SS-01/SS-04 not re-reported; seedbed SP-03 resolved; small-ruminant F12-02 and F12-01 resolved; species prior F1 not reproducible; seasonal H-03 resolved, H-01 partly closed (SH-03), H-02 still open (SH-02); specialist alias largely resolved (F111-02) with the union/contract blocks verified except the outlet gap.
- Economic items are unranked or unprobed: `seasonal-hiring-farmer#SH-10`, `spray-ticket-writer-farmer#SP-11`, solo's margin (prior SOLO-01 open), small-ruminant viability (not assessed). They need fixed-seed runs, not code fixes alone.
- Owner decisions needed: whether certified-seed conditioning/sale is in scope (K1), abandonment penalty versus sunk cost (K14), and whether ticket strictness becomes the default (K6).
- `seed-production-farmer#F99-05` and parts of K18 are documentation drift, not engine defects; the refuge/pen-cleaning/egg-temp items may be resolved by changing the advertised surface instead of adding mechanics.
