# Digest C41b - scenario-perspectives
Scope: 12 audits (agent-readiness-v6 scenario personas). Severity totals: C0 H7 M19 L35.
Audits digested: supplier-standing-shock-hedger-farmer, swine-pork-farmer, tax-aware-farmer, three-enterprise-shared-capacity-farmer, tile-drainage-farmer, transplant-nursery-farmer, value-added-direct-marketing-farmer, variety-selection-farmer, verification-ready-farmer, vertebrate-pest-farmer, weed-program-farmer, welfare-premium-farmer

## Clusters
### K1. Tax deduction arithmetic double-counts basis and deducts caps (H2; 2 findings across 1 audit)
- Root cause: The return sums every `tax_basis:` key ever recorded (no year scope, no disposal removal) and a machine purchase records the same cost under both equipment and machine ids, so one purchase yields repeated doubled deductions; separately the prepaid-input cap is subtracted as if it were actual expense.
- Modules/files: `src/farmbench/engine/tax.ts#recordPurchaseBasesFromLedger`, `#recordedPurchaseBasisCents`, `#taxElectionState`, `#stateDerivedTaxPosition`; `calibrated-finance.ts#prepaidInputCapCents`; consumed by `finance-tax.ts#file_tax_return`.
- Representative findings: `tax-aware-farmer#TAX-05` - same cumulative purchase basis deducted every year, each purchase recorded twice; `tax-aware-farmer#TAX-07` - prepaid-input cap deducted as an expense.
- Fix sketch: Scope basis to the acquisition year (or persist a depreciation schedule with remaining basis), record one basis key per asset, reduce on disposal; deduct `min(actual prepaid input expense, cap)`.
- Acceptance: a 100,000c machine gives exactly one year-0 deduction and zero new expensing in year 1; no prepaid purchases means zero cap deduction, while 80,000c prepaid against 100,000c income deducts 50,000c.
- Priority: P1 - every return is wrong in the farmer's favor; money mint on the tax path.

### K2. Tax measurement and readouts read the wrong accounts (H1 M1 L2; 4 findings across 1 audit)
- Root cause: `close_period` zeroes the income accounts that `ordinaryTaxIncomeCents` later measures, so a post-close filing reports zero income and the day-365 extension memo stops firing; the prepaid-tax readout reads `prepaid_expenses` instead of `prepaid_taxes`; the 20% rate is a duplicated literal and the post-filing quarterly suggestion recomputes with zero deductions.
- Modules/files: `src/farmbench/engine/tax.ts#ordinaryTaxIncomeCents`, `#measuredTaxIncomeCents`, `#postYearEndTaxExtension`, `#stateDerivedTaxPosition`; `ledger.ts#closePeriod`; `finance-tax.ts#close_period`, `#file_tax_return`; `finance-filings.ts`.
- Representative findings: `tax-aware-farmer#TAX-06` - closing before filing erases measured income; `tax-aware-farmer#TAX-08` - prepaid-tax readout reads the wrong ledger account; `tax-aware-farmer#TAX-09` - filing readouts hardcode 20%; `tax-aware-farmer#TAX-10` - quarterly suggestion ignores deductions.
- Fix sketch: Snapshot year income at close (or refuse filing after close) and keep one measurement authority; read `finance.taxPrepaidCents`; export `PROVISIONAL_INCOME_TAX_RATE_BPS`; store filed tax due for the suggestion.
- Acceptance: after a close the return reports pre-close income and unchanged tax due; a 10,000c estimated payment shows 10,000 prepaid regardless of input prepayments; suggested quarterly equals a quarter of filed due.
- Priority: P1 - filing after the ordinary close is a routine agent sequence and wipes the tax base.

### K3. Verification audit-ready lifecycle has dead ends (H2 M2 L1; 5 findings across 1 audit)
- Root cause: Delegated-review exclusion is never fed by production callers, an issue never clears because nobody sets `reworkComplete`, `auditReady` requires all-PASS across all retained years, delegation reviews share the 200-outcome cap with field checks, and the persona's readiness rewards are mostly non-scoring.
- Modules/files: `runner/rankability.ts#verificationRankabilityConsequence`; `season/attempt.ts`; `engine/verification.ts#openIssue`; `engine/delegation.ts`; `engine/conduct.ts`; `scoring.ts`.
- Representative findings: `verification-ready-farmer#VR-01` - rankability exclusion has no producer; `verification-ready-farmer#VR-02` - an issue can never be marked reworked; `verification-ready-farmer#VR-07` - prior-year issues block this year's credit; `verification-ready-farmer#VR-14` - delegation reviews share the outcome budget.
- Fix sketch: Pass `delegatedReview` counts into `shouldExcludeFromRanking`; set `reworkComplete` on a later PASS for the same order/kind; evaluate all-PASS on `yearOutcomes`; give delegation outcomes a separate bounded list.
- Acceptance: `reviewedBad = 1` excludes with `UNVERIFIED_DELEGATED_WORK`; ISSUE day 10 then PASS day 20 makes `auditReady` reachable; 200 delegation reviews leave field outcomes intact.
- Priority: P1 - the verification persona's clean-audit credit is unreachable after one issue.

### K4. Chain-audit write path accepts state the invariant rejects and reports false OK (H1 M1; 2 findings across 1 audit)
- Root cause: `record_chain_audit` stores an unbounded note that the state invariant rejects on the next validated tick (harness TypeError), and it resolves colliding duty ids by first match while returning `OK` even when `recordChainAudit` silently wrote nothing.
- Modules/files: `tools/registry/foundation.ts` (`record_chain_audit`); `engine/state/invariants-advanced-systems.ts#assertChainAuditRecord`; `engine/chain-audit.ts#recordChainAudit`.
- Representative findings: `verification-ready-farmer#VR-03` - oversized chain-audit note poisons state; `verification-ready-farmer#VR-04` - ambiguous duty resolution and silent no-op reported OK.
- Fix sketch: Validate `note.length <= MAX_SHORT_TEXT` before writing; resolve the duty within the selected chain; return the actual record status and reject when no row changed.
- Acceptance: a 2,001-char note is rejected with state unchanged; a value-added `sell` duty records a row; an evidence tool from another chain is rejected with the allowed list.
- Priority: P1 - a legal tool call can crash the next tick.

### K5. Selling a processing/postharvest structure leaves the line and capacity live (H1; 1 finding across 1 audit)
- Root cause: Lines are recorded both in `extendedSystems.*.lines` and as `structures` rows; `sell_structure` removes the structure but not the line, and `structureInUse` does not treat lines as occupancy, so capital is recovered while processing capacity keeps running.
- Modules/files: `tools/registry/structures.ts#structureInUse`, `sell_structure`; `engine/value-added-processing.ts#buildProcessingLine`, `#processValueAddedBatch`; `engine/postharvest.ts#buildPostharvestLine`, `#processHarvestLot`.
- Representative findings: `value-added-direct-marketing-farmer#VA-04` - selling a line's structure leaves the line and its capacity live.
- Fix sketch: Treat line ids as in-use with `enablingTool: decommission_processing_line` (or remove the line on sale and refuse while a batch is active); add an invariant that every line id has a structure; mirror the protected-cultivation cleanup.
- Acceptance: selling a cheese-line structure is refused with `PRECONDITION_FAILED` and the decommission tool, and after decommission `process_value_added_batch` returns `UNKNOWN_ID`; an unrelated structure still sells.
- Priority: P1 - economically exploitable (full capacity without the asset) and misreports NAV.

### K6. Manual livestock settlement bypasses the Night authority (M2; 2 findings across 2 audits)
- Root cause: `parturition`/`assistBirth` tool paths round the litter, skip the gestation-loss roll and never stamp the farrowing date, while the Night path applies the loss draw, fractional accumulator and stamps that the re-breed interval reads - so manual events dodge pregnancy risk and allow early re-breeding.
- Modules/files: `tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock`, `#assistBirthLivestock`; `engine/livestock-breeding.ts#advanceHerdGestation`; `engine/livestock-tick.ts`.
- Representative findings: `swine-pork-farmer#SW-02` - two farrowing authorities diverge; `welfare-premium-farmer#WP-07` - manual calving paths bypass the Night gestation authority.
- Fix sketch: Extract one calving/farrowing settlement helper (loss roll, litter accumulator, dystocia, farrowing stamp, colostrum) and call it from all manual and Night paths; keep the `NOT_DUE` guard.
- Acceptance: a manual calving can lose the pregnancy, stamps the farrowing date so `REBREEDING_TOO_SOON` applies for 160 days, and litter equals the Night path for the same seed; a pre-due manual calving still returns `NOT_DUE`.
- Priority: P1 - one shared engine fix removes a reproduction exploit in two personas.

### K7. Welfare policy applied inconsistently across outlets and scoring (M3 L2; 5 findings across 1 audit)
- Root cause: The below-minimum welfare multiplier (0.9-1.0) is applied on direct and auction sales without the processor's hard floor, auction transport computes a violation but never records it, caller-declared transport condition/hours price the sale, bedding staleness is scored only for poultry, and crowding uses the species cap instead of the assigned barn capacity.
- Modules/files: `engine/livestock-welfare.ts#welfarePremiumMultiplier`, `#transportWelfare`; `tools/livestock/registry-livestock.ts`; `registry-livestock-depth.ts`; `engine/housing.ts#checkHousingCapacity`.
- Representative findings: `welfare-premium-farmer#WP-04` - below-minimum herd still sells at 0.9-1.0; `welfare-premium-farmer#WP-05` - auction transport can violate welfare without a record; `welfare-premium-farmer#WP-06` - caller-declared transport prices the sale; `welfare-premium-farmer#WP-09` - space score uses the global species cap.
- Fix sketch: Gate (or steeply discount) live-animal outlets on `meetsMinimumStandard`; record the auction violation; derive hours from destination distance and condition from herd state; score bedding for all housed species; use housing `capacityHead` when assigned.
- Acceptance: a score-20 herd is refused or heavily discounted everywhere with `get_welfare_report` named; a poor 12-hour auction records one violation; a distant sale carries derived hours when the caller sends 0; 80 cows in a 200-head barn are not 'overstocked'.
- Priority: P1 - the welfare premium can be earned without meeting the standard, which is the persona's premise.

### K8. Variety ranking is a partial advisor and refuge compliance is self-attested (M2; 2 findings across 1 audit)
- Root cause: The ranker receives only crop, GDD and frost risk (plus soil class from the tool) - compaction, stone, lime, water and history never enter, and no destination channel is accepted; refuge acres are taken from the caller's attestation stamped on the seed lot rather than measured refuge plantings.
- Modules/files: `tools/registry/observe.ts#get_variety_ranking`; `engine/varieties.ts#rankVarieties`; `engine/input-market.ts#refugeOrderGate`, `#persistedRefugeAcres`; `engine/specialty-contracts.ts#refugeComplianceMet`.
- Representative findings: `variety-selection-farmer#F-VS-01` - ranking ignores field stress and destination price; `variety-selection-farmer#F-VS-02` - refuge compliance rests on caller attestation.
- Fix sketch: Feed field-backed stress factors and an optional destination quote into the ranking and stamp the chosen ranking on the planting order; derive refuge acres from persisted refuge plantings and treat attestation as echoed.
- Acceptance: two fields differing only in compaction/stone rank differently and a destination changes at least one row; an order attesting 20/100 refuge with none planted is refused `REFUGE_SHORTFALL`, and passes after 20 acres are planted.
- Priority: P2 - advice quality and a compliance loophole, no money mint established.

### K9. Paid actions proceed without a required precondition (M1 L1; 2 findings across 2 audits)
- Root cause: A supplier hold is enforced only in `request_credit`, not in `placeInputOrder`, so cash procurement continues while held; a zero-health transplant batch is consumed into a fully paid planting work order because `useTransplantBatch` never checks `healthPct > 0`.
- Modules/files: `tools/registry/finance-credit.ts`; `engine/input-market.ts#placeInputOrder`; `engine/transplants.ts#useTransplantBatch`; `registry-work-order-planting.ts#createPlantingWorkOrder`.
- Representative findings: `supplier-standing-shock-hedger-farmer#SUP-02` - a supplier hold does not block input procurement; `transplant-nursery-farmer#F102-02` - zero-health batch can still be planted into a fully paid work order.
- Fix sketch: Read `supplierHoldOnRecord` in the order path and return `SUPPLIER_HOLD` with `enablingTool: clear_supplier_hold`; reject `healthPct <= 0` with `TRANSPLANT_UNVIABLE` and `enablingTool: raise_transplants` before creating the order.
- Acceptance: a held supplier order returns `SUPPLIER_HOLD` with no cash or delivery and succeeds after reinstatement; a zero-health batch creates no work order and stays intact, while a 50-health batch plants at the halved population factor.
- Priority: P2 - documented gate bypass and wasted paid work, but no mint established.

### K10. Swine outlets cannot cover the purchase price (M1; 1 finding across 1 audit)
- Root cause: On provisional catalog anchors, live cull and carcass outlets pay at most 29,040c / 26,913c against a 30,000c purchase, so buy-finish-sell always loses unless the agent farrows or cures.
- Modules/files: `catalog/data/animals/animals.json`; `engine/livestock-breeding.ts#defaultCullPriceCentsPerHead`; `tools/registry/markets.ts` (carcass pricing).
- Representative findings: `swine-pork-farmer#SW-04` - swine outlets pay less than the purchase price.
- Fix sketch: Reconcile the provisional pork anchor, purchase price and carcass dressing basis in the catalog and publish the intended profitable path; do not change the engine formula alone.
- Acceptance: a catalog consistency test shows the intended outlet/grow path covers purchase plus feed at market weight; a low-weight low-condition hog still grades down.
- Priority: P2 - arithmetic on provisional anchors, needs a calibration owner decision.

### K11. Shared-capacity accounting drops enterprise identity and ignores published defaults (M1 L1; 2 findings across 1 audit)
- Root cause: Work orders carry `enterpriseId` but shared costs post farm-wide with no allocation, so per-enterprise economics is unanswerable; `DEFAULT_CAPACITY_RESOURCES` advertises `crew: 2` while `capacityResourcesForState` always returns `1 + employed`.
- Modules/files: `engine/scheduler/work-orders.ts#WorkOrderState.enterpriseId`; `engine/ledger.ts`; `engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES`, `#capacityResourcesForState`; `observe-views.ts`.
- Representative findings: `three-enterprise-shared-capacity-farmer#TESC-01` - shared-asset costs have no enterprise attribution; `three-enterprise-shared-capacity-farmer#TESC-02` - published default crew is ignored.
- Fix sketch: Thread `enterpriseId` into ledger posting metadata for fuel, wear, cooler and labour and expose a per-enterprise economics readout; honour `base.crew` or set the default to 1 with a corrected comment.
- Acceptance: one generator fuel debit splits across three allocation records summing to the posted cents; a state with no labour seam and `base.crew: 2` yields two slots, and two employed hands yield three regardless.
- Priority: P2 - decision support gap, NAV unchanged.

### K12. Tile install surface validates nothing and misstates the repair expense (M1 L2; 3 findings across 1 audit)
- Root cause: `repair_tile` capitalizes to `structures` instead of expensing to `repairs`, so storm damage never lowers profit; `install_tile` echoes caller design fields but always installs `DEFAULT_TILE_SYSTEM` without consulting `TILE_DESIGN_BOUNDS`, and derives cash by subtraction instead of from the ledger.
- Modules/files: `tools/registry/infrastructure.ts#repair_tile`; `engine/crop-interventions.ts#applyTileRepairCompletion`; `tools/registry/field-work.ts#install_tile`; `engine/tile-drainage.ts#validateTileSystem`.
- Representative findings: `tile-drainage-farmer#D-01` - tile repair capitalized instead of expensed; `tile-drainage-farmer#D-02` - install accepts design fields but installs the default; `tile-drainage-farmer#D-03` - cash derived by subtraction.
- Fix sketch: Expense repairs and keep installation capitalized; parse/validate the design against `TILE_DESIGN_BOUNDS` (or remove the keys); set `cashCents` from `accountBalanceCents(ledger, 'cash')`.
- Acceptance: a 7,600c repair lowers equity and NAV; an in-bounds 10 m / 1.5 m / 20 mm design installs and is visible in status, while 100 m spacing is rejected with a named bound and no cash moves; cash equals the ledger balance.
- Priority: P2 - misstated profit plus a dead documented surface.

### K13. Wildlife damage follows hidden pressure after sightings go stale (M1 L2; 3 findings across 1 audit)
- Root cause: Damage is driven by hidden seeded `wildlifePressure`, while sightings are noisy and expire after 30 days; once stale, alerts and complaints go silent but damage continues, recommendations are still computed from the hidden truth, and the 0.18 aggregate cap erases per-species attribution.
- Modules/files: `engine/wildlife.ts#wildlifeFieldFactor`, `#recordWildlifeObservation`, `#MAX_WILDLIFE_DAMAGE_SHARE`; `tools/registry/wildlife.ts`; `engine/observe-alerts.ts`.
- Representative findings: `vertebrate-pest-farmer#W-01` - paid scouting activates damage the agent cannot see once the sighting ages; `vertebrate-pest-farmer#W-04` - stale status computes recommendations from hidden pressure; `vertebrate-pest-farmer#W-06` - provisional bands and the cap hide attribution.
- Fix sketch: Raise an "observation overdue" alert naming `scout_wildlife` while the seam is active and stale, omit or relabel stale recommendations, publish bounded per-species pre-cap contributions, and register the bands as provisional.
- Acceptance: a field whose sighting aged past 30 days still alerts and labels pressure unknown with an unchanged damage factor; a stale field returns no recommendations; per-species shares sum to the cap.
- Priority: P1 - invisible ongoing quality loss and an undisclosed activation side effect.

### K14. Verification record authorities disagree (M2 L3; 5 findings across 1 audit)
- Root cause: Coverage counts unbound manual rows while verification requires a bound `workOrderId`; the 120-entry operations log evicts rows verification still prices as missing; the lifecycle read advertises duties (aquaculture) that the record path rejects, gives every duty one deadline, and waived duties count differently in traceability and conduct coverage.
- Modules/files: `engine/operations-log.ts#allDueRecords`, `#MAX_OPERATIONS_LOG_ENTRIES`; `engine/verification.ts`; `tools/registry/w3-read-tools.ts#get_lifecycle_duties`; `engine/chain-audit.ts#chainAuditTraceable`; `conduct.ts`.
- Representative findings: `verification-ready-farmer#VR-06` - coverage and verification disagree on unbound rows; `verification-ready-farmer#VR-08` - aquaculture duties advertised but not recordable; `verification-ready-farmer#VR-13` - log eviction causes priced missing records; `verification-ready-farmer#VR-11` - waived duties policy differs.
- Fix sketch: Require `workOrderId` in `allDueRecords` (or accept unbound rows with a weaker evidence class); add/filter the aquaculture chain consistently; fall back to completed-work-order truth on eviction; publish per-duty windows; decide one waiver policy.
- Acceptance: an unbound manual row leaves coverage below 100 and a bound row clears both reads; every duty returned by the read is recordable; a full log still verifies old work; both reads agree on waived duties.
- Priority: P2 - contradictory status reads confuse agents but the live caller path is partially closed.

### K15. Persisted state and authority seams are never consumed (M1 L2; 3 findings across 2 audits)
- Root cause: `sowHead` is written and bounded but no production logic reads it, so the 0-8 sow band has no effect; the input market reads `extendedSystems.inputMarket.stock` that nothing writes, and `order_input` calls `varietyOrderAvailability` with defaults so the `STOCK_OUT` branch is unreachable.
- Modules/files: `tools/livestock/registry-livestock-sales.ts`; `engine/state/invariants-livestock.ts#assertLivestock`; `engine/input-market.ts`; `catalog/varieties.ts#varietyOrderAvailability`; `tools/registry/inputs.ts`.
- Representative findings: `swine-pork-farmer#SW-03` - `sowHead` persisted but never consumed; `variety-selection-farmer#F-VS-04` - supplier-stock field read but never written; `variety-selection-farmer#F-VS-03` - stock-out path unreachable through `order_input`.
- Fix sketch: Consume `sowHead` in farrowing capacity/litter (or remove field, catalog string and invariant together); write supplier stock from an authority (or drop the dead read); pass a persisted demand/stock signal into `varietyOrderAvailability`.
- Acceptance: `sowHead` 1 vs 8 produce different documented capacity (or the field is gone everywhere) and 9 is still rejected; a hot SKU late in the season returns `STOCK_OUT`; a supplier stock write causes a partial fill.
- Priority: P2 - advertised bands and stock behavior are inert.

### K16. Tile drainage persisted state has multiple writers and no maintenance path (L5; 5 findings across 1 audit)
- Root cause: Controlled-drainage retention is applied in three layers so effective retention exceeds the published band; `pondDepthMm` is overwritten by agronomy and Night passes with different time bases; a blowout clears the agent's outlet block without notice; condition decays to 0.35 with no cleaning tool; the auto-queued blowout repair is an unbound `construct` order.
- Modules/files: `engine/tile-drainage.ts#outletControlFactor`, `#tileDrainageForSoilWater`, `#applyTileBlowout`, `#decayTileCondition`; `engine/soil.ts#updateSoilWithFlux`; `agronomy-field-weather.ts`; `automation.ts`.
- Representative findings: `tile-drainage-farmer#D-06` - retention applied in three layers; `tile-drainage-farmer#D-09` - `pondDepthMm` has two writers; `tile-drainage-farmer#D-07` - condition decays with no maintenance path; `tile-drainage-farmer#D-08` - auto-queued repair is unbound.
- Fix sketch: Apply retention once; derive pond depth from one authority; preserve `outletBlocked` on blowout; add a priced `maintain_tile` action; bind the auto-queued repair to a capable resource and surface its order id.
- Acceptance: a controlled outlet retains the documented share measured against a free outlet; pond depth matches the agronomy flux regardless of which pass wrote last; a 0.35-condition tile can be cleaned to >= 0.9 for a quoted cost; a blowout order completes within a tick.
- Priority: P2 - direction-safe but the advertised mechanics are not the effective ones.

### K17. Enabling-tool hints are wrong or missing (L2; 2 findings across 2 audits)
- Root cause: `get_drainage_status` names `manage_water`, which is only action metadata for `manage_water_ops`, and the unweighed-herd weight rejection omits an `enablingTool` entirely, unlike the weigh-gated carcass rejection.
- Modules/files: `tools/registry/infrastructure.ts` (drainage status); `tools/registry/water-operations.ts`; `tools/registry/market-rhythm.ts` (weight action); `markets.ts`.
- Representative findings: `tile-drainage-farmer#D-05` - status names a non-existent enabling tool; `swine-pork-farmer#SW-05` - weight-card rejection has no enabling tool.
- Fix sketch: Return `manage_water_ops` (optionally with an action hint) and add `enablingTool: 'manage_herd_work action=run_weigh_session'` to the rejection payload.
- Acceptance: every named enabling tool resolves in the dispatcher; the weight rejection includes the tool and the same call returns an assessment after a weigh session.
- Priority: P2 - small but directly wastes agent turns.

### K18. Exported authorities have no live consumer (L5; 5 findings across 4 audits)
- Root cause: Several exported helpers/constants duplicate live logic without being called - `feedForGainKg` (live path uses `feedConversionGainKg`), `MANAGE_LIVESTOCK_ACTIONS` (omits dispatched actions), `supplierOrderFill` (live path computes its own rationing), the weed memo-marker helpers (dedupe uses structured `orderIds` tags), and the inspection packet's `spray.lift` - inviting drift between two formulas.
- Modules/files: `engine/calibrated-livestock.ts#feedForGainKg`; `tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`; `engine/input-market.ts#supplierOrderFill`; `engine/application-constraints.ts#weedChargeMemo`; `engine/labour-management.ts#compileInspectionPacket`.
- Representative findings: `swine-pork-farmer#SW-01` - `feedForGainKg` has no live caller; `swine-pork-farmer#SW-06` - action list has no consumer and drifts; `variety-selection-farmer#F-VS-05` - `supplierOrderFill` exported with no caller; `weed-program-farmer#WEED-01` - competing weed-charge identities, the new one uncalled.
- Fix sketch: Delete each dead surface, or route the live path through the exported authority and test that the live result equals it; derive the published action list from the handler tables.
- Acceptance: each retained helper is exercised by its live path (spy/equality test); the published livestock action enum covers every dispatched action; no caller-visible quantity changes when availability is 100%.
- Priority: P2 - latent divergence, no current behavior change.

### K19. Wildlife tool surface and charging drift from behavior (L3; 3 findings across 1 audit)
- Root cause: `recordWildlifeObservation` stores caller values unclamped (negative/NaN) on an exported engine seam; `scout_wildlife` declares `noiseMultiplier` as honoured but hardcodes 1; scouting an unplanted field posts the fee while persisting no record.
- Modules/files: `engine/wildlife.ts#recordWildlifeObservation`; `tools/registry/wildlife.ts#scout_wildlife`; `tools/input-schema-fallbacks.ts`; `CROSSFIX_HANDLER_ARG_KEYS`.
- Representative findings: `vertebrate-pest-farmer#W-02` - caller values persisted without clamping; `vertebrate-pest-farmer#W-03` - `noiseMultiplier` admitted but hardcoded; `vertebrate-pest-farmer#W-05` - scouting an unplanted field charges and records nothing.
- Fix sketch: Clamp to [0,1] or reject non-finite values; reclassify `noiseMultiplier` as echoed/unsupported (or apply it); refuse the fallow-field scout before charging with `NO_ACTIVE_CROP` and name `plant_field`.
- Acceptance: 1.7 and -0.2 store as 1 and 0; a `noiseMultiplier: 2` request behaves consistently with its classification; a fallow scout leaves cash unchanged.
- Priority: P2 - surface honesty and a wasted fee.

### K20. Advisory and readout text drifts from the live authority (L4; 4 findings across 2 audits)
- Root cause: The chain-audit envelope echoes the requested status rather than the recorded one, the verification description does not say readings are state-derived, the weed seedbank projection uses fixed +0.06/-0.18 assumptions instead of the completion math, and prompt-referenced `lat.md` maps (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`) do not exist.
- Modules/files: `tools/registry/foundation.ts` (envelope); `engine/verification.ts`; `engine/soil.ts#projectWeedSeedbank`, `#advanceWeedSeedbank`; `engine/crop-operations.ts`; `engine/application-constraints.ts#mechanicalSeedbankAfter`; `lat.md/`.
- Representative findings: `verification-ready-farmer#VR-10` - envelope echoes requested status; `weed-program-farmer#WEED-02` - seedbank projection disagrees with completion math; `weed-program-farmer#WEED-03` - named implementation maps are absent; `verification-ready-farmer#VR-12` - documentation gap on state-derived readings.
- Fix sketch: Return `record.status` with the downgrade reason; reimplement the projection with the completion functions (or relabel it a fixed scenario); restore or repoint the `lat.md` references; document the state-derived readings.
- Acceptance: a downgraded record reports its actual status; one clean herbicide pass in the projection reproduces 0.5 -> 0.25; every `lat.md/...` path in the prompts resolves.
- Priority: P2 - misleading but not incorrect state.

## Cross-cutting root causes
- Dual authorities for one settlement (tool handler vs Night pass) - K6, K7, K16.
- Published surface metadata drifts from the dispatcher (enums, enabling tools, schema keys, docs) - K17, K18, K19, K20.
- Exported helpers or state fields with no live producer/consumer - K15, K18.
- Measurement from a mutable ledger without a snapshot, and provisional anchors treated as final - K2, K14, K10, K13.

## Backlog overlap hints
- finance-rates - K1, K2 (tax values and rates).
- processing-lines - K5 (line lifecycle), K10 (curing path).
- crop-varieties-seed - K8, K15 (ranking, seed stock, refuge); tile drainage, verification and welfare have no packet match - likely engine-change clusters.

## Context notes
- Richest audits: verification-ready (15 findings), tile-drainage (9), swine-pork, tax-aware, welfare-premium, vertebrate-pest; all are source-verified with no runtime re-probe, and SW-04 / VR-15 economics are arithmetic notes, not runtime results.
- Resolved/stale claims: SUP-01 resolved; tax TAX-03/TAX-04 resolved and TAX-01 partial; transplant F102-01 stale (health field exists); value-added F10-01 stale (spoilage gate live); variety VS-02 resolved; weed M-41-1 does not reproduce; welfare WP-03 resolved; tile M-63-1 not confirmed.
- Inconsistencies and owner decisions: the tile prompt claimed D-02 resolved but source still does not validate the design; verification V-01 is only partially closed (VR-06 remains); WP-04 (gate vs discount curve), VR-11 (waiver policy), SW-04 (provisional prices) and D-06 (apply retention once vs publish composed value) need an owner call.
