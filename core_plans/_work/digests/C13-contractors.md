# Digest C13 - contractors
Scope: 13 audits (entity-readiness/contractors). Severity totals: C0 H9 M40 L65 I0.
Audits digested: accountant, beekeeper-pollination-contract, certification-auditor, crop-consultant-agronomist, custom-baling, custom-combine-harvest, custom-drilling, custom-hauling, custom-planting, custom-spraying, custom-tillage, custom-trucking, equipment-dealer

## Clusters
### K1. Immediate contractor hires never persist crew-day drawdown (H4 M3; 7 findings across 7 audits)
- Root cause: `hireContractorToolEntry` runs the pure `bookContractor` capacity check for immediate work but stores no crew-day record; `bookedCrewDaysForWeek` counts only `contractor_booking` scheduled items, so repeated immediate hires in one week each see the same pool and the agent's own use can never starve it.
- Modules/files: `hire-contractor.ts#hireContractorToolEntry` (`:701-712`, mutations `:1088-1153`); `contractor-capacity.ts#bookContractor` (`:354-431`); `hire-contractor.ts#bookedCrewDaysForWeek` (`:105-132`).
- Representative findings: `entity-readiness/contractors/custom-combine-harvest#CH-02` - Immediate hires never persist crew-day drawdown; `entity-readiness/contractors/custom-spraying#SP-02` - same; `entity-readiness/contractors/custom-planting#PL-01` - same (shared pool); `entity-readiness/contractors/custom-baling#BA-01` - same (recorded-only).
- Fix sketch: persist an immediate-use drawdown (consumed same-day booking item or a per-week drawn-crew-days seam) read by `bookedCrewDaysForWeek` and released at settlement.
- Acceptance: repeated immediate hires in one week eventually return `CONTRACTOR_UNAVAILABLE`; one hire at neutral capacity is priced exactly as today.
- Priority: P1 - shared by 7 audits; the pool is the entire product for recorded-only services and double-spends real field work for the others.

### K2. Unaffordable forfeiture escapes the 25% cash penalty (M7; 7 findings across 7 audits)
- Root cause: `settleBookingForfeiture` posts the penalty ledger only when cash covers it; otherwise it still removes the booking and applies -3 standing with no receivable, while explicit cancellation is refused without cash, so lapsing is strictly cheaper than cancelling.
- Modules/files: `coop-system.ts#settleBookingForfeiture` (`:582-640`, cash branch `:591-618`); `machinery.ts#cancel_contractor_booking` (`:2015-2024`).
- Representative findings: `entity-readiness/contractors/custom-baling#BA-03` - Unaffordable forfeiture escapes the cash penalty; `entity-readiness/contractors/custom-combine-harvest#CH-08` - same; `entity-readiness/contractors/custom-spraying#SP-05` - same; `entity-readiness/contractors/custom-trucking#TR-04` - same.
- Fix sketch: record an unpaid forfeiture liability/receivable (or refuse to settle until cash exists), or document forgiveness explicitly as policy in the tool result.
- Acceptance: a cash-poor lapse leaves the farm owing 25% as a liability and -3 standing; an affordable forfeiture posts exactly today's entry and standing.
- Priority: P1 - economic exploit across every contractor service.

### K3. Immediate contractor spray bypasses the `spray_field` hard gates (H1; 1 finding across 1 audit)
- Root cause: with `productId` and a positive rate the immediate hire builds `WO-CONTRACTOR-SPRAY` and calls `applySprayWorkOrder` directly, skipping legal context/buffer, standard blocks, label checks, drift and certification gates; only the productless case is rejected.
- Modules/files: `hire-contractor.ts#hireContractorToolEntry` (`:984-1046`); `crop-operations.ts#applySprayWorkOrder` (`:1329-1345`); contrast `registry-work-orders.ts#createSprayWorkOrder` (`:1790-2150`), `field-work.ts` (`:369-464`).
- Representative findings: `entity-readiness/contractors/custom-spraying#SP-01` - Immediate contractor spray bypasses the `spray_field` hard gates.
- Fix sketch: reject immediate spraying with `ENABLING_TOOL_REQUIRED` naming `spray_field`, or route through `createSprayWorkOrder`'s legal/label checks and require the same certification and drift gates.
- Acceptance: immediate spray without a booking is refused and leaves inventory and field unchanged; a booked window plus a completed `spray_field` order still settles; a lawful application is unchanged.
- Priority: P1 - a paid call can apply a mislabeled or PHI/REI-violating product.

### K4. Contractor booking to work-order binding is inconsistent (H1 M1 L2; 4 findings across 3 audits)
- Root cause: activation binds only owned machines and employed/owner operators and never reads a `contractor_booking`, while the booking id is burned by cancelled/failed orders yet is not validated at all on the spray path.
- Modules/files: `registry-work-order-zones.ts#bindRunnableCropWorkOrder` (`:269-302`); `registry-work-order-planting.ts` (`BOOKING_ALREADY_USED` `:233-247`, `bookingId` gate `:191-283`); `registry-work-orders.ts` (`:2116-2118`); `scheduler/index.ts` (`:1355-1382`).
- Representative findings: `entity-readiness/contractors/custom-drilling#DRL-01` - A drill booking does not substitute for an owned drill or operator; `entity-readiness/contractors/custom-drilling#DRL-04` - A cancelled or failed plant order permanently burns the booking id; `entity-readiness/contractors/custom-planting#PL-10` / `entity-readiness/contractors/custom-spraying#SP-09` - `spray_field` accepts an unvalidated `bookingId`.
- Fix sketch: accept a valid in-window booking as the machine/crew resource at activation and consume it; count only live/completed orders for `BOOKING_ALREADY_USED`; apply the planting gate to spray.
- Acceptance: a farm with a drill booking and no planter completes the plant order and settles once; a failed plant can retry in-window; an unknown spray id is refused before creation.
- Priority: P1 - DRL-01 makes the advertised hire unable to do the work while crew-days are still charged.

### K5. A delivered booking is settled as if it were unused (H1 M1; 2 findings across 1 audit)
- Root cause: the stand is created by the completed bound plant order while the locked cost posts only at Night settlement; cancellation has no guard on a completed bound order, and the stale/window/cash paths can forfeit a delivered booking at 25%.
- Modules/files: `machinery.ts#cancel_contractor_booking` (`:1990-2044`); `coop-system.ts#boundPlantApplication` (`:792-806`), `#settleBookingForfeiture`, `#settleDueContractorBookings` (`:987-1040`).
- Representative findings: `entity-readiness/contractors/custom-drilling#DRL-02` - Cancelling after the drilling completed costs only 25% and keeps the stand; `entity-readiness/contractors/custom-drilling#DRL-03` - A used booking can be forfeited at 25% when Night cannot settle it.
- Fix sketch: treat a used booking as a payable obligation - refuse cancellation or charge the full locked cost, and post full cost (or a liability) instead of 25% when a completed bound application exists.
- Acceptance: cancel after bound work is refused or charges 100%; a completed plant with short cash leaves a full-cost liability; an unused booking still cancels at 25% and -3.
- Priority: P1 - the agent receives the service for a quarter of the locked price.

### K6. Synthetic contractor work orders lack the owned-path effect data (H1 M1 L1; 3 findings across 2 audits)
- Root cause: booked/immediate contractor paths build minimal orders (no `contractorCombine`, header, `grainHandling` or `till_soil` effect) instead of the owned-path payload, so moisture/shatter/rotor loss/dockage default to zero or seedbed quality/prepared stamps never apply; the booked harvest also appends no work order.
- Modules/files: `coop-system.ts#contractorBookingFieldEffect` (`:831-849`); `labor-system.ts#contractorBookingEffectInput` (`:456-475`); `crop-completion-harvest.ts#applyHarvestCompletion` (`:511-534`, `:798-846`); `hire-contractor.ts` (`:1060-1087`).
- Representative findings: `entity-readiness/contractors/custom-combine-harvest#CH-01` - Booked Night harvest loses combine and grain-handling parity; `entity-readiness/contractors/custom-tillage#TL-02` - Hired till runs without `till_soil` effect data; `entity-readiness/contractors/custom-combine-harvest#CH-10` - No persisted work order for a booked harvest.
- Fix sketch: thread `grainHandling`, `contractorCombine`, header/settings and till depth/passes into the synthetic orders (reuse `hire-contractor.ts:911-950`) and append the completed order after settlement.
- Acceptance: a booked harvest lot matches the immediate-hire lot for moisture/loss/shatter/dockage and a hired till matches a direct till for seedbed quality; owned-combine harvest and cover-crop termination are unchanged.
- Priority: P1 - booked work is systematically cleaner and cheaper than the same work done any other way.

### K7. Certification record and audit bookkeeping is inconsistent (H1 M1 L2; 4 findings across 1 audit)
- Root cause: records are appended without dedupe and completeness counts raw records per year, so repeating one completed operation satisfies the requirement and the audit is never drawn; the readout also lists per-day draws against a once-per-year Night audit, expected and required counts derive differently, and reinstatement marks the audit passed regardless of completeness.
- Modules/files: `certifications.ts#recordCertificationPractice` (`:830-865`), `#certificationRecordsComplete` (`:533-564`), `#auditCertificationsNight` (`:687-788`), `#reinstateCertification` (`:913-954`); `registry/certification.ts#seededAuditSchedule` (`:41-73`).
- Representative findings: `entity-readiness/contractors/certification-auditor#CERT-01` - Duplicate certification records satisfy completeness and evade the audit; `entity-readiness/contractors/certification-auditor#CERT-02` - Audit-schedule readout lists per-day draws; `entity-readiness/contractors/certification-auditor#CERT-04` - Expected and required record counts disagree; `entity-readiness/contractors/certification-auditor#CERT-08` - Reinstatement marks the audit passed while records may still be incomplete.
- Fix sketch: dedupe by `(fieldId|herdId, day, yearIndex, kind)` in write and count paths, publish the audit probability basis and compute `nextDay` from the real path, derive expected/required from one helper, and do not set `lastAuditPassed` on reinstatement.
- Acceptance: logging one operation twice keeps completeness false and the audit can fire; at 25% the status shows one annual audit opportunity; reinstating with incomplete records does not report passed; two distinct days still complete.
- Priority: P1 - the certified premium can be collected with the suspension path defeated.

### K8. Reputation adjustment leaks into physical capacity and pricing (M7 L8; 15 findings across 8 audits)
- Root cause: the reputation-adjusted remaining percentage is used where the physical pool is the authority - hints/`availableCrewDays` advertise more crew-days than `bookContractor` will book at trusted standing, and the rate curve consumes the adjusted share so trust both raises capacity and lowers the per-acre rate.
- Modules/files: `contractor-capacity.ts#nextWeekWithCapacityFor` (`:238-264`), `#bookContractor` (`:385-395`), `#reputationAdjustedContractorCapacityPct` (`:499-514`); `machinery.ts#contractorMarketView` (`:483-505`).
- Representative findings: `entity-readiness/contractors/custom-baling#BA-02` - Published next-week hint ignores the physical pool cap at trusted standing; `entity-readiness/contractors/custom-combine-harvest#CH-04` - same; `entity-readiness/contractors/custom-spraying#SP-07` - Standing indirectly lowers the rate; `entity-readiness/contractors/custom-drilling#DRL-12` - Standing also lowers the quoted price.
- Fix sketch: clamp hints/readout to `min(adjusted, physical)` and price from the physical remaining share, using the adjusted value only for allocation (or document the price effect deliberately).
- Acceptance: at scores 0/50/100 the readout agrees with what `hire_contractor` can book and a fixed physical capacity yields one rate; score-50 outputs are unchanged.
- Priority: P2 - misleading and a double benefit, but no money mint.

### K9. Booked window settles at `startDay` and the deferral budget can expire inside it (M2 L1; 3 findings across 3 audits)
- Root cause: the booking is due at the window start; spraying gets no deferral and plant/drill only three nightly defers, so work completed later in the written `[startDay, endDay]` window can be forfeited, and an in-progress plant can lose the booking before `endDay`.
- Modules/files: `coop-system.ts#settleDueContractorBookings` (`:967-980`, `:1168-1201`), `#deferAwaitingEnablement` (`:924-960`); `hire-contractor.ts` (`:412-429`).
- Representative findings: `entity-readiness/contractors/custom-spraying#SP-03` - Booked spray settles at the window's start day; `entity-readiness/contractors/custom-drilling#DRL-05` - The three-deferral budget can forfeit a booking whose plant is still in progress; `entity-readiness/contractors/custom-planting#PL-09` - Booked window settles at `dueDay`.
- Fix sketch: defer within the written window (pause the counter while a live bound order exists) and forfeit only after `endDay`.
- Acceptance: work completed on any day of the window settles the booking; an unused booking still forfeits at the same bound; work before `startDay` behaves as today.
- Priority: P2 - a paid booking can be lost after the work is done.

### K10. Contractor response and notice text is service-agnostic and misstates what happened (M3 L4; 7 findings across 7 audits)
- Root cause: generic branches in the hire response, settlement notice and alert map do not select by service - recorded-only hauling/trucking responses report `hauledLotId`/`hauledBushels` although no inventory moved, forfeiture/refusal notices name `spray_field` for every service, and baling is pointed at delivery tools instead of `manage_forage`.
- Modules/files: `hire-contractor.ts` (`:788-832`, `:1169-1177`); `coop-system.ts` (`:812-830`, `:1271`); `observe-alerts.ts` (`NOTICE_TOOL_BY_CODE` `:3799-3815`, `:3803`, `:3954-3972`).
- Representative findings: `entity-readiness/contractors/custom-hauling#HU-02` - Immediate recorded-only payload claims a hauled lot and bushels; `entity-readiness/contractors/custom-trucking#TR-02` - same branch; `entity-readiness/contractors/custom-drilling#DRL-07` - Drill refusals and forfeitures surface `spray_field`; `entity-readiness/contractors/custom-combine-harvest#CH-11` - Forfeiture alert names `spray_field` for every service.
- Fix sketch: rename payload fields to a recorded basis (or omit them), attach a per-notice `enablingTool` chosen by service, and pick settlement text by service.
- Acceptance: no `hauled*` field appears on a recorded-only call and the lot quantity is unchanged; a drill refusal names `plant_field` and a baling forfeiture names `manage_forage`/market; a real `haul_load` still reports the moved lot.
- Priority: P2 - misleading, but no state is corrupted.

### K11. Consultation bookkeeping and metadata drift from engine policy (M2 L4; 6 findings across 2 audits)
- Root cause: resolved requests are never pruned, so the global 24-consult cap is lifetime while the per-specialist cap is per-year and the readout sums lifetime use; plus alias-only `request_consultation` registration, two lags for one crop-consultant expert, and undocumented accountant standing-neutrality.
- Modules/files: `consultation.ts` (`:95`, `:388-398`, `:1330-1345`); `registry/consultation.ts` (`:188-195`, `:391-410`); `info-network.ts` (`:75-84`); `reputation.ts` (`:18-41`).
- Representative findings: `entity-readiness/contractors/accountant#ACT-03` - The global 24-consult cap is lifetime; `entity-readiness/contractors/crop-consultant-agronomist#AGR-01` - same; `entity-readiness/contractors/accountant#ACT-05` - The accountant is standing-neutral; `entity-readiness/contractors/crop-consultant-agronomist#AGR-04` - 3-day specialist lag but 1-day information-source lag.
- Fix sketch: prune expired/resolved records or make the global cap per-year, count current-year per-specialist use, register the documented name as primary, publish one lag per product, and document standing-neutrality.
- Acceptance: a year-2 request succeeds after six year-1 consults and the readout shows 0/6; the seventh in one year is still refused without charge; docs and registration agree.
- Priority: P2 - eventually exhausts a tool; no immediate harm.

### K12. Consultation alerts name unusable or premature next tools (M1 L3; 4 findings across 2 audits)
- Root cause: `consultEnablingTool` ignores arrival and maps suggestions generically - it names `resolve_second_opinion` for accountant replies that `resolveSecondOpinion` refuses, names `spray_field` for a conflicted agronomist treat the hold will block, and names action tools before a reply exists.
- Modules/files: `consultation.ts` (`:570-575`, `:1019-1028`, `:1112-1128`, `:1348-1365`); `field-work-resistance.ts` (`:240-263`).
- Representative findings: `entity-readiness/contractors/accountant#ACT-04` - A `seek_second_opinion` accountant reply cannot be resolved; `entity-readiness/contractors/accountant#ACT-06` - The accountant alert does not name the real next action; `entity-readiness/contractors/crop-consultant-agronomist#AGR-06` - The treat alert names `spray_field` even when the conflict hold will refuse it; `entity-readiness/contractors/crop-consultant-agronomist#AGR-08` - Pending-consult alert names the action tool before the reply is ready.
- Fix sketch: add a finance branch (`file_lender_package`, `set_tax_election`/`file_tax_return`), name `resolve_second_opinion` only when it can work, surface the second-opinion tool for conflicted advice, and name `status` while pending.
- Acceptance: a low-quality accountant reply is resolvable or names a working tool; a conflicted treat names the second-opinion tool; pending alerts name status; resolved unconflicted advice still names `spray_field`.
- Priority: P2 - dead-end guidance costs an extra paid consult.

### K13. Consultation artifacts are written as authoritative state without validation or freshness (M2 L1; 3 findings across 1 audit)
- Root cause: a good accountant reply writes `tax_election`/`tax_filed` markers directly into `programsState.applications`, bypassing the tax tools' validation and day-300 window; the projection key is yearless and never expires, so old projections satisfy later lender packages; quality above the 0.5 floor changes nothing downstream.
- Modules/files: `consultation.ts` (`:585-620`, `:660-680`, `:1594-1616`); `tax.ts` (`:293-301`); `registry/finance-tax.ts` (`:167-200`); `lender.ts#lenderFiledDocuments` (`:596-635`).
- Representative findings: `entity-readiness/contractors/accountant#ACT-01` - The accountant reply writes the year's tax election and filed-return markers itself; `entity-readiness/contractors/accountant#ACT-02` - The cash-flow projection key is yearless and never expires; `entity-readiness/contractors/accountant#ACT-08` - Projection quality above the floor changes nothing downstream.
- Fix sketch: return advisory documents consumed through the validated tax tools (or call the same authorities and disclose), require a fresh year-scoped projection at package filing, and document quality as a pass/fail gate or scale a lender term with it.
- Acceptance: a good reply yields advice the tax tools consume and the agent can still choose another asset class; a year-2 package needs a year-2 projection; a below-floor projection still yields no marker and is refused.
- Priority: P2 - hidden state and stale artifacts, but bounded to the consultation path.

### K14. Agronomist consult terms are inconsistent (M2 L1; 3 findings across 1 audit)
- Root cause: cancelling an agronomist consult always forfeits the fee (only accountant/union-rep are refundable); a declared conflict forces `seek_second_opinion` only for `treat`/`change_plan` and the hold is applied only by `spray_field`; a conflict hold can be cleared for free by a seeded extension-bulletin opinion.
- Modules/files: `consultation.ts` (`:628-633`, `:1029`, `:1072-1090`, `:1424-1458`); `field-work-resistance.ts` (`:221-263`); `info-network.ts` (`:65-74`).
- Representative findings: `entity-readiness/contractors/crop-consultant-agronomist#AGR-02` - Cancelling an agronomist consult always forfeits the fee; `entity-readiness/contractors/crop-consultant-agronomist#AGR-03` - The declared conflict does not always force verification; `entity-readiness/contractors/crop-consultant-agronomist#AGR-05` - The conflict hold can be cleared for free by a legacy seeded opinion.
- Fix sketch: refund before arrival or document the term, force a cleared second opinion for every actionable conflicted suggestion and attach the hold to plan changes too, and require a real second paid reply to clear a hold (or disclose the free path).
- Acceptance: a conflicted reply is never actionable without a cleared second opinion for spray and plan alike; cancelling an unreplied consult refunds; non-conflicted replies and no-extra-fee behaviour are unchanged.
- Priority: P2 - policy friction, no money mint.

### K15. Pollination contract economics and colony reservation are unsound (M3 L2; 5 findings across 1 audit)
- Root cause: acceptance posts only a 25% deposit and Night settlement multiplies the fee by factors <= 1, so the quoted per-hive fee is an upper bound; a zero-delivery contract keeps the deposit as income; reservation filters by offer year at accept time while `isColonyReservedForPollination` ignores year/window, so a next-year contract locks colonies now; `maxHives` is not clamped; the risk label is a stage heuristic.
- Modules/files: `registry-apiary-contracts.ts` (`:108-166`, `:436-500`); `bees.ts` (`:778-792`, `:1740-1835`); `registry-livestock-bees.ts` (`:285-289`).
- Representative findings: `entity-readiness/contractors/beekeeper-pollination-contract#BEE-02` - The quoted per-hive fee is an upper bound and the fee posts in two legs; `entity-readiness/contractors/beekeeper-pollination-contract#BEE-03` - A contract that delivers no colonies keeps the 25% deposit; `entity-readiness/contractors/beekeeper-pollination-contract#BEE-04` - A next-year contract reserves the same colonies for the rest of the current year; `entity-readiness/contractors/beekeeper-pollination-contract#BEE-07` - The settlement risk string is a stage heuristic.
- Fix sketch: publish the deposit/expected range/factors, refund or carry the deposit on zero delivery, reserve colonies across all accepted contracts with a per-colony window, clamp `maxHives`, and price the persisted delivery basis.
- Acceptance: the accept payload states deposit, range and factors; zero delivery posts zero revenue; one colony cannot be named by two contracts and a future contract does not block current use; full delivery at factor 1 still pays fee x hives.
- Priority: P2 - one persona, but real ledger errors.

### K16. Apiary API and prompt semantics drift from source (M1 L1; 2 findings across 1 audit)
- Root cause: the documented engine symbol `bees.ts#pollinationOffers` is module-private in the tool layer, and the prompt describes the farmer as buying pollination while the contract is `direction: 'rent-out'` and pays the farmer.
- Modules/files: `registry-apiary-contracts.ts` (`:59-206`, `:466-560`); `bees.ts` (no such export).
- Representative findings: `entity-readiness/contractors/beekeeper-pollination-contract#BEE-01` - The documented offer generator `bees.ts#pollinationOffers` does not exist; `entity-readiness/contractors/beekeeper-pollination-contract#BEE-06` - The prompt frames the farmer as buying pollination, but source pays the farmer.
- Fix sketch: move/export the generator into the engine (or fix the docs) and correct the prompt to rent-out semantics.
- Acceptance: `bees.ts#pollinationOffers` exists and the tool uses it with identical ids/windows; docs and payload agree the farmer receives the fee; invalid fields/crops are still rejected.
- Priority: P2 - documentation/API honesty.

### K17. Certification premium, valuation and documentation drift (M1 L3; 4 findings across 1 audit)
- Root cause: `local_csa`'s premium is forwarded by only one sale path, prompt transition years disagree with the catalog, NAV adds/subtracts the already-expensed application fee, and audits are seeded-only with no `hire_inspector` (recorded as design, not a bug).
- Modules/files: `certifications.ts#certificationPremiumPct` (`:254-262`); `market-channels.ts:1185` vs the other `resolveCertificationSale` call sites; `scoring.ts` (`:893-901`); `registry/certification.ts` (`:86`).
- Representative findings: `entity-readiness/contractors/certification-auditor#CERT-03` - `local_csa` outlet flag is forwarded by only one sale path; `entity-readiness/contractors/certification-auditor#CERT-06` - Prompt terms differ from the catalog; `entity-readiness/contractors/certification-auditor#CERT-07` - Certification NAV adds/subtracts the already-expensed fee; `entity-readiness/contractors/certification-auditor#CERT-05` - No `hire_inspector` tool; audits are seeded only.
- Fix sketch: forward the channel's `requires_certification` from every outlet via one helper, correct prompt copy to the catalog, and document the NAV proxy or use a defined valuation.
- Acceptance: local_csa at a qualifying channel pays 12% on every outlet and 0% at a different program; `get_certifications` reports catalog transition years verbatim; a suspended application's NAV differs by exactly the published penalty.
- Priority: P2 - a paid premium can silently be zero.

### K18. Equipment dealer quote authority and prompt drift (M1 L2; 3 findings across 1 audit)
- Root cause: `equipmentDealerQuote` accepts `equipmentId` but never reads it (the machine comes from the recommendation) and no registered tool returns a machine-specific quote, so the purchase charge and the quote are different computations; lead-time/financing prompt figures drift from the catalog/credit constants; dealer interactions are standing-neutral by design.
- Modules/files: `quote.ts#EquipmentDealerQuoteInput` (`:29-36`), `#equipmentDealerQuote` (`:56-118`); `registry/machinery.ts` (`:909-924`, `dealerFinancingTerms` `:366-411`); `machinery-auction.ts`.
- Representative findings: `entity-readiness/contractors/equipment-dealer#EQD-01` - No agent-facing machine-specific purchase quote; `equipmentId` is ignored; `entity-readiness/contractors/equipment-dealer#EQD-02` - Prompt figures drift from the catalog; `entity-readiness/contractors/equipment-dealer#EQD-03` - Dealer interactions are standing-neutral.
- Fix sketch: read `equipmentId` and expose a read-only quote (or a `buy_machine` dry-run) sharing one row-price computation; update prompt copy.
- Acceptance: quote X then buy X with no options gives matching prices; a forged `priceCents` is ignored; a caller-supplied rate is ignored.
- Priority: P2 - the agent cannot price a purchase before committing.

### K19. Drilling request and readout details drift (M1 L3; 4 findings across 1 audit)
- Root cause: `requestedAcres` is validated but the tool charges `field.acres` without echoing the override, and the market views disagree on the contractor service list and crew-day attribution (`PUBLISHED_CONTRACTOR_SERVICES` omits drill/baling, a two-week booking is attributed differently, service tables are duplicated).
- Modules/files: `hire-contractor.ts` (`:347-364`, `:600-605`, `:96-130`); `advanced-systems.ts` (`:156-165`); `foundation.ts` (`:895-990`); `observe-views.ts` (`:4750-4795`); `contractor-capacity.ts` (`:32-58`) vs `machinery.ts` (`:413-438`).
- Representative findings: `entity-readiness/contractors/custom-drilling#DRL-06` - A smaller acres request is silently charged as the whole field; `entity-readiness/contractors/custom-drilling#DRL-09` - `get_shared_market` per-service capacity omits `drill` and `baling`; `entity-readiness/contractors/custom-drilling#DRL-10` - Booked crew-day attribution differs between market views and the booking check; `entity-readiness/contractors/custom-drilling#DRL-11` - Duplicate contractor service/label tables.
- Fix sketch: honour acres or return `ignoredArgs.acres`/a `wholeFieldOnly` reason; derive service lists from `CONTRACTOR_SERVICE_IDS`; use one booking-week attribution helper and one table.
- Acceptance: a smaller request charges those acres or discloses the full-field charge; all views report the same booked crew-days for a two-week booking; a request above the field area still returns `CAPACITY_EXCEEDED`.
- Priority: P2 - silent overcharge on one path.

### K20. Documented 9-week contractor scan is an 8-week horizon (L9; 9 findings across 8 audits)
- Root cause: `bookContractor` builds 8 candidate quotes and `hire_contractor` rejects `startWeek > currentWeek + 7`, while the prompt/persona/design text describes a 9-week scan; `lat.md/machinery-labor.md` also misstates till's peak week as 6 instead of 5.
- Modules/files: `contractor-capacity.ts#bookContractor` (`:415-417`, `PEAK_WEEK` `:73-83`); `hire-contractor.ts` (`:495-530`); `machinery.ts` (`:459-509`).
- Representative findings: `entity-readiness/contractors/custom-baling#BA-04` - Documented 9-week scan is an 8-week horizon; `entity-readiness/contractors/custom-combine-harvest#CH-05` - same; `entity-readiness/contractors/custom-drilling#DRL-08` - same plus a `RangeError` contract mismatch; `entity-readiness/contractors/custom-tillage#TL-09` - Peak-week documentation drift for till.
- Fix sketch: extend the scan/publication to nine weeks or correct the contract text everywhere.
- Acceptance: a week exactly 9 ahead is either bookable or explicitly out of horizon in the hint and the refusal; weeks 0-7 are unchanged.
- Priority: P2 - documentation drift; no wrong charge.

### K21. `contractorSpec.startDay` is persisted and read but undeclared (L7; 7 findings across 7 audits)
- Root cause: the booking spec carries `startDay` at runtime and `bookedCrewDaysForWeek` reads it, but the `contractorSpec` type omits it, so consumers cast.
- Modules/files: `hire-contractor.ts` (`:121`, `:647-656`); `record-state.ts` (`:97-114`).
- Representative findings: `entity-readiness/contractors/custom-baling#BA-07` - `contractorSpec.startDay` undeclared; `entity-readiness/contractors/custom-combine-harvest#CH-09` - same; `entity-readiness/contractors/custom-hauling#HU-08` - same; `entity-readiness/contractors/custom-spraying#SP-10` - same.
- Fix sketch: declare `readonly startDay: number` and drop the casts.
- Acceptance: type-checking exposes a missing `startDay` on new bookings; legacy items still fall back to `dueDay`.
- Priority: P2 - type-safety only.

### K22. Observation contractor slice is yearless and incomplete (L8; 8 findings across 7 audits)
- Root cause: `contractorWeekQuote(seed, service, weekIndex)` omits `yearIndex`, so the seeded draw is year 0 forever, and the compact slice publishes only five of nine services; the booking row re-derives the week from `dueDay` instead of the persisted `weekIndex`.
- Modules/files: `observe-views.ts` (`:4771-4782`, `:4823-5010`); `machinery.ts` (`:459-509`).
- Representative findings: `entity-readiness/contractors/custom-baling#BA-08` - Compact observation omits baling quotes and year index; `entity-readiness/contractors/custom-combine-harvest#CH-12` - Booking capacity and spraying quote read year 0 in later years; `entity-readiness/contractors/custom-hauling#HU-09` - Compact observation publishes no hauling quote; `entity-readiness/contractors/custom-trucking#TR-07` - Observation omits trucking quotes and year index.
- Fix sketch: pass `clock.yearIndex` and `item.weekIndex`, and publish all nine services (or state that the market tool is required for the rest).
- Acceptance: in year 2 the observation rows equal `get_contractor_market` year-2 values and all nine services appear; year-0 output is unchanged.
- Priority: P2 - the agent plans from stale prices.

### K23. Localized contractor tool-layer gaps (L3; 3 findings across 3 audits)
- Root cause: three localized gaps share the pattern that the tool entry accepts or advertises before the authority checks - the harvest branch charges without harvesting when `catalog.crops` is absent, the `header` alias is read by the handler but not admitted by the schema, and `zoneStandPlanterParity` is advertised as a planting gate but has no caller.
- Modules/files: `hire-contractor.ts` (`:854-983`, `:863-868`, `:1088-1100`); `input-schema-fallbacks.ts` (`CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` `:1388-1408`); `crop-zones.ts#zoneStandPlanterParity` (`:594-616`).
- Representative findings: `entity-readiness/contractors/custom-combine-harvest#CH-03` - Immediate harvest charges without harvesting when the crops catalog is absent; `entity-readiness/contractors/custom-combine-harvest#CH-07` - `header` alias outside the exported schema; `entity-readiness/contractors/custom-planting#PL-08` - `zoneStandPlanterParity` has no caller.
- Fix sketch: refuse before cash when crops are missing, add `header` to the handler key list (or drop the alias), and call the parity gate in the zone-plant path (or remove it).
- Acceptance: a no-crops dispatcher returns a specific refusal with cash unchanged; `{header: 'header-12ft'}` validates like `headerId`; a divergent zone plant is refused; a normal catalog run and a matching zone plant are unchanged.
- Priority: P2 - defensive/localized.

## Cross-cutting root causes
- Shared contractor booking engine (`hire-contractor.ts` + `contractor-capacity.ts` + `coop-system.ts`) - K1, K2, K4, K5, K6, K8, K9, K20, K21 and the K22 readout.
- Service-agnostic generic branches in `observe-alerts.ts`/`observe-views.ts`/`coop-system.ts` - K10 and K22.
- Reputation adjustment leaking into physical-capacity and price computations - K8 (pricing half) and K19 attribution.
- Consultation engine `consultation.ts` - K11, K12, K13, K14.
- Documentation/catalog drift versus source - K16, K17, K18, K20, K21, K23.

## Backlog overlap hints
- Contractor capacity/booking/rates - likely overlaps CORE_BACKLOG modules: market-prices-premiums, machine-capacities, catalog-entities.
- Certification premium and program terms - likely overlaps CORE_BACKLOG modules: program-terms, market-prices-premiums.
- Apiary pollination products - likely overlaps CORE_BACKLOG modules: livestock-products, market-prices-premiums.
- Accountant/lender/dealer values - likely overlaps CORE_BACKLOG modules: finance-rates, machine-capacities.
- Observation/sensor feeds - likely overlaps CORE_BACKLOG modules: sensor-content.

## Context notes
- All 13 findings files were present and read; every listed finding is source-verified and none was runtime-probed, so runtime claims remain "not re-probed".
- Richest audits: custom-drilling and custom-combine-harvest (12 findings each), then custom-spraying, custom-planting and custom-tillage (10 each).
- Stale claims marked resolved: the beekeeper prior Critical accept/cancel cash gain is not reproduced (reservation scope now) and the "25% advance neither reversed nor disclosed" item is resolved; accountant and agronomist S-02 are resolved; drilling PL-N1 is resolved.
- Audit inconsistencies: certification-auditor, custom-baling, custom-hauling, custom-trucking and equipment-dealer findings files omit a counts line (severity totals above were derived from the finding headings); custom-planting PL-01 is rated High although the immediate plant/drill branch is unreachable, because it represents the shared pool.
- Duplicate canonicalization: CH-04 is the canonical capacity-hint finding reused by drilling; HU-02/TR-02 are the same branch; PL-10/SP-09 are the same spray gate.
- Owner decisions: standing-neutral accountant and dealer (ACT-05, EQD-03), no `hire_inspector` (CERT-05), and the forfeiture-forgiveness policy in K2.
