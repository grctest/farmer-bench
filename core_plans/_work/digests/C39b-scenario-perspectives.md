# Digest C39b - scenario-perspectives
Scope: 12 audits (agent-readiness-v6). Severity totals: C3 H6 M30 L20 I0.
Audits digested: large-crew-multi-foreman, lender-covenant-collateral, lime-ph, liquidity-manager, maintenance-shop, manure-nutrient-plan, metered-export-outage-lien, milk-component-scc, mineral-copper-safety, minimum-input-flower, mixed-flower-oilseed, movement-certificate

## Clusters

### K1. Shop repair/service pricing mints NAV (C1 H1 M2; 4 findings across 1 audit)
- Root cause: Repair and preventive service are charged from a written-down basis (current resale / condition percent) while the value restored is scored from full-condition or realistic resale; the Night service also restores 100 condition for a flat fee, and bay capacity upgrades cost nothing. At low condition every repair raises NAV by far more than its charge.
- Modules/files: machinery, machinery-repair; `machinery.ts#dealerRepairQuoteCents`, `#repairValueGainCents`, `#machineMaintenanceCostCents`, `machinery-system.ts#runScheduledMaintenance`, `shop.ts#upgradeShopBayHours`, `registry/machinery-repair.ts` repair handler.
- Representative findings: `maintenance-shop-farmer#MSH-16` - repair charged from a basis below the NAV it restores; `maintenance-shop-farmer#MSH-15` - preventive service restores 100 condition for a flat fee; `maintenance-shop-farmer#MSH-19` - two service authorities price the same work incompatibly; `maintenance-shop-farmer#MSH-01` - shop bay capacity upgrades are free.
- Fix sketch: price repair from `realisticResaleValueCents` floored at the NAV gain; make Night service restore only accrued wear from full-condition value and never clear `outOfService`; route shop and Night service through one quote helper; charge a published cents-per-bay-hour for upgrades.
- Acceptance: at condition 20 a repair's charge equals the NAV gain within rounding and post-repair NAV delta minus cash is <= 0; a condition-0 repair quotes a published minimum, not 1 cent; a 16->20 bay-hour upgrade debits cash and the ledger reconciles.
- Priority: P0 - repeatable NAV-for-cash mint on the farm's largest asset class.

### K2. Flower cooling/holding gate is inconsistent and has no lean path (C1 H1 L1; 3 findings across 1 audit)
- Root cause: `flowerCoolingGate` is a hard prerequisite with no no-cooler outcome, so the minimum-input persona cannot complete a whole-field cut without a 400,000-cent cooler; the zoned harvest path never calls the gate; the holding mode is inferred from structure condition instead of persisted on the lot.
- Modules/files: crop-completion, flower-enterprise, storage-logistics, infrastructure-assets; `crop-completion.ts#applyFlowerHarvestCompletion`, `crop-zones.ts#harvestZone`, `storage.ts#holdFlowers`, `infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `flower-quality.ts#advanceFlowerQuality`.
- Representative findings: `minimum-input-flower-farmer#F93-01` - no cooler-free harvest or holding path; `minimum-input-flower-farmer#F93-02` - zoned harvest bypasses the flower cooler gate; `minimum-input-flower-farmer#F93-05` - holding mode is inferred, never persisted.
- Fix sketch: add an `ok:'no_cooler'` gate variant plus a lean holding tier, stamp `holdingMode` on the lot in both harvest surfaces and `holdFlowers`, apply the 24 C/55% RH decay, and call the gate from `harvestZone`.
- Acceptance: a no-cooler harvest mints a `florist_c`-or-worse lot that decays at no-cooler rates and sells via `florist_direct`/`flower_cull`; a zoned flower harvest without a cooler queues `COOLING_REQUIRED` while a grain zone is unaffected.
- Priority: P0 - the persona's defining choice cannot be executed without the most capital-intensive asset.

### K3. Movement ledger cap, identity and verification (C1 M1 L2; 4 findings across 1 audit)
- Root cause: `appendHerdMovement` slices to the cap and then prepends the pinned purchase row, persisting 257 rows against the 256-row invariant; the cap literal is duplicated; certificate ids derive from retained rows; no verification surface cross-checks recorded certificates against movement rows.
- Modules/files: livestock-husbandry, compliance-system; `livestock-movements.ts#appendHerdMovement`, `#movementCertificateId`, `livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `state/invariants-livestock.ts#assertLivestock`, `chain-audit.ts#dutyEvidenceFor`.
- Representative findings: `movement-certificate-farmer#F1` - ledger can persist 257 rows against a 256-row invariant; `movement-certificate-farmer#F3` - no public verification samples movements; `movement-certificate-farmer#F2` - movement cap literal duplicated; `movement-certificate-farmer#F4` - certificate high-water depends on retained rows.
- Fix sketch: re-slice to exactly `HERD_MOVEMENT_CAP` after prepending (or drop pinning since `purchaseOnFile` persists the certificate), re-export the cap, mint ids from a persisted high-water mark, and cross-check movement duties in `chainAuditReport` marking disagreement `unverified`.
- Acceptance: a purchased herd with 300 later movements keeps <= 256 rows, `assertLivestock` passes and `certificateForHerd` still resolves; a certificate missing from `herd.movements` reports `unverified`.
- Priority: P1 - harness-class invariant TypeError, reachable after 256 movements.

### K4. Shop job lifecycle has no exclusivity, pruning, cancellation or resume (H1 M3 L1; 5 findings across 1 audit)
- Root cause: `shop.jobs` keeps completed records forever while only open jobs are counted; opening a second job on an out-of-service machine overwrites `readyTick`; completion clears `outOfService` without checking ownership; shop jobs never capture paused orders like `repair_machine`; the replacement-cover quote has no caller; a zero-gain job still consumes a part and bay hours.
- Modules/files: machinery, machinery-repair; `shop.ts#openRepairJob`, `#completeRepairJob`, `#bookCustomHireReplacement`, `state/invariants-extra.ts#assertShopState`, `machinery.ts#pausedWorkOrderIdsForMachine`.
- Representative findings: `maintenance-shop-farmer#MSH-14` - shop dies after 12 lifetime jobs; `maintenance-shop-farmer#MSH-17` - overlapping jobs overwrite downtime; `maintenance-shop-farmer#MSH-18` - shop completion does not resume paused orders; `maintenance-shop-farmer#MSH-23` - zero-gain job consumes a part and bay hours.
- Fix sketch: prune completed jobs with high-water job ids, refuse opening on an out-of-service machine or existing open job, take `readyTick = max(...)`, require job ownership before clearing `outOfService`, persist `repairResumeWorkOrderIds`, wire `manage_shop action=book_replacement`, and refuse zero-gain unless restarting a dead machine.
- Acceptance: a 13th lifetime job opens and completes; a second open for the same machine is refused; a breakdown-paused order resumes at the ready tick; a condition-100 open is refused with the parts line unchanged.
- Priority: P1 - after 12 jobs the shop is permanently unusable for the season.

### K5. Government guarantee adds the covered share to disbursed principal (H1; 1 finding across 1 audit)
- Root cause: `approvedAmountCents = min(amountCents + guaranteedCents, cap)` treats the 90% guarantee as extra principal, so a request of X disburses 1.9X while the fee and rate discount are priced on 0.9X, and the product cap is applied before the uplift.
- Modules/files: finance; `registry/finance-credit.ts` guarantee branch, `engine/finance.ts#settleDueCreditDisbursements`, `lender.ts#guaranteePricingCents`.
- Representative findings: `lender-covenant-collateral-farmer#LEND-02` - government guarantee adds the guaranteed portion to disbursed principal.
- Fix sketch: disburse `amountCents` with the guarantee covering `guaranteedCents` of it, or derive total principal first and price the guaranteed share from that total; apply the product cap to final principal.
- Acceptance: a 10M-cent guaranteed request books 10M principal with a 9M guarantee, 15,000-cent fee and 180 bps discount; the unguaranteed request books 10M at base rate with no fee.
- Priority: P1 - credit inflation up to the commercial cap.

### K6. One-shot financial artifacts outlive the state they were created from (H1 M2; 3 findings across 2 audits)
- Root cause: The `no_new_debt` covenant marker is never cleared or year-scoped and ignores a later consent; a granted consent is never consumed so it suppresses the marker forever; a lien payoff artifact is not invalidated by new borrowing, so `release_lien` can clear collateral while the line is drawn.
- Modules/files: finance; `registry/finance.ts` borrow/consent paths, `engine/lender.ts#checkLenderCovenants`, `#recordLienRelease`, `engine/finance/lending-night.ts`, `registry/finance-credit.ts#pay_off_lien`.
- Representative findings: `lender-covenant-collateral-farmer#LEND-01` - one unconsented draw permanently breaches no_new_debt; `liquidity-manager-farmer#L34-R2` - granted consent is never consumed; `lender-covenant-collateral-farmer#LEND-03` - lien payoff artifact survives new borrowing.
- Fix sketch: scope the marker to the crop year and consume per-draw consent stamps (or re-check conditions per draw), clear markers at the year boundary, require current operating principal zero (or a persisted payoff amount) before release, and drop payoff artifacts on new draws.
- Acceptance: borrow->consent->repay has no day-306 breach and the next year starts clean; a second consented draw during a breach regains the marker; pay off->borrow->release is refused with the pledge intact.
- Priority: P1 - permanent false breach/default on ordinary borrowing plus collateral release with live debt.

### K7. Advertised tool/doc surface drifts from handler behaviour (H1 L4; 5 findings across 4 audits)
- Root cause: Schemas, phases, alert keys and readout arguments are maintained separately from handlers: `manage_shop`'s generated schema drops `quantity`/`machineId`/`hours`, `apply_manure` declares phase `*` that the Night dispatcher refuses, credit/lender readouts expose different what-if keys, shop alert enabling-tool keys can never match, and prompt-referenced lat.md maps are absent.
- Modules/files: machinery, labour-system, finance, manure-management, observe; `registry.ts#mutationToolArgKeys`, `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry/shop.ts`, `registry/manure.ts`, `registry/finance.ts#get_credit_status`/`get_lender_status`, `observe-alerts.ts#NOTICE_TOOL_BY_CODE`, `lat.md/`.
- Representative findings: `maintenance-shop-farmer#MSH-13` - manage_shop schema drops quantity/machineId/hours; `manure-nutrient-plan-farmer#MF-11` - apply_manure declares phase `*` while Night refuses it; `liquidity-manager-farmer#L34-R3` - credit and lender what-if surfaces differ; `maintenance-shop-farmer#MSH-21` - shop alert enabling-tool keys never match.
- Fix sketch: hand-write `manage_shop`'s `inputSchema` (or add handler arg maps and describe the args), declare the real phase set, share one what-if schema across both readouts and echo ignored args, give shop alerts a `code`, and restore or re-point the missing maps (`lender-covenant-collateral-farmer#LEND-05`).
- Acceptance: `exportToolSchemas()` for `manage_shop` declares all three args and a call using them validates; exported phases equal dispatcher-accepted phases; a ready shop alert resolves `manage_shop`.
- Priority: P1 - MSH-13 blocks machine-targeted shop actions from the provider surface.

### K8. Bulk tank temperature and capacity have multiple, soft authorities (M2 L1; 3 findings across 1 audit)
- Root cause: Collection gates on `herd.tankTempC` while sale gates on the head-weighted `bulkTankObservation`; the tick keeps adding milk with no capacity check and no invariant bounds occupancy; the safe-temperature literal is duplicated.
- Modules/files: livestock-husbandry, storage-logistics; `registry-livestock.ts#manageLivestock`, `dairy-operations.ts#bulkTankObservation`, `#tankCoolingOk`, `livestock-tick.ts`, `state/invariants-livestock.ts`.
- Representative findings: `milk-component-scc-farmer#F1` - collect and sale use different tank-temperature authorities; `milk-component-scc-farmer#F3` - bulk-tank capacity is a soft gate with an off-by-one; `milk-component-scc-farmer#F2` - duplicated safe-temperature literal.
- Fix sketch: use `bulkTankObservation` (or per-herd gates) on both paths, check `usedL + incomingL > capacityL` with a tick-side spill consequence and an occupancy invariant, and compare against `TANK_TEMP_SAFE_MAX_C`.
- Acceptance: a warm herd is blocked on both collect and sale regardless of another herd's cool tank; a nearly full tank refuses an over-capacity collection; a sale frees space and the next collection succeeds.
- Priority: P2.

### K9. Status readouts and sweeps disagree with live state (M3 L1; 4 findings across 2 audits)
- Root cause: MMP status flags overdue from the anniversary while Night allows 30 days of grace; the construction-review sweep reads AU capacity frozen at filing instead of live effective AU; infrastructure overdue compares day-of-year without the year index; the machinery sale quote uses the hours-age proxy while settlement uses calendar age.
- Modules/files: manure-management, compliance-system, machinery; `manure-management.ts#mmpCadenceStatus`, `compliance.ts#sweepMmpDeadlines`, `shop.ts#maintenanceDue`, `registry/machinery.ts` sale quote vs `sell_machine`.
- Representative findings: `manure-nutrient-plan-farmer#MF-01` - status cadence readout disagrees with Night enforcement; `manure-nutrient-plan-farmer#MF-10` - construction review uses frozen filed capacity; `maintenance-shop-farmer#MSH-22` - overdue check ignores the year index; `maintenance-shop-farmer#MSH-24` - published sale quote uses a different age basis.
- Fix sketch: pass grace days into the status window (or publish due vs overdue separately), persist live effective AU for the sweep, compare absolute ordinals via `dayOrdinal`, and pass `state.clock` to the status quote so one age authority serves both.
- Acceptance: the anniversary day reports due-not-overdue matching Night; post-filing herd growth past 1,000 AU triggers review; a prior-year due day reads overdue on day 1; a <1,000 h machine's status quote equals sale proceeds.
- Priority: P2.

### K10. Stamped or cached state isn't reconciled with its source (M2 L1; 3 findings across 2 audits)
- Root cause: `apply_manure` stamps `storageDrawn: true` without verifying the clamped storage draw; MMP filing subtracts the fee from the stored cash field instead of the ledger; pivot-fire structure damage writes condition directly without recomputing resale/NAV.
- Modules/files: manure-management, finance, machinery; `registry/manure.ts`, `manure-storage.ts#drawManureFromStorage`, `registry/compliance.ts` MMP filing, `machinery-system.ts#settlePivotFireExposure` vs `machinery.ts#applyStructureConditionWrite`.
- Representative findings: `manure-nutrient-plan-farmer#MF-08` - storageDrawn recorded without verifying the draw; `manure-nutrient-plan-farmer#MF-12` - MMP filing decrements the finance cash field; `maintenance-shop-farmer#MSH-03` - pivot-fire damage leaves resale and NAV stale.
- Fix sketch: return `{state, drawnKg}` and record the actual draw (Night settles the remainder), reset `cashCents` from `accountBalanceCents(ledger,'cash')`, and use `applyStructureConditionWrite` for structure damage.
- Acceptance: short storage records the real draw and Night settles the rest; after filing `finance.cashCents` equals the ledger; shed resale after a pivot fire equals basis x condition and NAV drops by the same delta.
- Priority: P2.

### K11. Flower enterprise can't be separated in records or lot namespaces (M2 L2; 4 findings across 1 audit)
- Root cause: NAV has no flower bucket and zoned flower harvest reuses the grain `L-` prefix, so flower value and lots cannot be told apart from oilseed/grain; there is no stem-level unit and several prompt leads are stale.
- Modules/files: flower-enterprise, scoring, crop-completion; `state/nav.ts#detailedNavSync`, `crop-zones.ts#harvestZone`, `crop-completion.ts#applyFlowerHarvestCompletion`, `flower-contract.ts#FLOWER_SALE_UNIT`.
- Representative findings: `mixed-flower-oilseed-farmer#F95-01` - no separate flower NAV line; `mixed-flower-oilseed-farmer#F95-02` - zoned flower lots reuse the grain `L-` prefix; `mixed-flower-oilseed-farmer#F95-04` - prompt MX leads partially stale.
- Fix sketch: add a flower inventory/stand NAV bucket keyed by `isFlowerLot`, mint `FL-` for zoned flower lots, and either add a stem unit or refresh the prompt notes.
- Acceptance: a bunch lot appears on its own NAV line and the total still reconciles; an oilseed lot never enters the flower line; zoned flower lots carry `FL-` while zoned grain keeps `L-`.
- Priority: P2.

### K12. Lime VRA booking is non-atomic and its estimate is not tied to completion (M2; 2 findings across 1 audit)
- Root cause: Zones are booked sequentially into `nextState` and a later refusal does not undo earlier commits while the function still returns `OK`; `expectedPhDelta` applies the rate to the whole field while completion applies it to the treated share.
- Modules/files: agronomy, crop-completion; `registry-work-order-lime.ts#createLimeVraWorkOrders`, `#createLimeWorkOrder`, `crop-operations.ts#applyLimeWorkOrder`.
- Representative findings: `lime-ph-farmer#F-LP-02` - multi-zone plan is not atomic and still reports OK; `lime-ph-farmer#F-LP-03` - expectedPhDelta ignores the treated share.
- Fix sketch: pre-validate every zone (zone, pH ceiling, tons, inventory, spreader) and book all-or-none (or return `PARTIAL_PLAN` naming the failed zone); compute the estimate on `effectiveRate * acres/field.acres` and disclose `treatedAcres`.
- Acceptance: one invalid zone books zero orders and names the zone; a 40-acre zone on 160 acres reports a quarter-field delta matching completion.
- Priority: P2.

### K13. Delegation authority boundaries and reviewer defaults are unenforced (M2; 2 findings across 1 audit)
- Root cause: `delegateWorkOrder` never checks `managerFor(workerId) === managerId` and has no depth limit; `verify_task` silently defaults the reviewer to the task's foreman, so an owner review can be policy-blocked.
- Modules/files: labour-system; `engine/delegation.ts#delegateWorkOrder`, `#assignReport`, `#orgChart`, `#verifyTask`, `registry/delegation.ts#managerReviewer`.
- Representative findings: `large-crew-multi-foreman-farmer#F-CRE-01` - a foreman can delegate to any hand; `large-crew-multi-foreman-farmer#F-CRE-02` - verify_task defaults the reviewer to the foreman.
- Fix sketch: require direct-report ownership (owner exempt), refuse delegating to a foreman or cap depth, and default the reviewer to the caller.
- Acceptance: a foreman delegates to their own hand while another team's hand returns `NOT_YOUR_REPORT`; an owner verifies a foreman-managed task with no policy or explicit id.
- Priority: P2.

### K14. Inventory commitments aren't tracked per order (M2; 2 findings across 2 audits)
- Root cause: Lime checks availability at booking but never reserves tons, so two orders commit the same inventory; parts lines are keyed only by `partId`, so a re-order merges into an existing line and keeps its earlier arrival day.
- Modules/files: input-market, machinery; `registry-work-order-lime.ts` availability check, `crop-operations.ts` completion, `shop.ts#orderParts`, `#onHandParts`.
- Representative findings: `lime-ph-farmer#F-LP-04` - lime inventory is checked but never reserved; `maintenance-shop-farmer#MSH-02` - re-ordering a part bypasses its lead time.
- Fix sketch: persist reservations on work orders (release on cancel) and check available-minus-reserved; track part arrivals per order (FIFO pending quantities or lines keyed by part+arrival) and compute on-hand from arrived quantities only.
- Acceptance: a second lime order above unreserved tons is refused at booking; a re-ordered bearing is not on hand before its own lead days; a first order still arrives exactly after its lead time.
- Priority: P2.

### K15. Capped copper attribution discloses a group withdrawal that state doesn't back (M1 L1; 2 findings across 1 audit)
- Root cause: `applyCopperPoisoning` stamps only the per-head cap and appends no group treatment; `livestockSaleGate` publishes `attributionCapped` but never branches on it, so head above the cap stays saleable while herd detail blocks the whole herd; the mineral rate's quarter-day division hard-codes four ticks.
- Modules/files: livestock-health, compliance-system; `livestock-nutrition.ts#applyCopperPoisoning`, `#CopperAttributionDisclosure`, `#mineralStatus`, `livestock-sale-gate.ts#livestockSaleGate`, `core/calendar.ts#PHASES_PER_DAY`.
- Representative findings: `mineral-copper-safety-farmer#F1` - capped attribution lacks the documented group withdrawal; `mineral-copper-safety-farmer#F2` - quarter-day need shares a magic rate.
- Fix sketch: append one bounded group treatment or a herd withdrawal-until day when capped and make the gate treat it as a herd withdrawal; derive the tick divisor from `PHASES_PER_DAY`.
- Acceptance: a 200-ewe capped dose blocks all 200 at every outlet with `attributionCapped: true`; a 50-ewe dose keeps per-head `WITHDRAWAL_ACTIVE`.
- Priority: P2.

### K16. Lime tools proceed without a completed soil test and hide the staleness window (M1 L1; 2 findings across 1 audit)
- Root cause: `apply_lime` accepts a caller rate with no test (only a pending grid test refuses) and `recommend_lime` silently falls back to field pH; the three-season staleness rule and its disclosure are unreachable because no caller passes `staleAfterDays`.
- Modules/files: agronomy; `registry-work-order-lime.ts#createLimeWorkOrder`, `w3-read-tools.ts#recommend_lime`, `soil-grading.ts#limeStaleStatus`.
- Representative findings: `lime-ph-farmer#F-LP-01` - lime booked/recommended with no completed soil test; `lime-ph-farmer#F-LP-05` - three-season rule unreachable.
- Fix sketch: require an available test with `SOIL_TEST_REQUIRED` and `enablingTool:'soil_test'` (return latest pH), and always include `staleWindowDays` plus the disclosure in the staleness record.
- Acceptance: an untested field is refused by both tools and proceeds after `soil_test`; a field limed 100 days ago reports which window was used.
- Priority: P2.

### K17. Caller-supplied values are trusted where state is authoritative (M1 L2; 3 findings across 3 audits)
- Root cause: `verify_task` accepts any outcome string except `bad` as approval; `pledge_collateral` echoes an unvalidated loan id; the generic filing penalty reads `daysLate` from the caller instead of the persisted filing history.
- Modules/files: labour-system, finance, compliance-system; `registry/delegation.ts` outcome parse, `registry/finance-credit.ts#pledge_collateral`, `registry/compliance.ts` filing penalty.
- Representative findings: `large-crew-multi-foreman-farmer#F-CRE-03` - any outcome but "bad" verifies work; `lender-covenant-collateral-farmer#LEND-04` - pledge_collateral accepts an unvalidated loan id; `manure-nutrient-plan-farmer#MF-03` - filing penalty trusts caller daysLate.
- Fix sketch: reject outcomes outside `{ok, bad}` with `VALIDATION_ERROR`, validate the loan id against live operating/term loan ids, and derive `daysLate` from the due day and filing history while echoing the caller value as ignored.
- Acceptance: an unknown outcome changes nothing; an unknown loan id returns `VALIDATION_ERROR`; a 10-day-late filing posts the requirement penalty even with `daysLate: 0`.
- Priority: P2.

### K18. Manure winter/setback/incorporation rules are computed but never refuse (M1; 1 finding across 1 audit)
- Root cause: The calibrated winter assessment can return `prohibited: true` and setback/incorporation can return breaches, but the handler always proceeds - halving efficacy and recording a violation - and the variance authority only labels the assessment.
- Modules/files: manure-management; `registry/manure.ts` apply path, `manure-application.ts#manureWinterSpreadAssessment`, `#manureSetbackCheck`.
- Representative findings: `manure-nutrient-plan-farmer#MF-09` - winter, setback and incorporation rules never refuse an application.
- Fix sketch: enforce `prohibited` with a specific refusal unless a persisted variance/emergency applies, or publish the rule as advisory and price the inspection-lottery penalty so the choice is economic.
- Acceptance: a snow-covered liquid application above 500 AU without a variance is refused and records nothing; with a persisted `emergency_dnr_variance` it proceeds and the efficacy cut is lifted.
- Priority: P2 - owner decision between enforcement and advisory pricing.

### K19. Cash projection models payables only (M1; 1 finding across 1 audit)
- Root cause: `projectedBalanceCents = cash - known payables`; receivables are unmodelled, so open contracts, stored-grain proceeds and pending credit disbursements are invisible as inflows.
- Modules/files: finance; `registry/finance.ts#project_cash_flow`, `financial-report.ts#buildCashFlowReport`.
- Representative findings: `liquidity-manager-farmer#L34-R1` - the only cash projection is payables-only.
- Fix sketch: add scheduled inflows (due disbursements, contract deliveries at locked prices, optional conservative stored-inventory liquidation) while keeping the payables-only basis as a labelled sub-view.
- Acceptance: a farm with a 50k disbursement due in 10 days and 30k payables shows a non-critical projection with both bases labelled; with no inflows the numbers equal today's result.
- Priority: P2.

### K20. Flower harvest settles cut labour even when the labour gate refuses (M1; 1 finding across 1 audit)
- Root cause: `postFlowerCutLabour` returns `{reason}` for missing PPE, shift-cap overflow or no worker, but `applyFlowerHarvestCompletion` ignores it and settles with the fallback `HAND_HARVEST_LABOUR` charge, so the fallback path bypasses PPE and shift-cap gates.
- Modules/files: labour-system, crop-completion; `labor.ts#postFlowerCutLabour`, `crop-completion.ts#applyFlowerHarvestCompletion`.
- Representative findings: `minimum-input-flower-farmer#F93-03` - cut-labour refusal reason is discarded.
- Fix sketch: propagate the reason into the harvest result with `enablingTool:'buy_ppe'` and require PPE on the fallback path too.
- Acceptance: no PPE refuses the cut with `buy_ppe`; stocked PPE within the shift cap posts once.
- Priority: P2.

### K21. No flower-specific no-input lever or grade rule (M1; 1 finding across 1 audit)
- Root cause: Pest quality, daily phenology quality and postharvest lines are generic with no flower line or low-input preset, so a deliberate minimum-input flower plan is indistinguishable from neglect and the grade response isn't flower-calibrated.
- Modules/files: flower-enterprise, crop-completion, pests; `agronomy.ts#fieldPestQuality`, `phenology.ts#dailyQualityProduct`, `postharvest.ts#POSTHARVEST_LINES`, `registry/profit-levers.ts#profitLeversToolEntries`.
- Representative findings: `minimum-input-flower-farmer#F93-04` - no flower-specific no-input lever or grade rule.
- Fix sketch: add a bunch-based flower postharvest line and publish a flower no-input advisory in the profit-levers entries.
- Acceptance: a flower line accepts bunch lots and upgrades grade within capacity; a kg-based line still refuses a bunch lot.
- Priority: P2.

### K22. Power outage and export accounting are not tied to physical capability (L3; 3 findings across 1 audit)
- Root cause: `installGenerator` always sets `autoTransfer: true` and `generatorUsable` passes when no transfer-switch asset exists; the export meter accrues while the grid is down and pays after restoration; the `power_export` lien branch can never be pledged because no pledgeable asset carries that id.
- Modules/files: power-system, infrastructure-assets; `power-system.ts#generatorUsable`, `#installGenerator`, `#creditPowerExportMeter`, `#settlePowerExport`, `diversified-enterprises.ts#settleEnergyContracts`, `registry/diversification.ts#powerExportLienBlock`, `lender.ts#resolveCollateralValueCents`.
- Representative findings: `metered-export-outage-lien-farmer#MEX-01` - transfer switch optional for generator carry; `metered-export-outage-lien-farmer#MEX-02` - export meter accrues while grid is down; `metered-export-outage-lien-farmer#MEX-03` - power_export lien branch unreachable.
- Fix sketch: derive `autoTransfer` from a serviced switch asset and fail closed, hold export credits while `power.gridUp` is false, and register the meter as a pledgeable structure or drop the dead guard.
- Acceptance: a generator without a switch leaves `powerAvailable` false during an outage; settling during an outage leaves the meter unchanged; pledging an energy site blocks export with `SALE_REQUIRES_LIEN_RELEASE`.
- Priority: P2 - all Low, but the outage path is misleading.

## Cross-cutting root causes
- Charge/quote basis differs from the value or settlement basis - K1, K5, K9 (MSH-24), K10 (MSH-03)
- Duplicate authorities for one quantity (status vs Night, collect vs sale, published vs settled) - K1, K8, K9
- Persisted one-shot artifacts never invalidated or consumed - K4, K6
- Mandatory preconditions bypassed on one of two paths - K2 (zoned harvest), K4 (shop vs repair_machine), K20 (fallback labour)
- Non-atomic multi-step mutations - K4, K12
- Declared or advertised surface not wired to handler - K4 (replacement booking), K7, K22 (power_export)
- Caller input accepted as state - K17
- Cached/stamped state not reconciled with ledger or live value - K9, K10
- Inventory read but not committed per order - K14

## Backlog overlap hints
- Shop, repair and maintenance - likely overlaps CORE_BACKLOG modules: machinery, machinery-repair
- Covenants, consents, guarantees, liens, cash projection - likely overlaps CORE_BACKLOG modules: finance
- Flower harvest/holding/NAV/namespace - likely overlaps CORE_BACKLOG modules: flower-enterprise, crop-completion, storage-logistics, scoring
- Movement certificates and chain audit - likely overlaps CORE_BACKLOG modules: livestock-husbandry, compliance-system
- Bulk tank, SCC and milk sale - likely overlaps CORE_BACKLOG modules: livestock-husbandry, storage-logistics
- Copper/mineral withdrawal - likely overlaps CORE_BACKLOG modules: livestock-health, compliance-system
- Lime work orders and soil tests - likely overlaps CORE_BACKLOG modules: input-market, machinery-repair, crop-completion
- Manure/MMP compliance - likely overlaps CORE_BACKLOG modules: manure-management, compliance-system, finance
- Power outage/export - likely overlaps CORE_BACKLOG modules: power-system, automation
- Crew delegation - likely overlaps CORE_BACKLOG modules: labour-system

## Context notes
- All 12 audits are source-verified only; every findings file states runtime was not re-probed. No runtime claim is promoted here.
- Richest audits: maintenance-shop (15 findings, C1 H3 M8 L3), manure-nutrient-plan (7), lime-ph (5), minimum-input-flower (5).
- Prior dispositions: CRE-02/CRE-03 fixed, CRE-04 invalidated, CRE-01 (crew economics) open; MSH-12 resolved; MF-04/MF-06/MF-07 resolved; MC-01 not reproducible, MC-02 resolved; MN-01 partially resolved; MV-01 nominally resolved, MV-02 confirmed open, MV-03 resolved; M104-01/M104-03 not re-reported.
- `maintenance-shop-farmer#MSH-16` is source arithmetic only (a quote-basis calculation), not a runtime-observed mint; it is this chunk's only money-mint claim.
- `large-crew-multi-foreman-farmer` also reports economics: crew wages are real cash while no fixed-seed run shows the added output covers them (CRE-01).
- Prompt/doc inconsistencies: `lender-covenant-collateral-farmer#LEND-05` and `mixed-flower-oilseed-farmer#F95-04` name stale or absent implementation notes.
- No Info findings were recorded; all severities are the auditing agents' rankings.
