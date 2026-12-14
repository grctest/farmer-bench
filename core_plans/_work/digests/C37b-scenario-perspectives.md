# Digest C37b - scenario-perspectives
Scope: 12 audits (agent-readiness-v6 persona scenarios: poultry, dairy/beef reproduction, cropping/machinery, land/conservation, marketing, workforce, custom hire). Severity totals: C1 H7 M21 L25 I0.
Audits digested: chicken-farmer, colostrum-neonatal-farmer, combine-settings-farmer, compaction-trafficability-farmer, conception-to-weaning-farmer, conservation-lease-farmer, contract-derivatives-marketer-farmer, coop-hedging-farmer, cow-farmer, crew-development-farmer, crops-only-farmer, custom-hire-operator-farmer

## Clusters

### K1. Conservation easement re-enrollment mints cash (Critical 1; 1 finding across 1 audit)
- Root cause: `enrollLandEnterprise` pays the full remaining-year prorated amount immediately and `terminateLandEnterprise` claws back only 20%; the duplicate guard sees only *active* entries, so a terminated field can re-enroll in the same year and net +0.8P per cycle within the round budget.
- Modules/files: leases, programs; `land-enterprises.ts#enrollLandEnterprise`, `#terminateLandEnterprise`, `#sweepExpiredLandEnterprises`.
- Representative findings: `conservation-lease-farmer#CL-1` - enroll -> terminate -> re-enroll mints cash every cycle
- Fix sketch: persist a `land_paid:<fieldId>:<year>` marker (or retain terminated enrollments for the year and guard `entry.enrolledYearIndex === clock.yearIndex` regardless of expiry); alternatively make the early-exit clawback recover the whole payment within the year.
- Acceptance: same-year re-enrollment after termination returns `PRECONDITION_FAILED` and cash after one cycle is `+P - 0.2P`; negative: next-year re-enrollment succeeds after the sweep and pays the new year's prorated amount.
- Priority: P0 - money mint through registered public tools.

### K2. Enrolled easement acres remain croppable (High 1; 1 finding across 1 audit)
- Root cause: enrollment refuses only when a `restrictsCropping` field already carries `enterpriseUse`; it never checks a live crop stand and stamps the flag only at full commitment. The planting gate checks only that flag, the oversized-cropping helpers have no live callers and harvest is ungated, so rent and crop income can both be collected.
- Modules/files: leases, crop-completion; `land-enterprises.ts#enrollLandEnterprise`; `registry-work-order-planting.ts#createPlantingWorkOrder`; `zone-fanout.ts#rejectOversizedCroppingOrder`/`zonesWithinCroppingAcres`; `agronomy.ts`.
- Representative findings: `conservation-lease-farmer#CL-2` - enrolled acres remain croppable
- Fix sketch: refuse enrollment on a non-terminal `CropStand` (name `harvest_field`/`terminate` as enabling tools) and wire `rejectOversizedCroppingOrder` into planting/harvest acre checks, or stamp a per-acre restriction the zone fanout already honours.
- Acceptance: enrolling a planted field returns `PRECONDITION_FAILED` and succeeds after harvest; a 10-acre field with 5 acres enrolled refuses a 10-acre plant order with `ACRES_EXCEED_CROPPABLE`; negative: a fallow field enrolls normally and a fully enrolled field still refuses planting with `enablingTool: terminate_land_enterprise`.
- Priority: P1 - double-use of land and rent; no cash mint.

### K3. Layer program can only lose to the baseline (High 2; 2 findings across 1 audit)
- Root cause: `layerProductionFactor` multiplies a catalog base by `min(1, layingHead/head) x light x shell x age`, all <= 1, and forced molt restarts nothing - it charges 2,500c, multiplies production by 0.15 for 45 days, restores +4 shell and then returns to the same placement-keyed declining age curve.
- Modules/files: livestock-husbandry; `poultry.ts#startForcedMolt`, `#layerLayMultiplier`, `#layerAgeFactor`, `#layerProductionFactor`, `#advanceLayerProgramNight`; `livestock-tick-helpers.ts#productUnitsPerHead`; `registry/poultry.ts`.
- Representative findings: `chicken-farmer#F-CHK-01` - forced molt is a pure cost; `chicken-farmer#F-CHK-02` - registering the layer program can only reduce egg output
- Fix sketch: persist a molt reset (e.g. `moltLayResetDay`) so `layerAgeFactor` restarts after recovery or apply a bounded post-molt multiplier > 1; rebalance the catalog base so a well-managed program can exceed the unregistered baseline, or add a program bonus.
- Acceptance: post-molt lay is at least pre-molt and the molt cost repays within the horizon, and a managed registered flock out-produces an unregistered flock of equal head over 30 days; negative: double-molt and no-cash molt are refused with no mutation.
- Priority: P1 - two advertised upgrades are economically inverted; no crash or mint.

### K4. Milk price authority split 2.27x (High 1; 1 finding across 1 audit)
- Root cause: the calibrated Class III base (1,750-1,950c/cwt) is used only as the denominator for fat/protein/SCC multipliers, while the payable price is the catalog 42c/lb = 4,200c/cwt; the live sale path never consumes the calibration and the two authorities are never reconciled.
- Modules/files: markets, livestock-husbandry; `dairy-operations.ts#MILK_CLASS_III_BASE_CENTS_PER_CWT`, `#milkSettlementMultiplier`; `calibrated-livestock.ts#CALIBRATED_DAIRY`; `catalog/data/products/livestock.json`; `registry-livestock-sales.ts`.
- Representative findings: `cow-farmer#F-COW-01` - milk sale price ignores the calibrated Class III base
- Fix sketch: choose one authority - price from `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` plus component premiums and update the catalog, or document 42c/lb as an all-milk farm-gate price and remove the Class III level from calibration.
- Acceptance: a reference-component lot settles at the calibrated base plus documented premiums; negative: no caller fat/protein/SCC/grade input can change settlement, and the two authorities cannot disagree in a published readout.
- Priority: P1 - inflates every dairy profitability conclusion.

### K5. Unassisted calving ignores risk and notices (High 1, Medium 2; 3 findings across 1 audit)
- Root cause: `advanceHerdGestation` never calls `dystociaRisk` (only the assisted tool does), the gestation-loss branch reopens the dam silently with no notice, and only `calvingDue.dueDay` is published - there is no assist-window deadline.
- Modules/files: livestock-health; `livestock-breeding.ts#advanceHerdGestation`; `registry-livestock-husbandry.ts#assistBirthLivestock`; `livestock-tick.ts`; `observe-views.ts`.
- Representative findings: `conception-to-weaning-farmer#CW-08` - unassisted calving ignores dystocia risk; `conception-to-weaning-farmer#CW-04` - gestation loss is silent; `conception-to-weaning-farmer#CW-09` - no assist-window alert
- Fix sketch: apply a seeded dystocia outcome in the unassisted Night path from the same persisted sire/dam inputs; emit one deduplicated `PREGNANCY_LOST` notice with herd id and reasons; publish an assist-window deadline with `manage_livestock` as the enabling tool.
- Acceptance: a severe-risk unassisted birth can lose the calf, a loss produces exactly one alert naming the herd, and the deadline appears seven days before due; negative: a routine birth is unchanged and other herds' alerts are unaffected.
- Priority: P1 - the core calving loop skips its own risk model.

### K6. `sell_spot` guards one lot but settles another (High 1; 1 finding across 1 audit)
- Root cause: when no `lotId` is passed the lien guard resolves the first lot of the crop, while settlement selects the delivery-preferred lot; a pledged later lot can be sold without a release because the guard checked an unpledged lot.
- Modules/files: markets, storage-logistics; `markets-tool-sell-spot.ts` guard `:222-240`, selection `:403-417`, settlement `:752-776`; `lender.ts` lien guard.
- Representative findings: `crops-only-farmer#F-CRO-01` - `sell_spot` guards one lot but settles another
- Fix sketch: resolve the settlement lot once and run every gate on that exact id.
- Acceptance: any pledged lot is refused with `SALE_REQUIRES_LIEN_RELEASE`; negative: an unpledged lot remains sellable while another is pledged.
- Priority: P1 - lien invariant bypassed on the main grain outlet.

### K7. Crops-only reference path loses about two-thirds of NAV (High 1; 1 finding across 1 audit)
- Root cause: the project's own reference path ends near 0.35x opening NAV and the response was to lower the acceptance band floor to 0.3 rather than reconcile the economics; no fixed-seed crops-only margin separates crop operations from opening fixed obligations.
- Modules/files: scoring, finance; `runner/lifecycle-drivers.ts` band floor `:315-325`, band check `:697-714`.
- Representative findings: `crops-only-farmer#F-CRO-02` - the reference crops-only year loses about two-thirds of NAV
- Fix sketch: separate opening fixed obligations from crop enterprise P&L in the driver, rebalance, and add a fixed-seed reconciliation regression before accepting the band.
- Acceptance: a 365-day crops-only run reconciles cash + receivables + inventory + NAV and ends at or above the floor; negative: the band must not be lowered again to pass.
- Priority: P1 - persona economic viability is misleading; prior CRO-01 remains open.

### K8. Labor/duty accounting diverges between tool and Night paths (Medium 2, Low 1; 3 findings across 2 audits)
- Root cause: capacity and cost checks live in one surface only - `perform_species_chore` skips the crew-hour binding that `husbandry_task` enforces, manual `run_round` ignores the interval guard the Night pass applies, and the Night roster records care (and the health delta) without charging the published task cost the manual round pays.
- Modules/files: labour-system, livestock-husbandry; `registry/species-husbandry.ts#perform_species_chore`; `registry/animal-care.ts#husbandry_task`; `workforce.ts#runDutyRound`, `#advanceStandingDuties`.
- Representative findings: `chicken-farmer#F-CHK-03` - chore tool bypasses crew capacity; `crew-development-farmer#F-CW-02` - manual `run_round` can double-pay a duty; `crew-development-farmer#F-CW-07` - Night completion records care without charging
- Fix sketch: route chores through one `bindChoreCapacity`; apply the absolute-ordinal interval predicate in `runDutyRound` before payment (`DUTY_NOT_DUE`, `enablingTool: manage_workforce action=gaps`); charge the task cost through the same pay helper in the Night path or document a wage-inclusive basis and drop the manual charge.
- Acceptance: chores succeed only while phase crew hours remain and both tools block equally when exhausted; a same-day repeat duty is refused with no ledger entry; Night and manual completions post the same task cost. Negative: a no-show posts no task cost and keeps the unpaid-wage adjustment.
- Priority: P1 - unbounded free labor plus cash drain from a careless manual round.

### K9. Colostrum reserve is a free, litre-derived proxy for newborn head (Medium 2, Low 1; 3 findings across 2 audits)
- Root cause: the dam reserve is minted free at calving (litter x 2 L), feeding only decrements it with no ledger post and no replacer lot to buy, and `recordHerdBirth` derives `newborns` from `round(litres / COLOSTRUM_LITRES_PER_CALF)` - so twins are inferred and the lost-calf branch still banks a newborn by passing litres.
- Modules/files: livestock-husbandry, livestock-health; `livestock-nutrition.ts#giveColostrum`, `#recordHerdBirth`; `registry-livestock-followups.ts#colostrumFollowup`; `registry-livestock-husbandry.ts#assistBirthLivestock`.
- Representative findings: `colostrum-neonatal-farmer#CN-D` - feeding has no ledger entry and consumes no replacer lot; `colostrum-neonatal-farmer#L-67-1` - newborn count comes from litres, not births; `conception-to-weaning-farmer#CW-01` - a lost calf still banks a newborn
- Fix sketch: model colostrum as an inventory product (consume a replacer lot, post feed/veterinary expense, let `order_input` supply it, publish lot/price), or keep dam colostrum free but price purchased replacer separately; pass actual newborn head into `recordHerdBirth` and store it; skip reserve/newborn on loss.
- Acceptance: feeding 4 L to 2 calves consumes 4 L of replacer and posts one expense; a twin birth records 2 newborns regardless of reserve; a jack loss leaves newborns and reserve unchanged. Negative: dam colostrum stays free and a herd with no reserve cannot feed calves without buying replacer.
- Priority: P1 - the neonatal survival intervention has no economic trace and corrupts the mortality input.

### K10. Trafficability truth is split between a live predicate and a cached flag (Medium 1, Low 1; 2 findings across 1 audit)
- Root cause: the agronomy tick derives `trafficable = (isTrafficable(soil) || tileReopensField) && !floodActive` plus override into a persisted flag read by planting/harvest/scheduler, but `createOperationWorkOrder` re-checks raw `isTrafficable(field.soil)`; every field seeding site also initialises the flag `true`, so an opening saturated field reads trafficable until the first tick.
- Modules/files: machinery, agronomy; `soil.ts#isTrafficable`; `agronomy.ts` derivation `:1430-1450` and write `:1534`; `registry-work-orders.ts`, `registry/field-work.ts`, `registry-work-order-harvest.ts`, `scheduler/index.ts` gates; `scenario.ts`, `land-auctions.ts`, `leases.ts` seeding; `observe-views.ts`.
- Representative findings: `compaction-trafficability-farmer#F-CT-01` - order creators use a different trafficability truth; `compaction-trafficability-farmer#F-CT-03` - seeded flag reads true before the first tick
- Fix sketch: export one `fieldTrafficabilityFor(state, field, trafficOverride)` and call it from every order creator, scheduler gate, contractor/co-op path and observation projection; delete the raw recheck; seed the flag from `isTrafficable(soil)` at each creation site or project the live predicate.
- Acceptance: a tile-drained field is accepted for an operation order without `trafficOverride` and `get_field_status` agrees; a newly leased saturated field reports `trafficable: false` on first observation. Negative: an undrained saturated field is refused by every operation with the same code/enabling tool but still accepts `trafficOverride:true` with the priced uplift, and after drainage the next tick flips it true.
- Priority: P1 - the persona's central leverage (drainage reopens fields early) is honoured inconsistently.

### K11. AI conception accepts caller state and reuses seeded draws (Medium 2; 2 findings across 1 audit)
- Root cause: `nitrogenTankLevelPct` is read from caller input rather than persisted tank/refill state, and the conception RNG coordinate is `(yearIndex, phase, kind, herd.id)` with no attempt counter, so a retry in the same phase replays the same draw.
- Modules/files: livestock-husbandry; `registry-livestock-husbandry.ts` AI service `:401-440`, `rngPhaseCoordinate` `:472-484`, `:532-544`.
- Representative findings: `conception-to-weaning-farmer#CW-02` - caller declares the nitrogen tank level; `conception-to-weaning-farmer#CW-03` - same-phase retries reuse the seeded draw
- Fix sketch: derive tank state from persisted inventory/refills and refuse a caller value; include an attempt counter or the tick in the RNG coordinate.
- Acceptance: omitting the level uses the persisted tank and a low tank lowers conception; a second same-phase AI attempt can succeed. Negative: two different herds keep independent draws.
- Priority: P2 - outcome integrity; no mint.

### K12. Workforce action recovery and rollback gaps (Medium 1, Low 4; 5 findings across 1 audit)
- Root cause: the hire-to-role tool spends cash and adds the worker before it can assign the specialty, then returns a terminal failure without rollback or a recovery hint; most workforce rejections omit the enabling tool, and `train_worker`'s description contradicts its certification branch.
- Modules/files: labour-system; `registry/workforce.ts` hire branch `:53-91`, status `:240-241`; `workforce.ts` `SKILL_TOO_LOW` `:970-972`; `delegation.ts#APPROVAL_REQUIRED`; `registry/delegation.ts`; `registry/labor-training.ts`.
- Representative findings: `crew-development-farmer#F-CW-03` - hire-to-role spends then fails without rollback; `crew-development-farmer#F-CW-04` - `SKILL_TOO_LOW` names no recovery tool; `crew-development-farmer#F-CW-05` - unknown-worker status omits the enabling tool; `crew-development-farmer#F-CW-06` - `APPROVAL_REQUIRED` names no recovery path
- Fix sketch: pre-check the candidate's skill against the specialty floor before hiring, or return `{hired: true, specialtyAssigned: false, enablingTool: 'train_worker'}`; add `enablingTool` to `SKILL_TOO_LOW` (`train_worker`), unknown worker (`get_hire_market`/`hire_worker`) and `APPROVAL_REQUIRED` (`manage_workforce action=spend_limit`); correct the `train_worker` description (F-CW-08).
- Acceptance: an under-floor candidate is refused before cash moves; a stale id points at the market; raising the limit lets the delegation retry. Negative: a qualified candidate is hired and specialized in one call, and an over-cap limit is still refused.
- Priority: P2 - agent dead-ends plus a spent-cash failure state.

### K13. Poultry tool surface drifts from the engine (Medium 2, Low 3; 5 findings across 1 audit)
- Root cause: the registry layer re-implements or re-describes engine behavior - status computes the lay multiplier without the clock, the egg next action names `manage_livestock sell` for a product, `place` reconstructs `{state, code, data}` and drops `enablingTool`, `collect_eggs` says "counting only" while it books a graded saleable lot, and starter water is written to the herd but never priced into `totalCostCents`.
- Modules/files: livestock-husbandry; `registry/poultry.ts` status `:265`, place `:184-199`; `poultry.ts#layerLayMultiplier`, next-action emitter `:1121-1129`; `registry/species-husbandry.ts#collect_eggs`; `engine/species-husbandry.ts`; `registry-livestock-sales.ts#starterWaterL`.
- Representative findings: `chicken-farmer#F-CHK-04` - status lay multiplier omits the clock; `chicken-farmer#F-CHK-05` - egg next action names the wrong tool; `chicken-farmer#F-CHK-06` - `place` drops the enabling tool; `chicken-farmer#F-CHK-07` - `collect_eggs` description contradicts implementation
- Fix sketch: pass `state.clock` and expose age/shell factors separately; emit `sell_product`/`get_market_channels`; spread the engine result into the tool result; correct the description; charge starter water at a published basis or document it as free (F-CHK-08).
- Acceptance: status matches the multiplier the tick applies and a 10-day cohort reports zero lay; following the egg action sells the lot and no live animal; a no-coop `place` carries `create_housing`. Negative: an unpledged egg lot remains sellable.
- Priority: P2 - misleading observability and dead-end guidance; no state corruption.

### K14. Machine qualifications ignore safety certificates (Medium 1; 1 finding across 1 audit)
- Root cause: `operatorQualifiedForOperation` gates on specialty + skill floor for every mapped operation except spray and haul; `equipment_training` and `livestock_safety` exist as earned certificates but no machine operation requires them, while spray work demands two.
- Modules/files: labour-system, machinery; `scheduler/index.ts#operatorQualifiedForOperation` `:331-400`; `workforce.ts#CERT_EXAM_IDS`.
- Representative findings: `crew-development-farmer#F-CW-01` - a machine specialist qualifies without a named safety certificate
- Fix sketch: require the matching certificate for mapped machine operations from `worker.certifications`, returning `OPERATOR_NOT_QUALIFIED` with `enablingTool: manage_workforce action=certify`.
- Acceptance: a hand with specialty + floor + certificate binds and completes; negative: the same hand without the certificate is refused at booking and at every tick with no state mutation and a recovery hint.
- Priority: P2 - a safety gate is advertised but unenforced.

### K15. Dairy readout and compliance drift (Medium 2, Low 1; 3 findings across 1 audit)
- Root cause: dairy status helpers do not agree with the live calibration - the dry-off alert uses `shouldDryOff(lactationDay)` with a `dryPeriodDays = 0` default and fires at 305 days though the cow is dried at 245; NMP nutrient thresholds are not enforced while the status honestly publishes `disabled`; and two exported dairy helpers have no caller and can drift from Wood's live curve.
- Modules/files: livestock-health, manure-management, compliance-system, observe; `observe-alerts.ts#shouldDryOff`; `dairy-operations.ts` defaults `:1143-1148`, dead helpers `:75-154`; `calibrated-livestock.ts#CALIBRATED_DAIRY`; `manure-management.ts`; `registry/compliance.ts`.
- Representative findings: `cow-farmer#F-COW-02` - dry-off alert fires 60 days late; `cow-farmer#F-COW-03` - synthetic-NMP thresholds not enforced; `cow-farmer#F-COW-04` - dead dairy helpers
- Fix sketch: pass `CALIBRATED_DAIRY.dryPeriodDays` (or `dairyDryOffDue`), add an overdue alert and remove the `=0` default; either enforce NMP thresholds or record the decision and drop the checklist item; delete or wire the dead helpers.
- Acceptance: a cow at 240 days alerts a dry-off in 5 days and is dry at 245, while a 200-day cow gets no alert; the status never claims enforcement while disabled. Negative: no duplicate dry-off alert across herds.
- Priority: P2 - misleading deadline plus an owner decision on NMP.

### K16. Traffic override is a free bypass with a flat price (Medium 1; 1 finding across 1 audit)
- Root cause: `trafficOverride:true` has no capability prerequisite - any machine/implement can force work on any field - and the only consequence is a fixed wear multiplier and fuel uplift with no seeded stuck/damage hazard.
- Modules/files: machinery; `registry-work-orders.ts` `:394`, `:578`; `registry/field-work.ts` `:191-205`; `scheduler/index.ts` `:2477-2490`.
- Representative findings: `compaction-trafficability-farmer#F-CT-02` - override has no capability prerequisite and a flat consequence
- Fix sketch: require a tracked/high-flotation machine, a `mudCapable` implement flag or explicit certification before accepting the override, and add a bounded seeded stuck/damage hazard on top of the wear/fuel price.
- Acceptance: a standard tractor on a saturated field with the override returns `PRECONDITION_FAILED` naming the required capability; negative: a flotation-capable machine completes, pays the uplift and takes at most a bounded stuck penalty.
- Priority: P2 - an economic shortcut, but priced and not a mint.

### K17. Combine settings are penalty-only with a shadowed second loss formula (Medium 1, Low 1; 2 findings across 1 audit)
- Root cause: every settings branch adds rotor loss or cracked grain and `groundSpeedKph` has no work-rate, hours or fuel consumer, so the optimum is minimum speed with mid-range settings or no settings at all; a duplicated combine-loss block in the machinery Night path is shadowed by the harvest stamp and has a percent/fraction unit mismatch (`BASE_PCT / 100`).
- Modules/files: machinery, crop-completion; `harvest.ts#combineLossFromSettings` `:355-407`; `registry-work-order-harvest.ts` `:56-160`; `machinery-system.ts` `:1582-1586`, guard `:1593`; `crop-completion-harvest.ts` stamp `:1321`; `machinery.ts` constants `:1787`, `:1803`.
- Representative findings: `combine-settings-farmer#C32-R2` - settings are penalty-only and speed has no work-rate cost; `combine-settings-farmer#C32-R1` - duplicate shadowed formula with a unit mismatch
- Fix sketch: tie `groundSpeedKph` to effective work rate (order hours/acres per tick) so slow passes cost calendar time and fixed costs, and let correct fan/sieve settings reduce a baseline threshing loss so a tuned combine beats the default; delete the shadowed Night block or share one percent-based helper.
- Acceptance: low speed costs more hours with lower loss and high speed fewer hours with higher loss, with a mid-range optimum; a synthetic unstamped calibrated lot receives zero combine loss. Negative: out-of-bounds settings still return `COMBINE_SETUP_OUT_OF_BOUNDS` with no state change, and an overdue-calibration lot still receives the 2% base loss once.
- Priority: P2 - the tuning persona has no positive edge; the duplicate is latent.

### K18. Hedge purpose is not constrained by physical grain (Medium 1; 1 finding across 1 audit)
- Root cause: neither option opening nor settlement checks that the position is backed by owned grain or an unhedged contract; the persona constraint "options as a pure hedge" is intent only, so hedging and speculation are indistinguishable (economically zero-sum with real margin, not a mint).
- Modules/files: markets, market-system; `registry/advanced-systems.ts` `open_option` `:845-1030`, `settle_option` `:1142-1300`; `options.ts`; futures opening in `registry/markets.ts`; `market-system.ts` margin.
- Representative findings: `contract-derivatives-marketer-farmer#M35-R1` - no physical-grain hedge constraint on options or futures
- Fix sketch: record a hedge purpose and validate coverage at open (unhedged inventory/standing-contract quantity for the same crop at least the position size before allowing `hedge: true`); reject or label naked positions as speculation with a higher margin rate.
- Acceptance: a 5,000 bu corn put against 6,000 bu of stored corn succeeds and is tagged hedged, while the same put with no grain is refused or charged the speculative margin; negative: settling a hedged option releases margin exactly once and credits no phantom grain.
- Priority: P2 - advertised constraint dead; no cash exploit established.

### K19. Dead and unvalidated livestock plumbing (Medium 1, Low 2; 3 findings across 1 audit)
- Root cause: the livestock layer carries a dead mortality shim beside the live `dailyMortality`, a forecast-only scheduled item with no settlement consumer, and a persisted breeding `technicianId` with no roster or labour validation - each can drift from the live path unnoticed.
- Modules/files: livestock-husbandry, livestock-health, labour-system; `livestock.ts#mortalityCheck`; `livestock-tick-helpers.ts#dailyMortality`; `registry-livestock-husbandry.ts` forecast item `:559-573`, technician `:399-414`, `:595-607`; `observe-views.ts` `:3648`.
- Representative findings: `conception-to-weaning-farmer#CW-05` - `mortalityCheck` is a dead shim; `conception-to-weaning-farmer#CW-06` - forecast parturition item is never retired; `conception-to-weaning-farmer#CW-07` - breeding technician stored but unvalidated
- Fix sketch: delete or mark `mortalityCheck` deprecated and document `dailyMortality` as authority; remove or expire the forecast item when calving/loss is stamped; validate `technicianId` against the crew and record operator hours.
- Acceptance: no dead export remains and live mortality is unchanged; the forecast item disappears after a stamp; an unknown technician is refused. Negative: a valid technician is charged once.
- Priority: P3 - cleanup with no economic effect established.

### K20. Easement lifecycle and status drift (Low 4; 4 findings across 1 audit)
- Root cause: the easement sweep runs only in the Night pass and on enrollment, notices use a dynamic string instead of a registered code, there is no opportunity-cost readout, and the NAV doc claims the receivable is folded into NAV at par although it is a memo line already paid to cash at enrollment.
- Modules/files: leases, programs, scoring, observe; `land-enterprises.ts#sweepExpiredLandEnterprises`, `#honourLandEnterpriseDuty`, `#landEnterpriseStatusView`; `scoring.ts` NAV bucket `:856`, `:979`, `:1029`; `lat.md/scoring.md`; `tool-codes.ts`.
- Representative findings: `conservation-lease-farmer#CL-3` - expired easement blocks until the Night sweep; `conservation-lease-farmer#CL-4` - duty notice uses a dynamic code; `conservation-lease-farmer#CL-5` - no opportunity-cost readout; `conservation-lease-farmer#F1` - NAV doc drift (High re-derived to Low)
- Fix sketch: sweep at year start/first phase or treat a flag with no active enrollment as stale; register `LAND_ENTERPRISE_DUTY_HONOURED`; add an advisory `opportunityCost` line using `grossRevenueCentsPerAcre`; correct the NAV doc (or stop paying cash at enrollment and settle the receivable at `paymentDueDay`).
- Acceptance: planting on day 1 after expiry succeeds while an active easement still refuses; every notice code is in `TOOL_RESULT_CODES` with distinct ids; status returns payment, margin estimate and delta. Negative: the field never enrolls on caller-supplied margin numbers.
- Priority: P3 - friction and doc drift; the NAV double-count concern was re-derived as not a defect.

### K21. Marketing contract lifecycle gaps (Low 3; 3 findings across 2 audits)
- Root cause: settlement trusts caller or defaulted values instead of persisted contract state - an accepted negotiated offer with no quantity lets the settler choose any quantity up to the lot, rolling a forward defaults the new delivery day to today with no later-than check, and the buyer-default collection leg is unreachable at the published recovery constant 0.
- Modules/files: markets, market-rhythm, market-system; `registry/advanced-systems.ts#settle_negotiated_sale` `:673-676`, roll `:1404-1425`; `negotiation.ts#submitNegotiationOffer`; `marketing-contracts.ts#BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` `:163`, booking `:928-932`, `#settleDueCollections` `:323`.
- Representative findings: `coop-hedging-farmer#F21-A` - negotiated sale can take caller quantity; `coop-hedging-farmer#F21-B` - buyer-default collection unreachable at recovery 0; `contract-derivatives-marketer-farmer#M35-R2` - forward roll defaults delivery to today
- Fix sketch: require and persist offer quantity and refuse settlement without it (`PRECONDITION_FAILED`, `enablingTool: reopen_negotiation`); require `deliveryDay` after the current delivery and return `VALIDATION_ERROR` with the window otherwise; calibrate the recovery constant to a positive published value or delete the dead collection branch and comment.
- Acceptance: an accepted 100 bu offer settles exactly 100 bu regardless of caller quantity; rolling without a later day is refused and the contract unchanged; at recovery 0.25 a default schedules `COLLECT-<contract>` and pays once. Negative: no default schedules nothing and a second Night pass books no duplicate.
- Priority: P3 - trust/consistency and dead recovery, bounded by lot size and price bands; no value mint.

### K22. Crop precision and tool-data drift (Medium 1, Low 2; 3 findings across 1 audit)
- Root cause: zones are attached in every scenario but the grid truth engine only attaches `gridRef` under `realism_v1`, so per-cell agronomy is realism-only while the product claims precision generally; the sale redirect derives the unit from `lots[0]`; and the harvest ceiling advisory is merged into results even when activation was refused or dropped.
- Modules/files: agronomy, info-sensors, markets, crop-completion; `spatial/grid-tick.ts` `:1-30`, `:347-351`; `scenario.ts` `:240-300`; `market-sale-redirect.ts#cropSaleRedirectFor` `:48-56`; `registry-work-orders.ts` `:2615-2635`.
- Representative findings: `crops-only-farmer#F-CRO-03` - zone/VRI precision requires `realism_v1`; `crops-only-farmer#F-CRO-04` - redirect derives unit from the first lot; `crops-only-farmer#F-CRO-05` - harvest advisory returned for refused orders
- Fix sketch: enable the grid for zone-bearing fields in `standard` or document the realism-only scope in the readiness matrix and tests; refuse or route per named lot on mixed units; return the advisory only for `OK`/`QUEUED` with an extant order.
- Acceptance: a standard run with zones processes grid cells or explicitly reports the feature unavailable; a pound lot redirects to spot/direct while a bushel lot goes to the elevator; a refused activation carries no advisory. Negative: standard output stays bit-identical when no field has `gridRef`, and a mixed inventory without a lot id does not silently choose the bushel path.
- Priority: P2 - a claimed capability is unavailable by default; the rest is data drift.

### K23. Custom-job tool plumbing drift (Low 2; 2 findings across 1 audit)
- Root cause: `customJobFieldEffect` looks up a field by the prefixed `neighbour:<id>` client id while the standing path strips the prefix, so an accepted clean job can settle cash with no work order or field effect; and `quote_custom_job`/`accept_custom_job` have no hand-written schema or fallback entry, falling back to the common arg set.
- Modules/files: contractor-capacity, markets; `custom-job-market.ts#customJobFieldEffect` `:149-155`, published offers `:230`, `:263`, standing path `:364`; `registry/market-channels.ts` `:1386-1425`; `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`.
- Representative findings: `custom-hire-operator-farmer#F26-A` - field effect looks up a prefixed client id; `custom-hire-operator-farmer#F26-02` - no hand-written schema or fallback entry
- Fix sketch: resolve with `offer.clientId.replace(/^neighbour:/, '')` and return an explicit `fieldEffectSkipped` reason when no field matches; add both tools to `TOOL_ARG_KEYS_BY_NAME` with their args or give them closed schemas.
- Acceptance: a canonical-id field yields a work order and the operation; no match returns a skip reason with cash posted exactly once; the provider schema advertises `offerId` and accepts `offer_id` via alias. Negative: an undeclared key is rejected rather than ignored, and no matching field never silently returns null.
- Priority: P3 - low reachability/validation gaps; prior F26-01 High is verified resolved.

## Cross-cutting root causes
- Multiplier-only mechanics on a capped baseline - K3 (layer program), K17 (combine settings): every opt-in upgrade is dominated by the default.
- Cached flag vs live predicate - K10 (trafficability), K20 (expired `enterpriseUse`), K2 (`enterpriseUse` stamped only on full commitment).
- Manual vs Night path drift - K8 (capacity and task cost), K12 (rollback and hints), K19 (dead shims, duplicate formulas).
- Caller/default input trusted over persisted state - K11 (nitrogen tank), K21 (offer quantity, roll delivery day).
- Missing preconditions on state-mutating tools - K1 (same-year re-enroll), K2 (planted field), K14 (certificate), K16 (traffic override).
- Economic authority split - K4 (catalog vs Class III), K7 (band floor vs economics), K3 (catalog base vs layer multipliers).
- Tool metadata/description drift - K13, K22, K23, K12.

## Backlog overlap hints
- Conservation easements/land status - likely overlaps CORE_BACKLOG modules: leases, programs, scoring
- Livestock reproduction and neonatal - likely overlaps CORE_BACKLOG modules: livestock-husbandry, livestock-health
- Poultry layer program - likely overlaps CORE_BACKLOG modules: livestock-husbandry, housing-grazing
- Labour, duties and workforce tools - likely overlaps CORE_BACKLOG modules: labour-system
- Trafficability/compaction - likely overlaps CORE_BACKLOG modules: machinery, agronomy, crop-completion
- Combine/harvest - likely overlaps CORE_BACKLOG modules: machinery, crop-completion
- Milk pricing and dairy readout - likely overlaps CORE_BACKLOG modules: markets, market-system, observe, manure-management, compliance-system
- Hedging/contracts/negotiation - likely overlaps CORE_BACKLOG modules: markets, market-rhythm, market-system
- Crops-only economics - likely overlaps CORE_BACKLOG modules: scoring, finance, leases
- Custom hire - likely overlaps CORE_BACKLOG modules: contractor-capacity, markets

## Context notes
- All 12 audits are source-verified static reviews and state the runtime was not re-probed; no runtime artifact exists for any finding. Citations are concrete, but runtime impact is unverified.
- Cross-audit duplicates: `colostrum-neonatal-farmer#L-67-1` and `conception-to-weaning-farmer#CW-01` are the same `recordHerdBirth` litres-to-newborns defect; `cow-farmer#F-COW-04` and `conception-to-weaning-farmer#CW-05` are the same dead-helper class. Fix once.
- `conception-to-weaning-farmer#CW-10` is an economic meta-finding (no run) aggregating CW-01/CW-03/CW-08; it is counted in the severity totals but has no separate fix.
- Prior items resolved or re-derived: compaction CT-03 resolved; custom-hire F26-01 (High) resolved; coop F21-01/F21-02 verified fixed; conservation F1 High re-derived to Low (memo-line NAV doc drift, payment already cash at enrollment) and F3/F4 not reproduced; colostrum CN-A/CN-B/CN-C/CN-E/CN-F not re-reported; crew CW-01/CW-03 resolved; combine V32-01..V32-03 refuted.
- Owner decisions: cow NMP nutrient-threshold enforcement is deliberately disabled and disclosed; milk price authority (catalog 42c/lb vs Class III calibration); conservation NAV doc vs receivable settlement; the crops-only acceptance band floor (0.3) must not be lowered again.
- Economic conclusions are unproven where the audits say so: chicken (no fixed-seed persona run), cow (prior COW-01 open), crops-only (reference ~0.35x NAV). The contract and conservation audits are structural, not economic.
