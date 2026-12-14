# Digest C37a - scenario-perspectives
Scope: 11 audits (agent-readiness-v6). Severity totals: C0 H4 M28 L30 I0.
Audits digested: acreage-report-spot-check, adaptive-strategy-switching, advanced-reproduction, apiary-orchard-pollination-grade, aquaculture-fish-pond, beneficial-insects, bin-silo-steward, biosecurity-disease, body-condition-reserve, breeding-genetics, certified-organic-ecosystem

## Clusters

### K1. Caller assertions accepted as program/disease evidence (H1 M1 L1; 3 findings across 2 audits)
- Root cause: Payment and indemnity gates accept caller-supplied identifiers or pathogen names instead of engine-recorded evidence. FSA document ids and references become trusted state, and any reportable pathogen can be written into a herd and monetized by depopulation.
- Modules/files: programs, livestock-health; `registry/programs.ts#close_program_documents`, `programs.ts#postFsaArcPlc`, `registry-livestock-followups.ts#reportDiseaseFollowup`, `livestock-reportable.ts#depopulationPlan`.
- Representative findings: `acreage-report-spot-check-farmer#AC-02` - caller-listed documents close the payment gate; `acreage-report-spot-check-farmer#AC-09` - caller references are unbounded; `biosecurity-disease-farmer#F-BD-01` - caller-declared reportable disease unlocks a 50% depopulation indemnity
- Fix sketch: validate every submitted document id/reference against an engine evidence source or closed catalog before writing `programDocFiledKey`; require `fromLiveOutbreak` or a persisted artifact for every reportable pathogen and gate indemnity on a species-compatible reportable order.
- Acceptance: `documents: ['deed']` without a recorded deed is refused and a healthy herd rejects `report_disease pathogen=foot_and_mouth`; a state-backed document still closes and a seeded outbreak still pays.
- Priority: P0 - both gates release real cash on unverified caller input.

### K2. FSA eligibility day/row authority is split (H1 L2; 3 findings across 1 audit)
- Root cause: Several day sources (day-30 constant, Sep 16-Dec 11 signup window, min-day vs last-match rows) feed eligibility, timeliness and payment, so one filing is judged differently by different readers.
- Modules/files: programs; `programs.ts#fsaEligibility`, `#fsaElectionDayFor`, `#acreageReportTimely`, `#filedAcreageFor`, `#acreageReportDayFor`.
- Representative findings: `acreage-report-spot-check-farmer#AC-01` - two FSA deadline authorities; `acreage-report-spot-check-farmer#AC-06` - legacy no-day report is timely; `acreage-report-spot-check-farmer#AC-07` - acres and day read from different rows
- Fix sketch: pass the recorded election day or signup-window basis into `fsaEligibility`, retire the day-30 constant from reads, treat a missing day as the deadline day, and read acres plus day from the same latest key.
- Acceptance: a day-280 election in the window is reported and accepted as day 280; a day-100 election still reports `MISSED_ENROLMENT`.
- Priority: P1 - High, though confined to FSA.

### K3. Embryo-donor genetics stamp leaks into every later calf (H1 L1; 2 findings across 1 audit)
- Root cause: `embryoDonorGenetics` is written on ET success and never consumed or cleared, and `donorGeneticsStamp` sums EPDs across donor records, so donor merit is both permanent and overstated.
- Modules/files: livestock-husbandry; `advanced-reproduction.ts#transferEmbryo`, `#donorGeneticsStamp`; `livestock-cohorts.ts#writeHerdCalvingGenetics`.
- Representative findings: `breeding-genetics-farmer#F-BG-09` - the embryo-donor genetics stamp is never cleared; `breeding-genetics-farmer#F-BG-13` - the donor stamp sums EPDs across records
- Fix sketch: delete the stamp at calving and on non-ET re-breeding, keeping the transfer record as history; average (or take the latest active record) per trait in the donor stamp.
- Acceptance: after one ET calving the next natural calf carries the dam herd's EPDs and its own dam id; a two-record donor yields the mean EPD.
- Priority: P1 - corrupts the genetics ledger, inbreeding inputs and EPD premium for the rest of the run.

### K4. AI inputs (method/sire/semen/heat detection) unreachable and inert (H1 M2 L2; 5 findings across 2 audits)
- Root cause: Generated provider schemas keep only argument words named in the tool description, and the Night sync path calls `syncProtocolConception({args:{}})` without persisting or forwarding sire, semen or heat detection. The premium AI path therefore always resolves with defaults and charges no straw or tank use.
- Modules/files: livestock-husbandry; `tools/registry.ts#mutationToolArgKeys`, `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `advanced-reproduction.ts#scheduleSyncProtocol`/`#advanceReproductionNight`, `labor-system.ts#runNightDomainPasses`, `livestock-genetics.ts#syncProtocolSireSelection`, `registry/advanced-reproduction.ts` description.
- Representative findings: `breeding-genetics-farmer#F-BG-04` - breed cannot express AI method, sire, semen or heat detection; `advanced-reproduction-farmer#F1` - live timed AI never receives a sire/semen/nitrogen selection; `breeding-genetics-farmer#F-BG-05` - timed AI forgets the chosen inputs and charges nothing; `advanced-reproduction-farmer#F5` - `donorHerdId` survives schema narrowing by accident
- Fix sketch: hand-written `inputSchema` for `manage_livestock`/`transfer_embryo`; persist `sireId`, `semenSku`, `heatDetection` on `SyncProtocolRecord` and pass them into `syncProtocolConception`; charge the semen fee and draw the tank exactly like direct AI; correct the day-claim description (F-BG-11).
- Acceptance: `breed method=ai semenSku=premium` reaches the AI branch and changes the computed chance for the same herd/day; an unknown SKU falls back to standard without throwing.
- Priority: P1 - advertised capability is dead and the synchronization premium buys default inputs.

### K5. Embryo transfer skips breeding readiness (M2; 2 findings across 2 audits)
- Root cause: `transferEmbryo` checks only recipient open status and species compatibility, not the shared `isBreedingReady` age/condition gate that breed and sync enforce.
- Modules/files: livestock-husbandry; `advanced-reproduction.ts#transferEmbryo`, `#isBreedingReady`.
- Representative findings: `advanced-reproduction-farmer#F3` - embryo transfer skips breeding readiness; `breeding-genetics-farmer#F-BG-10` - same defect, re-derived
- Fix sketch: call `isBreedingReady(recipient)` before charging the 250,000-cent transfer.
- Acceptance: a mature, conditioned, open recipient transfers; a day-old calf recipient returns `BREEDING_NOT_READY` and no cash moves.
- Priority: P2.

### K6. Reproduction record caps are wrong in both directions (M2; 2 findings across 1 audit)
- Root cause: The sync-protocol cap counts lifetime records because completed protocols are never pruned, while embryo transfers have no cap at all and the donor side is unrecorded.
- Modules/files: livestock-husbandry; `advanced-reproduction.ts#scheduleSyncProtocol`, `#transferEmbryo`; `state/invariants-extra.ts#assertExpansionState`; `state/foundation-seams.ts#FOUNDATION_BOUNDS`.
- Representative findings: `advanced-reproduction-farmer#F2` - the 8-protocol cap is a lifetime cap; `advanced-reproduction-farmer#F4` - embryo transfers are unbounded and the donor side is unrecorded
- Fix sketch: count only uncompleted protocols or prune completed ones; add `maxEmbryoTransfers` enforced in the tool and invariant; record the donor-side flush.
- Acceptance: eight completed protocols then a ninth booking succeeds; transfers stop at the cap with `RECORD_CAP_EXCEEDED`.
- Priority: P2.

### K7. ET forecast row clamps the day but not the year (L2; 2 findings across 2 audits)
- Root cause: `transferEmbryo` writes `dueDay: Math.min(365, day + gestationDays)` with the current `dueYearIndex`, compressing late-season transfers into day 365 of the same year.
- Modules/files: livestock-husbandry; `advanced-reproduction.ts#transferEmbryo`.
- Representative findings: `advanced-reproduction-farmer#F6` - ET forecast parturition row clamps to day 365; `breeding-genetics-farmer#F-BG-12` - same defect, re-derived
- Fix sketch: compute the absolute ordinal and split it into year/day like the breed handler; the forecast row remains `forecastOnly`.
- Acceptance: a day-300 transfer of a 283-day gestation projects the correct day of the next year; a day-1 transfer stays in-year.
- Priority: P2.

### K8. Genetics selection, retention and valuation disagree across consumers (M3 L1; 4 findings across 1 audit)
- Root cause: Pair inbreeding prefers a parent's coefficient over the pair estimate, the 400-record ledger cap evicts active ancestors that pedigree walks still need, outlet quotes apply genetics/welfare premiums inconsistently, and `replacementRate` is unclamped.
- Modules/files: livestock-husbandry; `livestock-genetics.ts#selectMatings`, `#replacementRate`; `livestock-cohorts.ts#GENETICS_LEDGER_CAP`, `#appendGeneticsRecord`; `registry-livestock-depth.ts` auction book value; `registry-livestock.ts` direct sale.
- Representative findings: `breeding-genetics-farmer#F-BG-01` - pair inbreeding taken from a parent first; `breeding-genetics-farmer#F-BG-08` - ledger cap silently prunes active ancestors; `breeding-genetics-farmer#F-BG-07` - genetics premium only at auction, welfare only at direct sale; `breeding-genetics-farmer#F-BG-03` - `replacementRate` can go negative
- Fix sketch: compute the pair first and use parent values only as fallback; pin ancestor records or persist the ancestor chain on offspring; one per-head quote helper (genetics + welfare + condition) for sell/auction/processing; clamp the rate to 0..1.
- Acceptance: a shared-grandsire pair is rejected even when a parent record carries `inbreedingPct: 0`; with 400 active records the sire is still resolvable; all outlets quote the same premium.
- Priority: P2.

### K9. FSA spot check and valuation reads are not authoritative (M4 L2; 6 findings across 1 audit)
- Root cause: The payment path falls back to base acres and whole-field acres instead of standing/history evidence, while receivable valuation, notice fields and mismatch codes have no consumer or duplicate authorities.
- Modules/files: programs; `programs.ts#fsaPlantedAcresForCrop`, `#fsaReceivableValuation`, `registry/programs.ts`.
- Representative findings: `acreage-report-spot-check-farmer#AC-03` - base-acre fallback makes the spot check tautological; `acreage-report-spot-check-farmer#AC-04` - zone planting counts whole-field acres; `acreage-report-spot-check-farmer#AC-05` - FSA receivable haircut is quote-only; `acreage-report-spot-check-farmer#AC-11` - reporting edge is partly caller-controlled (economic)
- Fix sketch: return base acres as advisory only and withhold payment without standing/history; sum zone acres; carry the haircut in the NAV receivable bucket or document cash basis; add `FILED_BELOW_PLANTED`; print the pre-payment valuation.
- Acceptance: zero planted plus zero history withholds payment; a 10-acre zone on a 100-acre field reports 10.
- Priority: P2.

### K10. Enterprise retirement discards state without settlement (M1 L1; 2 findings across 1 audit)
- Root cause: `retire_enterprise` clears the livestock/apiary arrays without posting disposal entries, settling contracts, releasing liens or cancelling bound work orders and scheduled items; the apiary branch even marks contracts settled without moving cash.
- Modules/files: livestock-husbandry; `registry/diversification.ts` retire branch; `apiary-booking-fee.ts#pollinationDepositOnceKey`, `#pollinationSettlementOnceKey`.
- Representative findings: `adaptive-strategy-switching-farmer#F15-02` - livestock retirement discards state without settlement; `adaptive-strategy-switching-farmer#AS-02` - apiary retirement marks contracts settled without settling cash
- Fix sketch: engine helpers `retireLivestockEnterprise`/apiary settlement that price remaining value into a disposal or write-off entry, cancel or reassign work orders, settle contracts, release liens, then clear the arrays and return settled cents.
- Acceptance: after retirement cash plus write-off equals the removed NAV and no work order, scheduled item or contract references a removed id; a second retirement posts nothing.
- Priority: P2.

### K11. Beneficial release prices two charges for one input (M1 L1; 2 findings across 1 audit)
- Root cause: A lot-backed release both posts the full acreage cash charge and consumes a lot unit without writing down its value; the under-cover release is priced on whole-field acres although the IPM benefit applies only under cover.
- Modules/files: pests; `beneficials.ts#releaseBeneficials`, `#consumeBeneficialLot`; `registry/greenhouse.ts`; `protected-cultivation.ts#protectedCoverAcres`.
- Representative findings: `beneficial-insects-farmer#BI-01` - lot-backed release charges cash and consumes the lot without a write-down; `beneficial-insects-farmer#BI-08` - under-cover release priced on whole-field acres
- Fix sketch: choose cash or lot consumption with a proportional write-down entry; price greenhouse release on `protectedCoverAcres` or document whole-field suppression intent.
- Acceptance: a 2-unit 3,600-cent lot after one release has one total charge and 1 unit worth 1,800 cents; a 1-acre greenhouse costs one acre-band.
- Priority: P2.

### K12. Beneficials coverage, readouts and validation drift (M1 L4; 5 findings across 1 audit)
- Root cause: Profiles target only two pest guilds (nothing for typical greenhouse crops), status readouts use the target list rather than the settled guild, `MIN_SUPPRESSION` is unreachable, two release surfaces return different error codes and expired records are never pruned.
- Modules/files: pests; `beneficials.ts#BENEFICIAL_PROFILES`, `#activeBeneficialReleaseView`, `#MIN_SUPPRESSION`; `pests.ts#PEST_PROFILES`; `field-work.ts` vs `greenhouse.ts` release handlers.
- Representative findings: `beneficial-insects-farmer#BI-02` - beneficials exist for only two pest guilds; `beneficial-insects-farmer#BI-03` - suppression readouts disagree with settlement; `beneficial-insects-farmer#BI-04` - `MIN_SUPPRESSION` never binds; `beneficial-insects-farmer#BI-06` - same invalid id returns different codes
- Fix sketch: add protected-cultivation pest profiles or disclose supported crops and return the list; pass the settled guild; lower or document the floor; share one validator and code; prune inactive records with a retention bound.
- Acceptance: a greenhouse tomato whitefly stand can release a targeting organism; no pressure yields suppression 1 matching settlement; both tools return the same code and supported list.
- Priority: P2.

### K13. Storage bin intake and bait authorities disagree (M2 L1; 3 findings across 1 audit)
- Root cause: `move` skips the moisture/handling mixing gate that `store_grain` enforces, and `binBaited` is written only by prep, ignored by the Night multiplier, while the readout defaults an absent flag to true.
- Modules/files: storage-logistics; `registry/storage.ts#moveStorageLot`, `store_grain`, `bin_prep_status`; `storage-logistics.ts#transferGrainLot`, `#baitStoragePests`, `#binPrepSpoilageMultiplier`.
- Representative findings: `bin-silo-steward-farmer#BIN-01` - `move` skips the mixing gate; `bin-silo-steward-farmer#BIN-02` - paid pest bait never refreshes the prep multiplier; `bin-silo-steward-farmer#BIN-04` - prep readout reports baited when the flag is absent
- Fix sketch: call `binMixingDecision` from `moveStorageLot`; derive bait freshness from one authority that `baitStoragePests` updates; report an absent flag as false with the effective multiplier.
- Acceptance: a 20% lot moved into a 13% bin is refused `BIN_MOISTURE_SPREAD`; prep then bait yields multiplier 0.45; a same-band move succeeds.
- Priority: P2.

### K14. Reportable standstill is unenforced or unobservable (M1 L2; 3 findings across 1 audit)
- Root cause: Premises distance cannot resolve for neighbour herds so ASF/PRRS radius checks are skipped, `depopulationPlan` clamps an invalid head count to the whole herd, and the observation standstill read omits `purchaseOnFile`, disagreeing with the sale gate.
- Modules/files: livestock-health, compliance-system; `livestock-sale-gate.ts#persistedZoneDistanceMiles`, `#insideStandstillRadius`; `livestock-reportable.ts#depopulationPlan`; `observe-alerts.ts`; `livestock-husbandry.ts#arrivalStandstill`.
- Representative findings: `biosecurity-disease-farmer#F-BD-02` - standstill radius resolves no neighbour distance; `biosecurity-disease-farmer#F-BD-04` - missing head count treated as whole herd; `biosecurity-disease-farmer#F-BD-05` - observation omits `purchaseOnFile`
- Fix sketch: give premises a real distance authority and fail closed for swine standstills; return `allowed: false` for an invalid count; pass `herd.purchaseOnFile` at both observation sites.
- Acceptance: a second swine herd within radius is refused `STANDSTILL_BLOCK`; `depopulationPlan(headCount: 0)` removes nothing; a herd with `purchaseOnFile` publishes the alert.
- Priority: P2.

### K15. Livestock reserves and condition reads have multiple authorities (M1 L2; 3 findings across 1 audit)
- Root cause: The worst hunger/thirst tier rollup has no public reader, the reserves read trusts a caller `heatedWater` label, and condition double-counts health for species without a growth ratio.
- Modules/files: livestock-husbandry; `livestock-reserves.ts#herdDetailNutritionStatus`; `registry/foundation.ts#herdStatus`; `registry-livestock-depth.ts` reserves action; `livestock-tick-helpers.ts#herdSufficiency`.
- Representative findings: `body-condition-reserve-farmer#BC-02` - status never exposes worst hunger/thirst tier; `body-condition-reserve-farmer#L-66-1` - reserves read trusts caller `heatedWater`; `body-condition-reserve-farmer#L-66-2` - health double-counted into condition
- Fix sketch: publish worst tiers, affected and per-tier heads from `herdDetailNutritionStatus`; derive heated water from state and echo caller values as `ignoredArgs`; fold health once into condition.
- Acceptance: a 40% water share reports `worstThirst: parched` with affected heads; a herd without a heater still reports frozen fraction when the caller claims heated.
- Priority: P2.

### K16. Certification multi-year accounting is unreachable or inconsistent (M1 L1; 2 findings across 1 audit)
- Root cause: The 3-year organic transition cannot complete in a 365-day run, and the expected-record readout subtracts transition years while the premium gate counts them.
- Modules/files: compliance-system; `certifications.ts#certificationUnreachableThisRun`, `#certificationStatus`, `#certificationExpectedRecords`, `#certificationRecordsComplete`; `registry/certification.ts`.
- Representative findings: `certified-organic-ecosystem-farmer#F09-01` - organic transition unreachable in a 365-day run; `certified-organic-ecosystem-farmer#CEO-05` - expected-record readout disagrees with the premium gate
- Fix sketch: publish a run-length-aware transitional profile or return `premiumCarryoverOnly`, and share one record-year basis between readout and gate.
- Acceptance: an organic application on day 1 reports carryover-only and a year-3 carried state is certified at 18%; the reported record count equals the gate's.
- Priority: P2 - documented horizon limit, but the fee can be spent with no in-run premium.

### K17. Advertised registry surface drifts from handler behaviour (L5; 5 findings across 5 audits)
- Root cause: Descriptions, recorded arg surfaces, action enums and exports are maintained separately from handlers, so capabilities are undiscoverable, silently admitted or dead; prompt-referenced implementation maps are also missing.
- Modules/files: automation/labour-system (`advance_one_day`), pests (`manage_greenhouse` lotId), livestock-husbandry (`MANAGE_LIVESTOCK_ACTIONS`), programs (`allocateExtendedPrograms`), docs (`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` absent).
- Representative findings: `adaptive-strategy-switching-farmer#AS-01` - `advance_one_day` handler is a no-op shadow of dispatcher logic; `beneficial-insects-farmer#BI-05` - handler reads `lotId` but the recorded surface omits it; `biosecurity-disease-farmer#F-BD-03` - `MANAGE_LIVESTOCK_ACTIONS` is a dead export; `certified-organic-ecosystem-farmer#CEO-04` - `allocateExtendedPrograms` has no live caller
- Fix sketch: derive schemas, descriptions and enums from one handler-key source with unit assertions; move `advance_one_day` to the clock group or mark it dispatcher-owned; add `lotId` to the recorded surface; call or demote the dead helpers; restore the referenced maps (`bin-silo-steward-farmer#BIN-03`).
- Acceptance: strict mode accepts `lotId`; every handler key is advertised; a dispatcher call advances exactly one day once.
- Priority: P2 - each item is Low but the joint fix is cheap and prevents silent drift.

### K18. Orchard pollination lens has no in-horizon monetization or grade penalty (M2; 2 findings across 1 audit)
- Root cause: Bearing ages of 3-5 years exceed the 365-day horizon for newly planted blocks, and a bloom-spray insecticide breach only multiplies yield by 0.88 without capping fruit grade, while the apiary side is fully priced.
- Modules/files: perennial-blocks, crop-completion, pests; `perennial-blocks.ts#PERENNIAL_PROFILES`, `#harvestBlock`, `#perennialBlockView`; `crop-completion-harvest.ts` bloom-spray branch; `crop-quality.ts#beeHazardYieldFactor`; `apiary-quality.ts#beekeeperFallout`.
- Representative findings: `apiary-orchard-pollination-grade-farmer#F106-01` - fresh orchard blocks cannot bear within the horizon; `apiary-orchard-pollination-grade-farmer#F106-02` - bloom-spray breach does not dock fruit grade
- Fix sketch: seed at least one bearing opening block (or a published horizon override) and keep the `bearsWithinHorizon` disclosure; extend the bee-hazard outcome to a grade cap for pollinator-dependent fruit.
- Acceptance: a year-0 apple block reports `bearsWithinHorizon: false` and refuses `NOT_BEARING`; a block sprayed at full bloom yields a strictly lower grade than an unsprayed one.
- Priority: P2 - F106-01 is a disclosed structural limitation, F106-02 is a missing economic leg.

### K19. Fish harvest completion bypasses settlement and releases (M1 L1; 2 findings across 1 audit)
- Root cause: The scheduler completes ordinary fish harvest orders while deliberately skipping crop settlement, so the pond stays unharvested and the order cannot be reactivated; tool completion patches status directly instead of `completeWorkOrder`, leaking machine/operator bindings.
- Modules/files: livestock-husbandry; `animal-enterprises.ts#createFishHarvestWorkOrder`, `#harvestFishPond`; `scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder`; `scheduler/index.ts` `isFishHarvest`.
- Representative findings: `aquaculture-fish-pond-farmer#AQ-01` - harvest order completes without harvesting the pond; `aquaculture-fish-pond-farmer#AQ-05` - harvest completion leaks machine/operator bindings
- Fix sketch: settle the pond inside the scheduler completion branch (or exclude fish orders from progression, or accept a completed order in `harvestFishPond`); release bindings through a force-complete helper.
- Acceptance: ticking a fish order to completion harvests exactly once with one lot minted; after a tool harvest `machineId`/`operatorId` are null and `lastMachineId` is set.
- Priority: P2.

### K20. Fish lot and pond lifecycle has no lawful exits or clean rests (M2 L1; 3 findings across 1 audit)
- Root cause: Grade-C lots are blocked as `UNSOUND_LOT` with a pond action named as the enabling tool and no disposal path; `sell_fish` ignores `lotId` and FIFO-draws across lots behind an all-lots lien guard; restock keeps stale per-cycle pond state and the mass-mortality stamp has no reader.
- Modules/files: livestock-husbandry; `animal-enterprises.ts#fishLotConsumptionBlock`, `#sellFish`, `#fishGrade`, `#stockFishPond`; `crop-animal-expansion.ts#sell_fish`; `lender.ts#fishLienSaleGuard`.
- Representative findings: `aquaculture-fish-pond-farmer#AQ-02` - grade-C fish lot has no lawful exit; `aquaculture-fish-pond-farmer#AQ-03` - `sell_fish` is not lot-bound; `aquaculture-fish-pond-farmer#AQ-04` - restock keeps stale pond state
- Fix sketch: add a zero-value disposal action or settle a C lot at the 0.85 grade price; accept `lotId`/`lot_id` and draw from that lot only; clear per-cycle fields on stocking and consume or drop the mortality stamp.
- Acceptance: a C lot is disposed with a posted cost or sold at the C price; selling by lot id consumes exactly that lot; restock starts at 100% oxygen and 0 disease pressure.
- Priority: P2.

## Cross-cutting root causes
- Caller input trusted as state - K1 (FSA documents/references, disease declaration), K15 (`heatedWater` label)
- Readout/settlement authority split - K2, K12, K13, K15, K17
- Completion paths bypass shared settlement helpers - K10, K13, K19, K6
- Generated schemas/descriptions from description words - K4, K17
- Multi-year mechanics vs 365-day horizon - K16, K18
- Record caps and retention - K6, K8, K12

## Backlog overlap hints
- FSA/programs - likely overlaps CORE_BACKLOG modules: programs (B681, B684, B583, B697, B698)
- Reproduction/genetics - livestock-husbandry (B037, B100), livestock-health (B146)
- Beneficials - pests (B642, B646); catalog-decision beneficial rows (B095, B097, B099, B101)
- Storage bins - storage-logistics (B015, B238, B244, B395, B397, B415)
- Biosecurity - livestock-health (B052 HPAI hold), compliance-system
- Orchard/perennial - perennial-blocks (B019, B630, B636), crop-completion (B210, B266)
- Certification - compliance-system; carryover is flagged as a runner/persistence decision (B103, B688)
- Body condition/reserves - livestock-husbandry (B325, B551), livestock-health (B076)
- Aquaculture - no direct CORE_BACKLOG module match found; nearest is livestock-husbandry

## Context notes
- Every audit in this chunk is source-verified only and states runtime was not re-probed; no runtime claim is promoted here.
- Prior items marked resolved/not reproduced: AR-01, AR-02 (residuals F5, F6); BC-01 resolved, BC-03 not reproduced; BF-01, BF-03 and the evasion-fine gap resolved; F-BG-02 resolved; M-61-1 and L-61-2 addressed; H-42-1 resolved; M-42-3 partially reproduces via BIN-02.
- Unranked economic notes: aquaculture's first stocked cycle loses money even at perfect survival (provisional anchors, source arithmetic); AC-11 says the reporting edge is not established.
- `apiary-orchard-pollination-grade-farmer#F106-01` is a disclosed scenario/horizon limitation rather than hidden state.
- `bin-silo-steward-farmer#BIN-03` flags a prompt/doc inconsistency: the prompt names lat.md maps that do not exist.
- No Critical or Info findings were established in this chunk; all severities are the auditing agents' rankings.
