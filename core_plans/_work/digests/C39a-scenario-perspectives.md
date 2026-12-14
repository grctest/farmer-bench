# Digest C39a - scenario-perspectives
Scope: 11 audits (agent-readiness-v6). Severity totals: C1 H6 M13 L27 I0.
Audits digested: honey-farmer, identity-preserved-contract-grain-farmer, incident-command-responder-farmer, input-bulk-buyer-farmer, integrated-two-enterprise-farmer, intercrop-grazing-farmer, ipm-scout-farmer, irrigation-water-rights-farmer, label-compliant-applicator-farmer, labor-compliance-farmer, land-expansion-leasing-farmer

## Clusters
### K1. Grazing feed/manure credit scales with field hectares, minting NAV (C1; 1 finding in 1 audit)
- Root cause: `consumedKgHa` mixes a per-head-day total in kg with a kg/ha density, then `addedFeedKg` multiplies by area again, so feed credited is `25 * head * days * areaHa`; the credit lands in the NAV inventory bucket and repeats under the 8-record cap and 21-day rest.
- Modules/files: `housing-grazing`, `scoring`; `src/farmbench/engine/intercropping.ts#grazeCoverCrop` (:337-340, :379-408), `src/farmbench/engine/scoring.ts` (795-812).
- Representative findings: `intercrop-grazing-farmer#F-60-01` - Grazing feed and manure credit scale with field hectares instead of herd intake, minting NAV.
- Fix sketch: compute `intakeKg = min((forageKgHa - MIN_COVER_FORAGE_KG_HA) * areaHa, FORAGE_KG_PER_HEAD_DAY * head * days)`, derive `consumedKgHa = intakeKg / areaHa`, use `intakeKg` for added feed and scale manure by the same intake.
- Acceptance: 10 head grazing 2 days on 40 acres credits at most 500 kg (15,000 c), not 8,095 kg; a 1-ha field reproduces the old number and rest/floor refusals are unchanged.
- Priority: P0 - repeatable NAV minting in a live grazing loop.

### K2. VRI bills permit and energy on nominal depth, not delivered depth (H1; 1 finding in 1 audit)
- Root cause: soil receives the acreage-weighted VRI `effectiveMm`, but `volumeMl`, pumping energy and the right debit use `appliedMm * order.acres`; zone factors are caller-bounded 0.5..1.5 and unnormalized, so water is uncharged when the mean exceeds 1 and paid-for water is discarded when it is below 1.
- Modules/files: `water-rights`, `crop-completion`; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (1848-1858, 1879-1907), `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` (100-120), `#setVariableIrrigation` (136-180).
- Representative findings: `irrigation-water-rights-farmer#F27-01` - VRI changes delivered depth per zone but permit and energy are charged on the full nominal depth.
- Fix sketch: debit the right and price energy from the acreage-weighted delivered depth (before stage/uniformity/setback), keeping soil on the effectiveness-adjusted depth; or normalize zone factors to an acre-weighted mean of 1 and reject non-normalized maps.
- Acceptance: two equal zones at 1.5 debit 1.5x and soil gains 1.5x; two equal zones at 0.5 debit 0.5x; uniform factors of 1 reproduce today's `usedMl`/energy exactly.
- Priority: P1 - economically exploitable in the high direction and wasteful in the low.

### K3. Apiary has no enterprise margin or observation (H1; 1 finding in 1 audit)
- Root cause: apiary economics are scattered across feed/winter, harvest revenue/labour, storage/move, treatment/water and contract handlers with no enterprise budget, margin readout or profit lever, unlike the flower enterprise.
- Modules/files: `livestock-husbandry`, `observe`, `scoring`; `src/farmbench/engine/bees.ts#createApiarySystem`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`, `registry-apiary-upkeep.ts`, `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers`, `src/farmbench/engine/observe.ts#buildObservation`; contrast `src/farmbench/engine/flower-enterprise.ts`.
- Representative findings: `honey-farmer#HNY-01` - No apiary enterprise margin view.
- Fix sketch: add `apiaryEnterpriseBudget`/`apiaryEnterpriseObservation` aggregating honey revenue, pollination income and feed/treatment/water/storage/labour/contract costs by season; publish through `buildObservation` and a profit lever; add a fixed-seed apiary-only reference run.
- Acceptance: after one harvest, feed and treatment the apiary margin equals the ledger sums for apiary revenue/cost accounts; a run without an apiary publishes no apiary margin and never derives it from caller prices.
- Priority: P1 - the persona's core readout is missing.

### K4. Caller-supplied values override state, catalog or label authority (H2, L1; 3 findings across 3 audits)
- Root cause: handlers trust caller economic/legal inputs where persisted state, the catalog wage or the product label should decide: honey storage revalues lots from caller conditions and caller storage weeks, the spray buffer is caller-set, and a bee action reads a caller labour rate the generated schema rejects.
- Modules/files: `storage-logistics`, `compliance-system`, `livestock-husbandry`; `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`, `registry-livestock-bees-actions.ts:152`, `src/farmbench/tools/registry/work-order-planning.ts:534`, `work-order-label-checks.ts#checkZoneSprayBlocks`, `src/farmbench/engine/scoring.ts` inventory bucket.
- Representative findings: `honey-farmer#HNY-06` - `manage_bees action=storage` revalues honey lots from caller inputs; `label-compliant-applicator-farmer#LA-1` - caller-supplied `bufferM` replaces the label buffer; `honey-farmer#HNY-08` - `labourRateCentsPerHour` read by handler but rejected by the generated schema.
- Fix sketch: derive storage conditions and carryover weeks from persisted state, revalue through one grade-capped helper and add a value invariant; clamp the effective buffer to at least the product label (caller may only raise) or drop caller `bufferM`; use the loaded wage and either add `labourRateCentsPerHour` to the fallback surface or stop reading it.
- Acceptance: ideal caller conditions cannot lift a C-grade honey lot and `weeksCarried: 0` cannot zero a real carryover; `bufferM: 0` still returns a BUFFER block against a 15 m label while a higher caller buffer raises the setback; reposition cost uses the loaded wage regardless of caller price.
- Priority: P0 - two High caller-trust holes inflate NAV/score and defeat a legal-mirror refusal.

### K5. Late-filing penalties have two authorities and no shared high-water mark (H1, M1; 2 findings in 1 audit)
- Root cause: `advanceLabourComplianceNight` charges the capped penalty once and writes a marker that blocks later charges, while `payrollPenaltyNight` charges a separate follow-up when no labour seam exists; the filing handler reads only `obligations`, so it cannot credit what payroll already charged.
- Modules/files: `labour-system`, `finance`, `compliance-system`; `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`, `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight`, `fileLabourFiling`, `get_labour_compliance_status.liabilityPreviews`.
- Representative findings: `labor-compliance-farmer#LC-1` - unfiled filings never accrue toward their published cap; `labor-compliance-farmer#LC-2` - the Night charge is not credited at filing and depends on an unrelated seam.
- Fix sketch: accrue incrementally each Night against `compliancePenaltyCents` with a persisted high-water mark (the `payrollPenaltyAssessedCents` pattern), or charge the capped liability once when marked unfiled; have payroll write a `LabourObligationRecord` (or let filing read the marker) so `priorChargedCents` includes it.
- Acceptance: an unfiled minimum-wage report settles 45,000 c total regardless of filing and a late filing after a follow-up posts only `cap - followUp`; an on-time filing pays 0 and a fresh year posts the full amount.
- Priority: P1 - a published liability is under-collected and can be double-charged.

### K6. Fuel/input lots and holding caps are not tracked as aggregate graded inventory (H1, M1, L2; 4 findings in 1 audit)
- Root cause: diesel lots created by delivery or `order_input` carry no `fuelGrade`; the winter swap stamps winter while charging litres it never adds; and both the 2,000 L yard cap and the category stock cap check one order instead of on-hand plus in-transit holdings.
- Modules/files: `machinery`, `storage-logistics`, `input-market`; `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (1040-1075, 936-1000, 1221-1232, 1390-1400), `#persistedFuelGrade` (1450-1475), `src/farmbench/engine/machinery-system.ts#deliverDueFuel` (1140-1210), `src/farmbench/engine/input-market.ts#deliverDueInputOrders` (1080-1100, 274-286, 675-690), `src/farmbench/engine/scenario.ts:611`.
- Representative findings: `input-bulk-buyer-farmer#F-01` - Delivered and ordered diesel is ungraded, so machines refuse to burn restocked yard fuel; `input-bulk-buyer-farmer#F-02` - The winter-swap refuel charges fuel it never adds and stamps winter on a full summer tank; `input-bulk-buyer-farmer#F-06` - The 2,000 L yard cap can be exceeded through `order_input` diesel; `input-bulk-buyer-farmer#F-08` - Category caps bound one order, not on-hand plus incoming holdings.
- Fix sketch: stamp grade and contamination on every diesel lot from the delivery record; on a winter swap account for the existing load and add only purchased winter litres; count all diesel lots and both delivery kinds in the yard check and reject overflow; enforce the category cap on delivered plus in-transit quantity.
- Acceptance: a yard summer delivery refuels after the opening stock and a winter delivery stamps `winterDiesel`; a 20 L swap changes the tank by at most 20 L of accounted fuel; a 1,900 L yard with 500 L inbound refuses 200 L and a second order above the cap returns `STOCK_CAP`; an ungraded legacy lot is still refused and a normal refuel adds exactly `min(litres, space)`.
- Priority: P1 - a flagship strategy dead-ends and paid fuel disappears.

### K7. Rent renegotiation has two entry points and a self-approved caller-shaped rent (M1, L1; 2 findings in 1 audit)
- Root cause: `negotiate_lease` and `request_rent_renegotiation` both append to one queue with different pricing and id schemes, and there is no independent landlord: the agent requests a rent and invokes the accept decision, which prices from the request's proposed rent bounded to 0.9-1.1 x fair.
- Modules/files: `leases`; `src/farmbench/tools/registry/community.ts#negotiate_lease`, `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation`, `#decide_rent_renegotiation`, `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState` (1950-1960), `#renegotiateLeaseRent` (1024-1071).
- Representative findings: `land-expansion-leasing-farmer#LAND-02` - Renegotiation is self-approved with a caller-shaped accepted rent; `land-expansion-leasing-farmer#LAND-01` - Rent renegotiation is registered twice.
- Fix sketch: keep one tool/id authority (or delegate `negotiate_lease`), make landlord acceptance state-derived (standing/cycle seeded or a Night sweep), and price the accepted rent from the agreement and market rather than `request.proposedRentCents`.
- Acceptance: a floor request is refused on a high cycle or poor standing and acceptance never settles below the fair band; on a low cycle with good standing rent drops once across both installments and the parcel; one request id per attempt.
- Priority: P1 - proposing the floor always yields the maximum 10% cut plus standing.

### K8. Incident lifecycle and playbook effects are not bound to persisted state (M2, L2; 4 findings in 1 audit)
- Root cause: a response rewrites `escalated` to `open`, contained incidents are never archived against a 12-record cap, the response result recomputes the deadline from the response day, and playbook actions stamp persistent flood/cold protection without an active hazard or expiry.
- Modules/files: `infrastructure-assets`, `observe`; `src/farmbench/engine/emergency-response.ts#respondToIncident` (493-499, 550), `#openIncident` (370-373), `#incidentAlerts` (757), `#incidentContainmentRate` (762-770), `#applyPlaybookAssetEffect` (254-282), `src/farmbench/tools/registry/emergency-response.ts:19-43`, `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`, `#protectAssetsFromFlood`.
- Representative findings: `incident-command-responder-farmer#F113-01` - Responding to an escalated incident silently resets it to `open`; `incident-command-responder-farmer#F113-02` - `open_incident` needs no hazard, and playbook actions stamp persistent protection; `incident-command-responder-farmer#F113-03` - Incidents are never archived; `incident-command-responder-farmer#F113-04` - `respond_to_incident` reports a deadline that moves with the response day.
- Fix sketch: preserve `escalated` (`contained ? 'contained' : incident.status`); archive or expire contained incidents and report current-year containment; return `openedDay + deadlineDays`; bind protection stamps to an active `eventId` or give them a day/year expiry.
- Acceptance: an escalated incident responded to twice charges 1.5x both and stays escalated; a prior-year contained incident no longer counts against the cap or current rate; a day-4 response to a day-2/1-day incident reports day 3 overdue; a dry-day flood response sets no `floodSafe` while a real flood handoff protects once; an open incident stays open and a contained one refuses with `PRECONDITION_FAILED`.
- Priority: P1 - escalation (money) is hidden, protection is free, and the cap blocks play.

### K9. Diesel pricing discards live market moves (M2; 2 findings in 1 audit)
- Root cause: `energyMovePct` defaults to 0 and no caller supplies it, so the energy terms of macro coupling are inert while the readout advertises them; separately, delivery cost floors the live quote at the 120 c/L fallback and computes gross/discount from a different base, so dips never pass through and the discount can go negative.
- Modules/files: `input-market`, `market-rhythm`, `machinery`; `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents` (119-143), `#macroCouplingReadout` (69-86), `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (42-55), `src/farmbench/tools/registry/machinery-logistics.ts:1300-1320`, callers `market-input-quote.ts:120-140`, `machinery.ts:1511-1522`, `input-market.ts:1006`.
- Representative findings: `input-bulk-buyer-farmer#F-04` - Delivered fuel is floored at the 120 c/L fallback; `input-bulk-buyer-farmer#F-03` - The energy leg of macro pricing never receives a move.
- Fix sketch: derive an energy reference move from state and pass it at every call site and in the readout (or drop the energy beta); use `dieselCentsPerL` directly with the fallback only when undefined, and compute `grossCents`/`discountCents` from the same base as `costCents`.
- Acceptance: a +10% energy index raises the diesel quote by the 0.6 beta in both quote and readout; a 100 c/L quote delivers below 120 c/L with a non-negative discount; no energy reference reproduces today and a shock-raised quote still raises delivered cost.
- Priority: P2 - the buy-on-dips edge is inert, with no state corruption.

### K10. Spray decisions run on a snapshot: booking-only gates, ignored in-flight orders, field-scoped zones (M4; 4 findings across 2 audits)
- Root cause: threshold and cap checks run once at booking and are not re-evaluated on activation/resume; the annual-rate cap reads only completed rates so queued orders can exceed it; zone label checks use the field stand stage; and a zone-scoped scout persists one field-level pressure record consumed as whole-field truth.
- Modules/files: `pests`, `field-history`, `crop-completion`, `compliance-system`; `src/farmbench/tools/registry/field-work.ts:417`, `:709-756`, `:930-946`, `src/farmbench/tools/registry-work-order-activation.ts:725`, `src/farmbench/tools/registry/scheduler.ts:1297-1400`, `src/farmbench/engine/field-work-resistance.ts:18`, `:118-221`, `src/farmbench/engine/pests.ts:634-700`, `src/farmbench/tools/registry/work-order-label-checks.ts#checkZoneSprayBlocks`.
- Representative findings: `ipm-scout-farmer#IPM-01` - Threshold decision is not re-checked when a spray is activated or resumed; `label-compliant-applicator-farmer#LA-4` - annual-rate cap ignores queued/active orders; `label-compliant-applicator-farmer#LA-3` - per-zone checks use the field stand stage; `ipm-scout-farmer#IPM-02` - Zone-scoped scout persists a field-level pressure record.
- Fix sketch: call `sprayThresholdBlock` in activation/resume before binding capacity; add planned rates of non-terminal spray orders to ANNUAL_RATE (or reserve at booking); read `plot.cropStand?.stage` per zone with field fallback; persist `zoneId` and require whole-field coverage or map zone coverage to sprayed area.
- Acceptance: a re-scout below threshold blocks activation with nothing bound or consumed; a second order is blocked once the first booking uses the cap; a flowering zone on a vegetative field is judged flowering; a hot-zone scout refuses (or restricts) a whole-field spray and names the zone; a fresh above-threshold whole-field scout still sprays and consumes once.
- Priority: P2 - stale-gate bypass and over-cap sprays, but no mint.

### K11. Alert/status advisories omit the decision they announce (M1, L2; 3 findings across 2 audits)
- Root cause: advisory producers are not derived from the authority that decides or settles: the forage budget is a static mid-winter projection ignoring persisted ration/reserve/pasture, forage alerts omit `enablingTool`/basis, and `get_intercrop_status` returns only an alert count.
- Modules/files: `livestock-husbandry`, `observe`, `pests`; `src/farmbench/engine/forage.ts#forageBudgetClosure` (1523-1592), `#winterStoredForageDemand` (1486-1509), `#forageAlerts` (1595-1650), `src/farmbench/engine/livestock-nutrition.ts:45-59`, `src/farmbench/tools/registry/intercropping.ts:188`.
- Representative findings: `integrated-two-enterprise-farmer#F19-02` - Forage budget alert is a static projection; `integrated-two-enterprise-farmer#IG-01` - Forage alerts omit enablingTool and basis markers; `intercrop-grazing-farmer#F-60-04` - `get_intercrop_status` returns only an alert count, not the alerts.
- Fix sketch: derive forage demand from persisted ration and reserve (or `winterRationForHousing` with the actual day/housing/forecast) and publish basis fields; add `enablingTool`/`basis`/`settlementInput` to alerts; return alert rows from the status tool.
- Acceptance: a hay-fed herd with a large reserve does not trigger the emergency-feed alert while a no-reserve herd does; every alert carries a registered tool name; a below-floor field shows its row in status; `set_forage_budget` still refuses unsafe quantities and alerts stay non-mutating.
- Priority: P2 - friction and misleading advice, no settlement impact.

### K12. Label/REI surface misstates the effective policy (M1, L3; 4 findings in 1 audit)
- Root cause: strict policy is the hardcoded default with no engine-set config while docs and `sprayLabelPolicy('standard')` describe priced warnings; the label type's `...LbPerAcre` fields actually hold L/ac; REI is a hardcoded 12 h for every product; and the override supervisor id is not roster-validated.
- Modules/files: `compliance-system`, `labour-system`; `src/farmbench/tools/registry/work-order-label-checks.ts#strictLabelPolicy` (337-348), `STRICT_BLOCKING_LABEL_REASONS`, `sprayLabelPolicy`, `protectionProductLabel`, `ProtectionLabel`, `reiAcknowledgedBy`, `reiOverrideConsequence`.
- Representative findings: `label-compliant-applicator-farmer#LA-2` - strict policy is the default while the published policy says standard; `label-compliant-applicator-farmer#LA-7` - REI is a hardcoded 12 h for every product; `label-compliant-applicator-farmer#LA-5` - REI supervisor id is not roster-validated; `label-compliant-applicator-farmer#LA-6` - unit-name drift in the label type.
- Fix sketch: default strict to false unless explicitly set (or document realism_v1 as strict and report the effective mode); rename rate fields to L/ac or convert by density; add per-product `reiHours`; resolve the supervisor id against employed workers/foremen or `W-owner`.
- Acceptance: with no policy configured `MAX_RATE` books with a warning instead of `LABEL_VIOLATION` while `strict: true` still blocks; two products with different REIs produce different `reiUntilTick` and an unknown supervisor id returns `VALIDATION_ERROR`; the default stays 12 h and the numeric comparison is unchanged.
- Priority: P2 - over-blocking frustrates the persona and its "honours REI" edge is a constant.

### K13. Declared tool surface, helpers and docs drift from implementation (L6; 6 findings across 5 audits)
- Root cause: declarations are not kept in sync with code: sell aliases are intercepted then fall through to `VALIDATION_ERROR`, `product_id` is declared but unread, `deriveSplitReady` and `reiEntryOutcome` have no production caller, and prompts cite missing lat maps and a nonexistent `computeNav` symbol.
- Modules/files: `facade`, `input-market`, `livestock-husbandry`, `observe`; `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool`, `src/farmbench/tools/registry/inputs.ts:169`, `src/farmbench/tools/input-schema-fallbacks.json`, `src/farmbench/engine/bees.ts:346`, `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome:455`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `src/farmbench/engine/scoring.ts#computeNav`.
- Representative findings: `honey-farmer#HNY-09` - `sell_honey`/`sell`/`trade` actions fall through to `VALIDATION_ERROR`; `input-bulk-buyer-farmer#F-08b` - `order_input` declares `product_id` but reads only `product`/`item`; `honey-farmer#HNY-07` - `deriveSplitReady` has no production caller; `label-compliant-applicator-farmer#LA-8` - `reiEntryOutcome` is an unwired duplicate. Also `ipm-scout-farmer#IPM-04`, `incident-command-responder-farmer#F113-05`.
- Fix sketch: route sell aliases to `sell_product` or reject with a specific `UNSUPPORTED_ACTION` (and treat `harvest sell:true` explicitly); read `product|item|productId|product_id` or drop the key; make `splitGate` consume `deriveSplitReady` (or delete it and fix lat.md) and call `reiEntryOutcome` from activation (or remove it); restore/repoint the three lat maps and the `computeNav` reference.
- Acceptance: `manage_bees action=sell_honey` sells through the shared gate or names `sell_product`; `{productId: 'diesel'}` orders while an unknown id still returns `UNKNOWN_ID`; helper and observation readiness agree and activation matches the REI helper; every prompt `lat.md` path resolves and `lat locate computeNav` finds the scoring symbol; a withdrawal colony reports `splitReady: false`.
- Priority: P2 - low risk, but dead surface and docs that overstate live behavior.

### K14. Cash cache is written by subtraction after the ledger post (L2; 2 findings across 2 audits)
- Root cause: handlers persist `state.finance.cashCents - cost` instead of the posted ledger balance, so any pre-existing cash/ledger drift is baked in.
- Modules/files: `finance`, `machinery`, `labour-system`; `src/farmbench/tools/registry/machinery-logistics.ts:1012-1020`, `src/farmbench/tools/registry/labor-payroll.ts#pay_payroll`.
- Representative findings: `input-bulk-buyer-farmer#F-05` - Pump refuel updates cash by subtraction; `labor-compliance-farmer#LC-3` - `pay_payroll` writes cash from a field.
- Fix sketch: set `cashCents: accountBalanceCents(ledger, 'cash')` on both paths.
- Acceptance: cash equals the ledger cash balance after a pump refuel and after `pay_payroll`, correcting a skewed field; an insufficient-funds call changes nothing.
- Priority: P2 - consistency/drift, no exploit shown.

### K15. Companion termination and grazed manure use parallel nutrient authorities (L2; 2 findings in 1 audit)
- Root cause: companion termination banks a flat profile nitrogen credit instead of `coverCropNitrogenCredit` and skips the cereal-rye immobilization gross-up, while grazed manure converts to N with a literal 2% instead of `calculateManureNutrients` and the profile bands.
- Modules/files: `manure-management`, `agronomy`; `src/farmbench/engine/intercropping.ts#terminateIntercrop` (463-480), `:382-387`, `src/farmbench/engine/crop-operations.ts:1480`, `src/farmbench/engine/nutrient-recommendations.ts:656`, `src/farmbench/engine/manure-application.ts#calculateManureNutrients`, `#MANURE_PROFILE_BANDS`.
- Representative findings: `intercrop-grazing-farmer#F-60-02` - Companion termination uses a second nitrogen-credit authority and skips rye immobilization; `intercrop-grazing-farmer#F-60-03` - Grazed manure nitrogen uses a hardcoded 2% instead of the shared manure nutrient authority.
- Fix sketch: route termination through `coverCropNitrogenCredit` (profile as floor) and record residue fate so the rye penalty applies; convert grazing manure through `calculateManureNutrients` with the grazing species or a documented pasture profile.
- Acceptance: a high-biomass rye companion applies the immobilization penalty in the next corn N recommendation and the same manure mass gives the same N as the manure path; clover termination still banks its published credit and zero manure adds zero N with no ledger entry.
- Priority: P2 - nutrient drift between verbs, no money mint shown.

### K16. Pest pressure is derived differently by scout, alert, gate and settlement (L2; 2 findings in 1 audit)
- Root cause: `pestScoutingAccumulatedPressure` feeds alerts from a 7-day peak while `sprayThresholdBlock` reads only the newest record, and `scout_field` records pressure without the weather input used at settlement and by the epidemiology advisory in the same result.
- Modules/files: `pests`, `weather`, `agronomy`; `src/farmbench/engine/pests.ts#pestScoutingAccumulatedPressure` (249-275), `PEST_SCOUTING_WINDOW_DAYS` (25), `#pestObservationAlerts` (634-700), `src/farmbench/tools/registry/field-work.ts:745-751`, `src/farmbench/engine/agronomy.ts:1625-1637`, `src/farmbench/engine/field-work-resistance.ts:164-221`.
- Representative findings: `ipm-scout-farmer#IPM-03` - Alert uses a 7-day peak while the booking gate uses the latest read; `ipm-scout-farmer#IPM-05` - Scouting-history pressure ignores the weather input used at settlement.
- Fix sketch: make the alert evaluate the same latest treatment/pressure decision as the gate (or include the peak day and a latest-below qualifier); pass the field weather input into the scout's `pestPressureComponents` call.
- Acceptance: a high day-10 read followed by a low day-11 read raises no day-11 spray alert while no newer read keeps it for 7 days; on a wet day recorded pressure matches the advisory components within noise and both stay at baseline on a dry day.
- Priority: P2 - contradictory guidance and record/settlement divergence.

### K17. PPE purchases give empty rejection data and PPE lines do not compose (L2; 2 findings in 1 audit)
- Root cause: `buy_ppe` returns `data: {}` for every engine rejection, and `ppeHazardFactor` applies only the strongest line's factor with no stacking by coverage or quantity.
- Modules/files: `labour-system`, `compliance-system`; `src/farmbench/tools/registry` buy_ppe handler, `ppeHazardFactor`, `get_labour_compliance_status`.
- Representative findings: `labor-compliance-farmer#LC-4` - no rejection detail on `buy_ppe` failures; `labor-compliance-farmer#LC-5` - PPE lines do not compose.
- Fix sketch: echo `ppeId`, quantity, cap and required cents and name `borrow_operating_line` on insufficient funds; multiply bounded per-line factors by their own coverage or document the single-line policy on the status payload.
- Acceptance: an unaffordable purchase returns `requiredCents` and an enabling tool; gloves plus goggles yield a lower factor than goggles alone; a successful purchase and one line behave exactly as today.
- Priority: P2 - usability.

### K18. Prepaid input deliveries are absent from the payable wall (L1; 1 finding in 1 audit)
- Root cause: `upcomingObligationItems` lists cash obligations only, so scheduled prepaid `input_delivery` arrivals are invisible in the 30-day horizon.
- Modules/files: `finance`, `input-market`; `src/farmbench/engine/finance/obligations-night.ts:57-62`, `:117-126`.
- Representative findings: `input-bulk-buyer-farmer#F-07` - `input_delivery` is absent from the payable wall.
- Fix sketch: include `input_delivery` as informational rows labelled `prepaid` (no cash impact) or document the exclusion.
- Acceptance: a 30-day horizon lists the scheduled input delivery as prepaid with its amount; cash obligations are neither double-counted nor hidden.
- Priority: P2 - visibility only.

### K19. Manure application posts nutrients with no labour, machinery or cash cost (L1; 1 finding in 1 audit)
- Root cause: `apply_manure` applies nutrients, organic matter and storage draws under all compliance gates but posts no operating cost, so the cattle+crop loop gets a free nutrient return (its own description says the cost is not modeled).
- Modules/files: `manure-management`, `machinery`, `labour-system`; `src/farmbench/tools/registry/manure.ts:216-800`, description `:851-856`.
- Representative findings: `integrated-two-enterprise-farmer#IG-02` - Manure application has no labour or machinery cost.
- Fix sketch: price the application from persisted equipment and labour (spreader machine hours, fuel, operator hours at the catalog wage) as a balanced ledger entry.
- Acceptance: applying manure posts a nonzero fuel/labour cost while the field still receives the calculated nutrients; an unsafe winter application still records reduced efficacy and a violation and a caller cannot zero the cost.
- Priority: P2 - economic bias toward the integrated loop, not corruption.

## Cross-cutting root causes
- Caller-trust / derived-first violations - K4 (honey storage, spray buffer, bee labour rate), K7 (landlord rent); the same pattern as K12's caller-only strict policy.
- One decision, two authorities - K5 (labour penalty), K7 (renegotiation queue), K15 (nutrient credit), K16 (pest pressure), K13 (duplicate dead helpers), K10 (zone vs field, booking vs activation).
- Cache or readout written as a delta instead of re-derived from authority - K14 (cash), K8 (incident status/deadline), K11 (forage projection), K9 (pricing signal).
- Physical quantity vs settled quantity - K1 (kg vs kg/ha), K2 (nominal vs delivered depth), K6 (litres charged vs added).
- Gate enforced at one entry point only - K10 (spray threshold/cap), K12 (hardcoded strict default), K8 (contained-incident cap).

## Backlog overlap hints
- housing-grazing / agronomy / scoring - K1, K15
- water-rights / crop-completion - K2, K10
- livestock-husbandry / observe - K3, K6, K11, K18
- storage-logistics / compliance-system - K4, K12
- labour-system / finance - K5, K14, K17
- machinery / input-market / market-rhythm - K6, K9, K18
- leases - K7
- infrastructure-assets / observe - K8
- pests / field-history - K10, K16
- manure-management - K15, K19
- facade - K13

## Context notes
- Every audit here is source-verified only; no runtime probe was re-run, so all runtime claims are "not re-probed" rather than confirmed by this digest. Resolved-item claims are the audits' own and were not independently re-checked.
- `identity-preserved-contract-grain-farmer` reports no new findings (0/0/0/0); its only item, F25-01 (prior Medium), is verified resolved - `specialtyContractDeadlines` was removed and `namedDeadlines` now reads signed specialty contracts with `settle_specialty_contract` as enabling tool.
- `honey-farmer` marks HNY-02..HNY-05 resolved in current source (read-only extraction, alias routing, chore cap, persisted settlementKind); HNY-01/06-09 remain open.
- `input-bulk-buyer-farmer` is internally inconsistent: its header says Low 4 (8 findings) but it lists 5 Low entries (F-08b is split from F-08). The severity totals above count the listed entries, hence L27 rather than L26. IB-03 does not reproduce (`bulk_discounts` now published); IB-01/IB-02 hold; IB-04 re-filed as F-03 and IB-05 as F-07.
- `intercrop-grazing-farmer`: prior C-60-1 does not reproduce (no work order needed while a companion is active) and M-60-1 is resolved (`cover_ready` alert with `terminate_intercrop`).
- `ipm-scout-farmer`: H-40-1 does not reproduce as stated; no Critical or High was established.
- `land-expansion-leasing-farmer`: LAND-01 is re-derived from prior F11-01.
- Documentation-only findings: `incident-command-responder-farmer#F113-05` (prompt cites `tools/registry/events.ts#computeNav`) and `ipm-scout-farmer#IPM-04` (three prompt-referenced `lat.md` maps absent) - no code defect.
- Owner decisions needed: whether realism_v1 intends strict label policy by default (LA-2), and whether prepaid `input_delivery` should appear on the payable wall (F-07).
