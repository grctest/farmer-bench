# Digest C46 - consequence-contracts

Scope: 12 audits (consequences/cross-system family, under `prompt_results/`). Severity totals: C0 H3 M22 L22 I0.

Audits digested: 01-consequence-state-contract, 02-neglect-and-omission-clock, 03-chain-reaction-and-cross-entity-propagation, 04-contagion-biosecurity-and-quarantine, 05-storage-cold-chain-and-quality-cascade, 06-year-boundary-and-multi-season-memory, 07-valuation-refusal-and-distressed-sale, 08-unsellable-output-disposal-and-liability, 09-maintenance-debt-and-capacity-cascade, 10-weather-compounding-and-seasonal-legacy, 11-recovery-remediation-and-residual-damage, 12-observation-alerts-and-agent-accountability

## Clusters

### K1. Machinery repair pricing restores full value for near-zero cost (2H 1M; 3 findings across 2 audits)
- Root cause: `dealerRepairQuoteCents` prices a condition gain from the pre-repair resale basis (`resaleValueAtCondition`, floor 1 cent) while `repairMachine` + `withRecomputedResale` restore full-condition resale; the shop path prices the same gain from `fullConditionValueCents`, so two repair authorities disagree by orders of magnitude. Night `runScheduledMaintenance` compounds this by restoring condition to 100 for a flat fee.
- Modules/files: machinery-repair, machinery, shop; `machinery.ts#dealerRepairQuoteCents`, `#repairQuoteCents`, `#machineRepairQuote`; `machinery-system.ts#runScheduledMaintenance`; `shop.ts:325-328`.
- Representative findings: `09-maintenance-debt-and-capacity-cascade#F09-01` - repair priced from pre-repair resale basis; `11-recovery-remediation-and-residual-damage#F11-01` - same defect restated from the recovery contract; `09-maintenance-debt-and-capacity-cascade#F09-02` - Night maintenance restores 100 for a flat fee.
- Fix sketch: price the gain from the basis it restores (`repairQuoteCents(fullConditionValueCents(machine), gain, express)` or floor at a published share of `repairValueGainCents`); bound Night maintenance to wear since `lastServiceEngineHours` and disclose the applied gain; one authority for direct and shop paths.
- Acceptance: condition-0 machine repaired to 100 charges at least the published share of restored value and posts once (replay returns `ALREADY_SETTLED`); Night service of 5-point wear restores 5 points at the published fee.
- Priority: P0 - direct NAV inflation for one cent, repeatable every tick.

### K2. `sell_spot` unknown `lotId` skips the hold gate and retargets the sale (1H; 1 finding across 1 audit)
- Root cause: the handler resolves a named lot but does not refuse when it is absent; `preflightLot`/`lot` become undefined so `lotConsumptionBlock` is skipped, and `markets.ts#sellSpot` falls back to the first inventory lot with that product.
- Modules/files: markets, markets-tool-sell-spot, food-safety; `markets-tool-sell-spot.ts#sellSpotToolEntries` (404-436, 751-779); `markets.ts#sellSpot` (806-811).
- Representative findings: `07-valuation-refusal-and-distressed-sale#F07-01` - unknown `lotId` on `sell_spot` skips the shared hold gate and retargets the sale.
- Fix sketch: return `UNKNOWN_LOT` when a `lotId` was named and not found, before certification or pricing; resolve the settlement lot once and always call `sellSpotLot(lot.id, ...)`; never fall back to product lookup when a lot id was named.
- Acceptance: valid clean lot settles once; quarantined lot plus unknown id returns `UNKNOWN_LOT` with unchanged cash, inventory and state hash.
- Priority: P0 - authoritative quarantine gate bypassed and a lot the caller never named is consumed.

### K3. Shared livestock sale gate trusts caller distance and skips unresolved non-avian herds (3M; 3 findings across 3 audits)
- Root cause: `livestockSaleGate` computes `input.distanceToInfectedPremisesMiles ?? persistedZoneDistanceMiles(...)`, so a caller value wins (latent; no production caller), and the unresolved-distance fallback is avian-only, so non-avian herds in an active zone are not blocked.
- Modules/files: livestock-sale-gate, livestock-reportable; `livestock-sale-gate.ts#livestockSaleGate` (:290, :456, :610, :641-655), `#persistedZoneDistanceMiles`; `livestock-reportable.ts#insideStandstillRadius`, `#insideControlZone`.
- Representative findings: `01-consequence-state-contract#F1` - sale-gate zone distance prefers caller input and skips unresolved non-avian herds; `03-chain-reaction-and-cross-entity-propagation#F1` - control-zone/standstill hop; `04-contagion-biosecurity-and-quarantine#F1` - same gate defect from the biosecurity contract.
- Fix sketch: derive distance only from persisted premises/parcel state; delete the caller field or use it only when persisted distance is `undefined` and never to widen; return `CONTROL_ZONE_BLOCK` for every species when a zone is active and distance is unresolved.
- Acceptance: two herds on linked premises 2 mi from an HPAI herd are blocked with zone `daysRemaining` even with caller distance 30; a 30-mi herd proceeds; no active zone leaves the path unchanged.
- Priority: P1 - live quarantine-liability understatement for non-avian species.

### K4. Non-spot sale outlets bypass shared hold/lien gates (4M 1L; 5 findings across 3 audits)
- Root cause: `settle_elevator`, `settle_specialty_contract` and the donation/livestock-product outlets call partial gates (`assertLotSaleable`, sometimes lien) instead of the shared `lotConsumptionBlock`/`lienSaleStatusForLot`; honey also skips the lot-withdrawal block and relies on every outlet consulting `apiarySaleBlocked`.
- Modules/files: logistics, markets-specialty, community, registry-livestock-sales, food-safety, lender, livestock-sale-gate.
- Representative findings: `07-valuation-refusal-and-distressed-sale#F07-02` - elevator ignores hold/quarantine/unsound gate; `#F07-03` - specialty settlement ignores hold gate; `#F07-04` - donation and livestock-product outlets omit the lien guard; `03-chain-reaction-and-cross-entity-propagation#F3` - honey skips the lot-withdrawal block.
- Fix sketch: insert `lotConsumptionBlock(lot, clock, { seed, requireTraceability })` before pricing in each outlet; call `lienSaleStatusForLot` before inventory removal in donation and livestock-product sales; route honey through `lotHoldUntilTick` or assert the apiary gate at each outlet.
- Acceptance: a held lot is refused at every outlet with `UNSOUND_LOT`/`SALE_REQUIRES_LIEN_RELEASE` and no posting; a clean hauled lot still settles and reconciles.
- Priority: P1 - persisted safety and lien stamps escape through alternate channels.

### K5. Waste-night consequences are computed but not persisted or not convergent (3M 1L; 4 findings across 2 audits)
- Root cause: waste enforcement persists only partial artifacts: the standing hit is written to a notice, not state; spill liability is keyed `(spillId, yearIndex)` and posts once per year despite a documented per-tick cap; a missed collection emits a notice while the notice-to-comply fine has no writer; the dead-stock check uses a midpoint severity instead of the herd's condition.
- Modules/files: waste-system, automation, compliance; `waste-system.ts#wasteStandingHit`, `#wasteLiabilityStamp`, `#wasteInspectionOutcome`, `#advanceWasteNightTick`; `automation.ts#advanceWasteInspectionNight`.
- Representative findings: `08-unsellable-output-disposal-and-liability#F08-01` - standing hit displayed but never persisted; `#F08-02` - spill liability posts once per year, not per tick; `02-neglect-and-omission-clock#F3` - missed collection is notice-only with a dead fine reader; `08-unsellable-output-disposal-and-liability#F08-03` - dead-stock deadline uses midpoint severity.
- Fix sketch: apply the standing hit once per inspection through the existing reputation authority; key spill postings by absolute day and pass summed `alreadyPostedCents`; give missed collection a real fine/liability writer or remove the dead reader; pass `deadStockConditionSeverity` for the owning herd.
- Acceptance: one uncontained spill over five Nights posts five bounded slices summing to no more than the full penalty with no replay duplicate; re-running an inspection posts no second hit; a diseased herd at 60 h is not flagged (72 h window) while a healthy herd at 60 h is.
- Priority: P1 - liabilities understated and not auditable from state.

### K6. Care-state ledger scoping suppresses penalties and the neglect flag (1M 3L; 4 findings across 2 audits)
- Root cause: `careStatus` derives penalties only from present ledger stamps and `neglected` only from `healthPenaltyPerDay > 0`; tick reserves force the vet component to 0; a bedding-only ledger creates `herd.care` without feed/water stamps so `daysSinceFed` returns `null`; ledger-less opening herds never flag neglect.
- Modules/files: care, livestock-tick; `care.ts#careStatus`, `#recordCareTask`, `#daysSinceFed`; `livestock-tick.ts#advanceHerdForTick`.
- Representative findings: `02-neglect-and-omission-clock#F1` - vet-care penalty suppressed by tick reserves; `01-consequence-state-contract#F3` - neglect penalty is ledger-scoped; `02-neglect-and-omission-clock#F6` - bedding-only ledger escapes the feed/water penalty; `02-neglect-and-omission-clock#F4` - same neglect scoping restated.
- Fix sketch: decompose `careStatus` per task and gate only feed/water components on reserves; seed complete stamp pairs when the ledger is created or treat missing stamps as overdue; derive a starvation flag from reserves/health episode; assert stamp invariants.
- Acceptance: a fed herd at health 60 with a 10-day-old vet stamp accrues a vet penalty; bedding-only ledger plus empty feed reserve yields a feed penalty and `neglected=true`; a healthy ledger-less herd stays `neglected=false`.
- Priority: P1 - health and mortality consequences silently skipped.

### K7. Exactly-once care claims evaded by the bounded `recentTasks` ring (2M; 2 findings across 2 audits)
- Root cause: claim guards read `recentTasks`, capped at `MAX_CARE_TASK_RECORDS = 20`; the 21st record evicts the oldest claim, so a repeat of that task no longer matches and can post cash and health credit twice.
- Modules/files: care; `care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `MAX_CARE_TASK_RECORDS`.
- Representative findings: `01-consequence-state-contract#F2` - exactly-once care guards evaded by the ring; `02-neglect-and-omission-clock#F2` - same defect from the omission clock.
- Fix sketch: persist an unbounded-per-task `lastClaim` map (task → `{yearIndex, day, phase}`) on `HerdCareState`; derive both guards from it; keep `recentTasks` display-only.
- Acceptance: 21 distinct tasks then a same-day repeat of task 1 is ignored with one cash post; a next-day repeat is accepted exactly once.
- Priority: P1 - duplicate cash and health credit.

### K8. Deep-compaction carryover is disclosed as a settlement input but never applied (1M 1L; 2 findings across 2 audits)
- Root cause: the alert computes `current × 0.9^yearsElapsed` and labels it `settlementInput: true`, but no year-boundary writer updates `FieldState.deepCompaction`; settlement prices the raw persisted value, so disclosure and NAV disagree.
- Modules/files: soil-grading, observe-alerts, scoring; `soil-grading.ts#deepCompactionCarryover`, `#DEEP_COMPACTION_ANNUAL_PERSISTENCE`, `#soilGradingQualityFactor`; `observe-alerts.ts#deepCompactionCarryoverAlerts`; `scoring.ts#computeNav`.
- Representative findings: `10-weather-compounding-and-seasonal-legacy#F10-02` - carryover labelled settlement input but never applied; `06-year-boundary-and-multi-season-memory#F1` - same decay disclosed with no writer.
- Fix sketch: apply the carry once per year boundary under an idempotent stamp (`deepCompactionCarried:<fieldId>:<yearIndex>`), or remove `settlementInput: true` and label the value advisory; prefer the writer.
- Acceptance: at a boundary the persisted value equals the previously disclosed carried value exactly once (replay does not decay twice) and the NAV quality factor matches; tillage relief is not double-applied.
- Priority: P2 - no direct cash, but multi-season NAV penalty is not auditable.

### K9. Year-relative schedules and stamps break at boundaries (1M 4L; 5 findings across 5 audits)
- Root cause: persisted time is stored as `(yearIndex, day)` pairs, but several readers compare bare day numbers or omit the year: compound-campaign steps use `startDay + offset`; the collection-missed guard compares day numbers behind a same-year guard; `HerdDiseaseState.daysRemaining` has no absolute until stamp; a missing `NoticeState.yearIndex` is defaulted differently by four readers.
- Modules/files: weather-compound-disasters, events, waste-system, automation, herd-care-state, livestock-disease, record-state, observe-alerts, compliance, community, insurance-engine.
- Representative findings: `10-weather-compounding-and-seasonal-legacy#F10-01` - campaign schedule year-agnostic; `08-unsellable-output-disposal-and-liability#F08-04` - collection missed across the year boundary is never noticed; `04-contagion-biosecurity-and-quarantine#F3` - disease countdown has no absolute until stamp; `06-year-boundary-and-multi-season-memory#F3` - absent `NoticeState.yearIndex` defaulted differently by readers.
- Fix sketch: store absolute ordinals (or year+day) and compare ordinals; persist fired step ids or clear the campaign after the last step; add `untilYearIndex`/`untilDay` or an episode-link invariant; reject or migrate notices lacking `yearIndex`.
- Acceptance: a campaign armed on day 363 fires its day-367 step on year-1 day 2 exactly once and never again in year 2; a pickup across the boundary emits exactly one miss; the disease countdown stays monotone across day 365; every notice reader sees the same year.
- Priority: P2 - boundary-only, but multi-year runs are a scored mode.

### K10. Elevator settlement applies double reputation and mishandles quantity (2M 1L; 3 findings across 1 audit)
- Root cause: `settledLotPriceCents(counterpartyScore)` already applies `reputationPriceMultiplier`, then `applyReputationTermsToSettlement` applies the terms multiplier again; an invalid `quantityBu` is clamped and later throws `RangeError`, which `classifyToolError` maps to `HARNESS_ERROR`; the delivery-miss penalty is split using `lot.quantity` rather than the sold quantity.
- Modules/files: market-sale-paths, logistics, elevator, markets, tool-codes; `market-sale-paths.ts:614-628`; `logistics.ts:1604-1607, 1755, 1808-1811`; `elevator.ts:1312-1323`.
- Representative findings: `07-valuation-refusal-and-distressed-sale#F07-05` - elevator applies two reputation multipliers to one sale; `#F07-08` - invalid quantity maps to a harness fault; `#F07-07` - partial sale dilutes the delivery-miss penalty.
- Fix sketch: one reputation authority (drop the score at the price stage or remove the terms stage and record the choice); validate quantity at the handler boundary and return `VALIDATION_ERROR`; pass the sold quantity into the penalty split.
- Acceptance: at score 100 elevator cash equals the single-multiplier spot quote for the same lot/grade; `quantityBu: 0` and `0.5` return `VALIDATION_ERROR` with `harness:false` and unchanged state; a half-lot sale deducts the full penalty from the half sold.
- Priority: P1 - systematic cash error on every non-neutral elevator sale.

### K11. Storage risk readouts drift from the sale-gate mycotoxin authority (1M 2L; 3 findings across 1 audit)
- Root cause: three separate mycotoxin/spoilage computations exist: the pre-sale readout shares context but omits the co-storage uplift; the next-day spoilage estimate omits the bin-prep multiplier and Night branch dispatch; the dockage/inspection readout hard-codes 20 C with no catalog profile.
- Modules/files: drying, observe-views-slices; `drying.ts#grainStorageRiskReadout`, `#effectiveGradeForLot`, `#coStoredMycotoxinRisk`, `#grainNightShrinkLoss`, `#mycotoxinRiskContextForLot`; `observe-views-slices.ts:316-329`.
- Representative findings: `05-storage-cold-chain-and-quality-cascade#F1` - pre-sale readout omits co-storage uplift; `#F2` - next-day spoilage omits prep multiplier and branch dispatch; `#F3` - dockage readout uses a third formula.
- Fix sketch: one shared `lotMycotoxinRiskIndex(lot, mates)` used by gate, readout and inspection; reuse `grainNightShrinkLoss` for the one-day estimate with the structure's prep multiplier.
- Acceptance: a clean lot beside a high-risk mate has a readout index equal to the gate's; a neglected storage-sensitive bin's readout matches one Night of Night loss; 16% oats at 30 C with 40 wet hours yields the same index as the gate.
- Priority: P2 - advisory only, but it misleads holding and drying decisions.

### K12. Agent-facing weather gates are regime-blind while settlement is regime-aware (1M; 1 finding across 1 audit)
- Root cause: settlement resolves `weatherForField({ ..., climate: state.climate })`, while agent gates call `dailyWeather(seed, day)` without `applyClimateRegime`, so frost/harvest decisions can disagree with crop-kill settlement under heat or cool regimes.
- Modules/files: weather, agronomy-field-weather, water-operations, crop-operations, crop-completion-harvest, scheduler, observe-views; `weather.ts#applyClimateRegime`; `water-operations.ts:287` `frostHarvestGateForField`.
- Representative findings: `10-weather-compounding-and-seasonal-legacy#F10-03` - gates read regime-blind weather while settlement reads regime-aware weather.
- Fix sketch: route every gate/read through `weatherForStateRead` (or pass `state.climate` into `dailyWeather`), keeping `weatherForField` for the microclimate offset; make `assertFrostHarvestGateParity` compare the regime-aware gate with the regime-aware settlement path.
- Acceptance: neutral regime leaves both paths identical; under a cool regime the gate's `tMinC` equals the settlement basis within the published frost-pocket offset and its allow/refuse decision matches whether the stand freezes.
- Priority: P1 - can kill a stand or cost a harvest window.

### K13. Observation accountability alerts point at dead actions or hide their own withholding (2M; 2 findings across 1 audit)
- Root cause: the forced-liquidation alert advertises `sell_spot` even after bankruptcy blocks mutations, and it covers only crop sales for a NAV-wide gap; delayed observability filters future-expiry alerts without disclosing that alerts were withheld.
- Modules/files: scoring, observe, invoke-guards, observability, prompt; `scoring.ts#forcedWindowDeadline`; `observability.ts#applyObservability`.
- Representative findings: `12-observation-alerts-and-agent-accountability#F12-01` - forced-liquidation alert advertises a blocked tool and covers only crops; `#F12-02` - delayed observability withholds alerts without disclosure.
- Fix sketch: choose the enabling tool by gap contents and termination state (read plus pre-bankruptcy mutations, `actionable:false` once terminated); add withheld alert count and bounded critical ids/enabling tools to the delayed observability notes using `unobservableCriticalAlerts`.
- Acceptance: the imminent alert names a callable tool; once terminated the alert resolves to a registered read and advertises no mutation; at delayed an active critical alert is retained or counted with its enabling tool.
- Priority: P2 - no direct ledger effect, but the last-window accountability surface is broken.

### K14. Residue consequence path is advisory-only or terminal (1M 1L; 2 findings across 1 audit)
- Root cause: `sprayResidueRefusal` documents a uniform outlet refusal but has no caller outside its module; a failed lot residue test is persisted forever with no verified re-sample path, unlike honey which has a clearance path.
- Modules/files: sprayer-hygiene, food-safety; `sprayer-hygiene.ts#sprayResidueRefusal`; `food-safety.ts#lotConsumptionBlock`, `#residueTestOutcome`, `#clearApiaryResidueViolation`.
- Representative findings: `11-recovery-remediation-and-residual-damage#F11-02` - documented spray-residue refusal has no caller; `#F11-03` - failed lot residue test has no verified re-sample path.
- Fix sketch: call `sprayResidueRefusal` from the shared lot gate and register `RESIDUE_REFUSAL` in the domain-rejection set; add a paid verified re-sample with a distinct once key or document a failed test as terminal.
- Acceptance: a contaminated lot is refused at sale and donation with `manage_sprayer clean` as enabling tool and no cash, and sells after the cleanout; a passing re-sample moves the NAV bucket without a second disposal charge and a replay does not re-roll.
- Priority: P2 - food-safety consequence unimplemented, though no current bypass beyond residue.

### K15. `daysSince` does not clamp future-dated or partial care stamps (2L; 2 findings across 2 audits)
- Root cause: a future stamp yields a negative age that disables every threshold penalty, and a partial `(year, day)` pair returns `null`; writers use the clock, so corrupt or restored state is required to reach it.
- Modules/files: care; `care.ts#daysSince`.
- Representative findings: `01-consequence-state-contract#F4` - daysSince does not clamp future/partial stamp; `02-neglect-and-omission-clock#F5` - same defect.
- Fix sketch: `Math.max(0, clockOrdinal - stampOrdinal)`; treat a partial pair as 0 days or reject it at the writer; add an invariant that care stamps never exceed the clock.
- Acceptance: a future stamp is treated as 0 days and the penalty is still evaluated; a normal same-day stamp is unchanged.
- Priority: P2 - requires corrupt or restored state.

### K16. Processor acceptance trusts caller booleans instead of persisted herd truth (2L; 2 findings across 2 audits)
- Root cause: `processorDeliveryAcceptance` takes `clinicalSick`/`quarantined`/`withdrawalActive` as arguments; both current call sites gate first, so this is latent defense-in-depth drift.
- Modules/files: livestock-processing, markets, registry-livestock-depth; `livestock-processing.ts#processorDeliveryAcceptance`.
- Representative findings: `03-chain-reaction-and-cross-entity-propagation#F2` - processor acceptance trusts caller booleans; `04-contagion-biosecurity-and-quarantine#F2` - same helper.
- Fix sketch: require the `LivestockSaleGateResult` (or `HerdState`) and derive the booleans internally; reject when the gate result is absent or `allowed=false`.
- Acceptance: a herd with an active withdrawal is refused with head unchanged; a clean herd is accepted once.
- Priority: P2 - latent; a future caller could bypass the gate.

### K17. Published authorities have no live caller (2L; 2 findings across 2 audits)
- Root cause: `elevatorSettlementWithReputation`/`ticketGradeDiscountCents`/`storageCarryVsSpot`, `buildBriefing` and `validateRegisteredToolReferenceStrict` are exported as settlement or observation authorities but nothing calls them; the safety property rests on the boot assertion instead of the strict validator.
- Modules/files: elevator, observe, enabling-tool-integrity, validity/authority-map.
- Representative findings: `07-valuation-refusal-and-distressed-sale#F07-06` - elevator settlement helpers have no live caller; `12-observation-alerts-and-agent-accountability#F12-03` - two published authorities have no live caller.
- Fix sketch: wire them where intended or mark `@intentional-unwired` with authority-map rationale; wire `validateRegisteredToolReferenceStrict` at the session/observation boundary or delete it and document the boot assertion as the sole authority.
- Acceptance: each cited authority has a live caller and a test; a persisted unregistered reference is flagged `UNKNOWN_TOOL` by the live path, not only by an uncalled helper.
- Priority: P2 - audit-surface credibility, no runtime effect.

### K18. Breakdown downtime is not persisted on `repairTimeDays` (1L; 1 finding across 1 audit)
- Root cause: the breakdown path stamps `readyTick` but not `repairTimeDays`; the replacement-cover quote reads `repairTimeDays` and falls back to 1 day, so cover is quoted for a shorter downtime than the machine actually has.
- Modules/files: machinery-system, shop; `machinery-system.ts:500-517`; `shop.ts:499-536`.
- Representative findings: `09-maintenance-debt-and-capacity-cascade#F09-03` - breakdown downtime not persisted on `repairTimeDays`.
- Fix sketch: set `repairTimeDays` on the breakdown path from the same day count used for `readyTickAfterDays`.
- Acceptance: a tool-booked repair reports the same `repairTimeDays` as its `readyTick` window; a Night breakdown's cover quote matches its real downtime, not one day.
- Priority: P2 - cover fee under-priced.

## Cross-cutting root causes
- Single-authority drift between advisory/readout paths and authoritative gates - K8, K10, K11, K12, K17 (gate vs readout vs published helper).
- Absolute-time stamps missing; bare day-number arithmetic on `(yearIndex, day)` state - K8, K9.
- Caller-supplied values trusted over persisted state - K2, K3, K16.
- Bounded or partial state structures silently disable guards - K6, K7, K15.
- Outlet parity: alternate channels skip the shared gate - K2, K4, K14.
- Consequence computed but only written to a notice, never state - K5 (also K8, K13).

## Backlog overlap hints
- machinery-repair / machinery / shop - likely overlaps CORE_BACKLOG modules: machinery-repair, machinery, machine-capacities.
- markets / logistics / food-safety / lender - market-prices-premiums, storage-logistics, finance.
- livestock care, disease and sale gate - livestock-husbandry, livestock-health.
- waste / compliance / automation - compliance-system, automation.
- drying and storage readouts - drying, storage-logistics.
- weather gates - weather, crop-completion.
- observation, alerts and scoring - observe, scoring.
- notice year defaults in insurance - insurance.

## Context notes
- Richest audits: 07 (8 findings, 1H 5M 2L, explicit counts), 02 (6 findings), then 01 and 04. 07 also has non-sequential ids (F07-08 before F07-07, F07-06 after F07-07) because the file is severity-ranked; ids are stable.
- All findings are source-verified in the current tree. None is runtime-probed: audits 07-12 say so explicitly; 01-06 verify source and, for 04#F3 and 06 boundary behaviour, reason rather than replay.
- 04 invalidated prior F3 (honey) as a finding while 03 keeps it as a Low hardening note - treat it as single-authority fragility, not a live bypass.
- 05#F-01 is partly resolved: the readout now shares the mycotoxin context but still omits the co-storage uplift. 02's carry-over `pausedDays` NaN and 04's partial-cash evasion fine were resolved in current source.
- 01#F5 (missing implementation-map docs `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`) is documentation-only and is repeated as a coverage caveat in 02/03/04; it needs an owner decision, not a code cluster.
- 08/09/10/11/12 state that prior reports were replaced without being carried forward (batch rule): no prior resolution claims there. 07 notes the same for `elevatorSettlementCents`, now `advisory-no-caller` in `validity/authority-map.ts`.
- Severity totals are counted per finding section: 3 High, 22 Medium, 22 Low across 12 audits; no Critical or Info findings were reported.
