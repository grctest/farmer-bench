# Digest C38a - scenario-perspectives
Scope: 11 audits (agent-readiness-v6). Severity totals: C0 H6 M28 L27 I0.
Audits digested: dairy-cull-replacement, dead-stock-disposal, diversified-ancillary-income, drydown-moisture, ecosystem-credit-stacking, elevator-matrix, farm-security, feed-hazard-auditor, feedlot-finishing, flex-crop-share, flower

## Clusters
### K1. Custom-work costs are caller-supplied (H1; 1 finding across 1 audit)
- Root cause: `record_ancillary_income` reads fuel/labor/wear/travel costs from the request and posts them verbatim, so a caller that omits them receives the full capped gross as cash with no cost posted. Rate and units are offer-derived, but cost authority is inverted.
- Modules/files: tools/registry/finance.ts:2755-2760, 2942-3050; engine/ancillary-income.ts#customWorkMarginCents.
- Representative findings: `diversified-ancillary-income#DI-01` - Custom-work costs are caller-supplied
- Fix sketch: derive costs from persisted truth (machine litres for the bound order, operator hours x catalog wage, condition delta, destination distance table) and echo caller costs as ignored.
- Acceptance: custom-work settlement posts nonzero computed fuel/labour/wear/travel debits and net cash = gross - costs; a caller `fuelCents: 0` does not change the posted fuel cost and phase/season caps still truncate gross.
- Priority: P0 - a caller can mint its own margin; economically exploitable.

### K2. Tool schema surface cannot express handler-read args (H2 M1 L1; 4 findings across 2 audits)
- Root cause: Published arg-key tables (`COMMON_TOOL_ARG_KEYS`, `TOOL_ARG_KEYS_BY_NAME`, `VALIDATION_ARG_KEYS`, `REQUIRED_TOOL_ARGS`) are hand-maintained separately from the handlers that read the keys, and the dispatch schema is closed (`additionalProperties: false`), so documented controls are unreachable for native tool-calling providers.
- Modules/files: tools/input-schema-fallbacks.ts; tools/registry.ts#VALIDATION_ARG_KEYS; tools/registry/predation.ts#predationToolEntries; tools/registry/animal-care.ts#animalCareToolEntries; tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS.
- Representative findings: `dead-stock-disposal#F1` - `manage_predation action=dispose` cannot be invoked; `feed-hazard-auditor#FH-1` - provider schema cannot express the advertised feed controls; `dead-stock-disposal#F2` - Husbandry dispose cannot select compost or an explicit renderer; `feed-hazard-auditor#FH-7` - `MANAGE_LIVESTOCK_ACTIONS` omits dispatched actions
- Fix sketch: derive arg keys and action constants from the handler tables (single source); declare `method`/`disposalMethod` and a `LIVESTOCK_HANDLER_ARG_KEYS` map; append missing action strings.
- Acceptance: every key a handler reads appears in `exportToolSchemas()` and survives dispatch; a stray unknown key still returns `VALIDATION_ERROR`.
- Priority: P1 - two High dead capabilities (predation disposal, feed controls).

### K3. Theft deterrence loop is not wired to alarms, probability or site (H1 M2 L1; 4 findings across 1 audit)
- Root cause: `security.alarms` is read only by status views; `theftNight` never reads alarms, never draws against `annualProbability`, and calls `theftDeterrenceFactor` without the site id while controls are summed farm-wide. The persona premise (respond to alarms so losses collapse) is false.
- Modules/files: engine/transfers-night.ts:211; engine/farm-security.ts#theftNight, #theftDeterrenceFactor, #securityAlerts; engine/events.ts ~788-800.
- Representative findings: `farm-security#FS-1` - alarm response has no effect on deterrence or theft loss; `farm-security#FS-3` - theft triggers every year regardless of annual_probability; `farm-security#FS-4` - site scope is read-only, settlement is farm-wide; `farm-security#FS-7` - no power-loss or coverage-gap alert
- Fix sketch: seeded theft roll via `tickProbability`; wire theft events to raise an alarm and investigation to reduce that event's loss (or remove the paid investigation); pass the protected site and filter controls; add a power/coverage alert naming `refuel_generator`/`install_security_control`.
- Acceptance: investigating an alarm raises deterrence or reduces the next loss, and theft frequency matches 0.05/year across seeds; an already-investigated alarm returns `ALREADY_CONTAINED` and charges nothing, and `shockFrequencyMultiplier` still scales probability.
- Priority: P1 - the security enterprise's stated loop does nothing.

### K4. Security controls cannot pay back and leak records (H1 L2; 3 findings across 1 audit)
- Root cause: Theft severity (2,500c) is orders of magnitude below control costs (605,000c for four site controls, 45,000c lock, 62,400c/year patrol) with modest deterrence caps; expired controls are never pruned and same-day patrols re-charge with no new state.
- Modules/files: engine/farm-security.ts#SECURITY_CONTROLS, #theftNight, #runSecurityPatrol.
- Representative findings: `farm-security#FS-2` - security tech tree cannot pay back within 365 days; `farm-security#FS-5` - expired controls permanently consume the record cap; `farm-security#FS-6` - same-day repeat patrols charge repeatedly
- Fix sketch: recalibrate loss magnitude or control costs (or document security as a guardrail), prune expired controls at install, make a patrol idempotent per site/day.
- Acceptance: protected-year losses plus control costs are strictly below unprotected losses; a second same-day patrol costs nothing and reports the existing stamp; an active control is never pruned and the next day's patrol charges again.
- Priority: P1 - owner calibration decision; the advertised investment is dominated.

### K5. Lease installments are missed and renegotiation is unguarded (H1 M2 L3; 6 findings across 1 audit)
- Root cause: `leaseRentNight` posts only when the day is exactly 1 or 215 with no proration or catch-up, and status hides past-due items; renegotiation has no pending or per-year guard, so requests stack and standing/rent can be farmed; secondary identities (length-based renegotiation id, dual notice key, silent `lease_pasture` replacements) drift.
- Modules/files: engine/finance/obligations-night.ts:353; tools/registry/leases.ts:1935; tools/registry/land-auctions.ts:683, 789; engine/lease-engine.ts#decideRentRenegotiationForState.
- Representative findings: `flex-crop-share#FL-1` - a lease created after an installment day never pays that installment; `flex-crop-share#FL-2` - rent renegotiations have no per-lease or per-year guard; `flex-crop-share#FL-5` - payable wall misstates crop-share and flex obligations; `flex-crop-share#FL-4` - notice identity is written twice (also FL-3 length-based id, FL-6 silent discards)
- Fix sketch: prorate or post elapsed installments at signing and report past-due in `get_lease_status`; refuse a request while pending and cap decisions to one per lease per crop year; use a persisted renegotiation sequence; write one notice key; echo replaced `lease_pasture` args.
- Acceptance: a lease created on day 216 owes the remainder of the year and `upcomingRent` shows the missed installment; a second accept in the year returns `ALREADY_DECIDED`; a day-1 lease pays exactly two installments and next year's accept still moves standing once.
- Priority: P1 - occupies a parcel for a year at zero rent; standing can be farmed to cap.

### K6. Disposal remedy and sale-gate paths disagree (M3; 3 findings across 2 audits)
- Root cause: Three surfaces disagree: the sale gate names `manage_livestock depopulate` (unavailable without a reportable standstill and it leaves dead rows), the observation slice names `manage_livestock` which has no dispose action, and predation dispose records a duty but never retires dead individuals so the gate stays closed.
- Modules/files: engine/livestock-sale-gate.ts#livestockSaleEnablingTool, #livestockSaleGate; engine/livestock-reportable.ts#depopulationPlan; engine/livestock-value.ts#removeHeadAndValue; engine/predation.ts#chooseDisposalMethod; engine/observe-views.ts disposal slice; tools/registry/animal-care.ts:755-769.
- Representative findings: `dairy-cull-replacement#F2` - Deadstock rejection names an unusable remedy; `dead-stock-disposal#F3` - Observation disposal slice names a tool that cannot dispose; `dead-stock-disposal#F7` - Predation disposal does not clear the deadstock sale gate
- Fix sketch: one shared `retireDeadIndividuals(herd)` used by both disposal paths (or have the gate consult the disposal clock), and hints that name `husbandry_task task=dispose` or `manage_predation` when a predation herd is registered.
- Acceptance: after either dispose path a sale passes `DEADSTOCK_NOT_SALEABLE` and `enablingToolCoverageReport` resolves every hint; undisposed dead stock still blocks the sale and depopulate without a standstill still returns `VALIDATION_ERROR`.
- Priority: P1 - paying for disposal does not unblock the core sale loop.

### K7. Disposal compounding and Night inspection authorities diverge (M3 L1; 4 findings across 1 audit)
- Root cause: `advanceDisposalCompounding` settles every key after the first charge and computes lateness with `Math.max(...remainingDeaths)`, so compounding is one-shot and old carcasses are treated as new; two live Night passes disagree on dead_stock inclusion/order and both post inspection notices; no read-only preview exposes the sampled duties or expected liability; a stale comment claims a realism gate that no longer exists.
- Modules/files: engine/livestock-husbandry.ts#advanceDisposalCompounding, #staleDisposalClock, #disposalClock; engine/waste-system.ts#advanceWasteNightTick; engine/automation.ts#advanceWasteInspectionNight; engine/finance/lifecycle-night.ts#disposalCompoundingNight.
- Representative findings: `dead-stock-disposal#F4` - Compounding is one-shot per death and measures lateness from the newest carcass; `dead-stock-disposal#F5` - Two live Night inspection authorities disagree on dead stock; `dead-stock-disposal#F6` - No read-only inspection preview (prior DS-04); `dead-stock-disposal#F8` - Stale "realism-gated inside" comment with no gate
- Fix sketch: per-death late-day counter (or key by death + charge day) with lateness from the oldest outstanding death; have both passes consume `staleDisposalClock` and emit one notice/charge authority; add a read-only inspection preview using the same sample helpers/seed; correct the comment.
- Acceptance: one carcass left five days posts growing charges capped at 30,000 with no Night double-post, and a pre-death disposal no longer masks later stock; one uncontained spill yields exactly one inspection notice and one charge; the preview equals the Night outcome for the same seed/day and mutates nothing.
- Priority: P1 - the advertised compounding penalty is unreachable and charges can double.

### K8. Feed-hazard assessment, notice and penalty pipeline leaks (M4 L2; 6 findings across 1 audit)
- Root cause: Hazard reasons are not propagated end-to-end: `feedHazard` matches four literal ingredient names no catalog product carries (damp/spoiled/wet-holding/copper lots are downgraded with no notice), the health penalty runs every phase while mortality and notice are Night-only, high and medium risk clamp to the same factor, `release` leaves a stale `hazardAssay`, `FEED_HAZARD_LOT` has no alert projection, and `mix_tmr` mints a clean tmr-ration from contaminated sources.
- Modules/files: engine/livestock-depth.ts#feedHazardLotNotice, #feedHazard, #feedSafetyAssay; engine/livestock-tick.ts:1414-1465; tools/registry/inputs.ts#mix_tmr; engine/observe-alerts.ts.
- Representative findings: `feed-hazard-auditor#FH-2` - hazard-lot notice suppressed for damp/spoiled/wet-holding/copper lots; `feed-hazard-auditor#FH-3` - TMR mixing launders hazard and quarantine labels; `feed-hazard-auditor#FH-4` - hazard health penalty charged four times a day; `feed-hazard-auditor#F4` - FEED_HAZARD_LOT has no alert projection (open prior; also FH-5, FH-6)
- Fix sketch: build the trigger from assay/wet-holding/spoilage/copper results, carry the worst component assay onto TMR lots, gate the penalty on Night, grade the factor by risk band, clear or re-derive the assay on release, add the alert mapping.
- Acceptance: a damp 20% lot posts one `FEED_HAZARD_LOT` at first Night and loses 2 health points at Night only, and mixing a contaminated lot refuses naming `manage_feed_safety`; clean lots post none and no notice id duplicates.
- Priority: P1 - silent hazard exposure plus a 4x penalty.

### K9. Feed/TMR inventory ledger posts invert or omit physical movements (M2 L1; 3 findings across 1 audit)
- Root cause: Ledger entries are not derived from the physical inventory change: feed-safety dispose debits inventory and credits feed (raising the asset after the lot is gone and improving profit), copper-poisoning head loss removes herd value with no write-off, and TMR ids come from `ledger.postings.length` so rollback/replay can reuse an id.
- Modules/files: tools/livestock/registry-livestock-followups.ts:1338-1372; engine/ledger.ts#CHART_OF_ACCOUNTS (livestockWriteOffEntries); tools/registry/inputs.ts ~1109; core/ids.ts#nextSequenceNumber.
- Representative findings: `feed-hazard-auditor#FH-8` - feed-safety disposal posts an inverted ledger entry; `feed-hazard-auditor#FH-9` - copper-poisoning head loss has no livestock write-off; `feed-hazard-auditor#FH-10` - TMR lot ids derive from the ledger length
- Fix sketch: debit losses/feed and credit inventory; post `livestockWriteOffEntries` for copper removals; allocate TMR ids from a persisted sequence.
- Acceptance: after disposal the inventory account equals the sum of remaining lot values and the feed/loss expense rises by the disposed value, and a copper dose posts one write-off equal to the removed value; cash is unchanged by disposal and a clean dose posts no write-off.
- Priority: P1 - the ledger can show profit from destroying feed and can lose value silently.

### K10. Feedlot ration phase clock and transition penalty (M2 L1; 3 findings across 1 audit)
- Root cause: The cattle phase clock is shared with cow-calf/dairy and treats a 380 kg bought-in feeder at day 180 as `grower` until day 365, so a correct `finisher` declaration is discounted 0.8x for the whole finishing window; the acidosis penalty trusts a caller-declared `transitionDays` with no persisted schedule; a latent feedlot wean-age/weaned-premium entry can price a calf premium on finishing stock.
- Modules/files: engine/livestock-ration.ts#cattlePhaseForAgeDays, #cattlePhaseGainFactor, #rationSwitchPenalty; engine/livestock-husbandry.ts#herdDiscipline; tools/livestock/registry-livestock.ts feed handler; engine/livestock-growth.ts#WEAN_MIN_AGE_DAYS, #weanedHeadPremiumCents.
- Representative findings: `feedlot-finishing#FL-01` - Finishing ration is phase-penalized until day 365; `feedlot-finishing#FL-02` - Ration-switch penalty is suppressed by a caller declaration; `feedlot-finishing#FL-04` - Feedlot still has a wean-age and weaned-premium entry
- Fix sketch: feedlot-specific age basis (days on feed or weight share of market weight) at both call sites; persist transition start/from/to and derive the ramp from elapsed ordinals; zero the weaned premium when `weanedSaleProductId` is null.
- Acceptance: a feedlot placed at 380 kg on a finisher card gains at the ceiling during days 180-360, and a one-call switch without a persisted transition stamps the acidosis window; a cow-calf herd at day 200 still expects `grower`, a genuine seven-day ramp pays no penalty, and sheep weaning still pays the lamb premium.
- Priority: P1 - the finishing enterprise is systematically penalized for correct declarations.

### K11. Agent-facing previews/statuses diverge from settlement (M2 L2; 4 findings across 3 audits)
- Root cause: The same quantity is computed independently on the preview/status surface and the settlement path: the elevator matrix/ranking ignore NPC `bookedUnits` while `schedule_delivery` and the standing slice include them; the matrix preview ticket omits shrink, severe-moisture rejection, mycotoxin cap, inspection reveal and certification premium; `get_storage_status` resolves weather without climate/year; two feed-conversion readouts disagree with the calibrated Night ratio.
- Modules/files: tools/registry/logistics.ts:155-170, 488-500, 870-893, 1353-1385; engine/observe-views.ts:1520-1540; engine/competitor-arena.ts:120-150; tools/registry/observability.ts:261-263; engine/weather.ts:374-395; engine/livestock-growth.ts#feedConversionAtWeight; engine/calibrated-livestock.ts#calibratedFeedConversionRatio.
- Representative findings: `elevator-matrix#E30-R1` - Receiving-capacity truth is split across three public surfaces; `elevator-matrix#E30-R3` - The matrix preview ticket omits several settlement stages; `drydown-moisture#D31-R3` - get_storage_status resolves weather differently from the aeration tool; `feedlot-finishing#FL-03` - Two feed-conversion readouts disagree with the tick
- Fix sketch: one `availableReceivingBu(state, dest, day, year)` helper; build the preview through the settlement ticket builder; use `weatherForRunDay` in `get_storage_status`; report the calibrated FCR or label the weighted value advisory.
- Acceptance: an NPC-full matrix shows no remaining capacity and `schedule_delivery` returns `SLOT_FULL`, and the preview net equals the settled net for a dry clean lot; an empty day reports full capacity, and year-1 normal climate is unchanged.
- Priority: P2 - planning surfaces mislead but the settlement itself is authoritative.

### K12. Ecosystem enrollment guards and evidence year-binding (M2 L2; 4 findings across 1 audit)
- Root cause: The annual enrollment path skips the duplicate/stacking guards the season path enforces, practice evidence is matched by agent/action/target without a year compare, stacking conflicts key only on start year, and cancelling a non-verified record returns OK without changing status.
- Modules/files: tools/registry/advanced-systems.ts#enroll_ecosystem_market; tools/registry/programs.ts:1560-1600, 1691-1780; engine/ecosystem-markets.ts#ecosystemEvidenceValid, #ecosystemStackingConflict, #cancelEcosystemEnrollmentRecord; engine/verification.ts#evaluatePracticeEvidence.
- Representative findings: `ecosystem-credit-stacking#EC-01` - Annual enrollment skips duplicate/stacking guards; `ecosystem-credit-stacking#EC-02` - Practice evidence is not year-bound; `ecosystem-credit-stacking#EC-03` - Stacking conflict keys on start year only; `ecosystem-credit-stacking#EC-04` - Cancelling a non-verified enrollment returns OK but cancels nothing
- Fix sketch: shared `assertEcosystemEnrollmentAllowed` called by both paths before posting; pass the claimed program-year into evidence validation; treat a record as occupying start..end; cancel a non-verified record or return `NOT_CANCELLABLE_AFTER_VERIFICATION`.
- Acceptance: a second annual enrollment for the same program/field/year returns `ALREADY_ENROLLED` with no fee and year-0 evidence cannot verify year 1; a new field or next year still enrolls once, and year-1 evidence verifies year 1 only.
- Priority: P2 - mostly multi-year exposure; fees can still be charged for duplicate records.

### K13. Diversified owner-hour seam and decommission payable (M2; 2 findings across 1 audit)
- Root cause: Agritourism caps its own 8 owner hours but never charges `wellbeing.workedHoursToday`, while ancillary checks a local 12-hour constant instead of `OWNER_OPERATOR_BANDS`/persisted hours, so one day can hold 8+12+field hours unseen. Energy retirement discharges a pooled `accounts_payable` per asset and can remove assets leaving an unattributed decommission shortfall.
- Modules/files: engine/diversified-enterprises.ts:266, 539-551, 1369-1510; tools/registry/perennial-blocks.ts:43-90; tools/registry/finance.ts:167, 2774-2786.
- Representative findings: `diversified-ancillary-income#DI-02` - Owner hours for diversified work bypass the shared wellbeing seam; `diversified-ancillary-income#F18-01` - Energy retirement can leave a decommission shortfall
- Fix sketch: one owner-hour seam for agritourism, ancillary and field work reading persisted hours and the shared band; track decommission payable per asset and refuse retirement unless discharged, or carry the residual as a named payable.
- Acceptance: booking 8 agritourism hours then ancillary work is refused once the shared band is exhausted, and retiring an energy site discharges exactly its booked liability from `accounts_payable`; a fresh day allows the first hours, and insufficient cash refuses retirement keeping the sites.
- Priority: P2 - real but bounded by daily/cash limits.

### K14. Flower enterprise calibration, channel identity and line routing (M3 L3; 6 findings across 1 audit)
- Root cause: Flower economics are provisional estimates, the cooler prerequisite and cost are not surfaced before the first cut, florist channels reuse the elevator counterparty standing, grading throughput is far below channel capacity, non-flower lines accept flower lots and stamp an unusable grade, and there is no separate flower NAV line.
- Modules/files: catalog/data/markets/markets.json:101-130; engine/infrastructure-assets.ts#flowerCoolingGate; engine/buyer-standing.ts#buyerStandingKey; engine/reputation.ts#COUNTERPARTY; engine/postharvest.ts:90-100, 482-485, 577-585; engine/scoring.ts#computeDetailedNav.
- Representative findings: `flower#FL-01` - flower economics are provisional; `flower#FL-02` - cooler is a mandatory fixed cost at the first cut; `flower#FL-04` - florist sales move the elevator counterparty's standing; `flower#FL-06` - a flower lot can be routed through a non-flower line (also FL-05, FL-03)
- Fix sketch: calibrate bunch yield/price/capacity, surface the cooler in the crop guide, add florist contact/counterparty keys, publish the effective bunch/day rate, refuse non-ornamental lines for flower lots, optionally add a NAV sub-bucket.
- Acceptance: a calibrated season lands inside the profitability band and a florist miss changes only florist standing, while `wash_pack` on a bunch lot returns `NON_ORNAMENTAL_LOT`; oilseed sunflower economics are unchanged and grain elevator sales still price from elevator standing.
- Priority: P2 - enterprise is mechanically complete; calibration and identity are the blockers.

### K15. Grain drying/aeration state honesty (M1 L3; 4 findings across 1 audit)
- Root cause: Storage reads and aeration state can disagree with what the engine will do: `dry_batch` commits a partial dry and charge but returns `CAPACITY_EXCEEDED` (ok:false) with idempotency blocking the remainder; a dead `resolveAerationHumidity` still documents "caller humidity wins"; `get_storage_status` resolves weather without climate/year; aeration can re-wet a lot above safe storage without stamping the wet clock.
- Modules/files: tools/registry/storage.ts:1460-1685; runner/dispatcher.ts:1526-1600; engine/harvest-moisture.ts#resolveAerationHumidity; engine/storage-logistics.ts:286-322; tools/registry/observability.ts:261-263; engine/drying.ts:2190-2245; engine/market-system.ts:661-680.
- Representative findings: `drydown-moisture#D31-R1` - Over-capacity dry_batch commits a partial dry and charge under a rejection code; `drydown-moisture#D31-R2` - resolveAerationHumidity has no production caller; `drydown-moisture#D31-R3` - get_storage_status resolves weather differently; `drydown-moisture#D31-R4` - Aeration can re-wet a lot above safe storage without stamping a wet clock
- Fix sketch: return `PARTIAL_FILL` with overflow and `nextArgs` (or refuse before mutation); delete or re-implement the humidity resolver without the caller branch; use `weatherForRunDay`; stamp `wetHoldingLimitHours` when aerated moisture exceeds the profile safe max.
- Acceptance: a 10,000 bu lot with a 2,000 bu window dries 2,000, reports `PARTIAL_FILL` with overflow 8,000 and a follow-up dries the rest with fees summing; 90% RH raising 13% to 16% sets the wet clock and Night prices it; a within-capacity lot returns OK with one fee, and aerating to 12.5% clears the clock with no heating loss.
- Priority: P2 - one Medium state/charge mismatch plus latent pricing gaps.

### K16. Dairy replacement and cull surfaces (L3; 3 findings across 1 audit)
- Root cause: Lactation premium resolves the first dairy herd rather than the receiving/replaced herd, the direct cull outlet has no pre-trade quote matching its settlement, and replacement pressure is advisory with no enabling opportunity or empty-stall cost.
- Modules/files: tools/livestock/registry-livestock.ts#buyLivestock, #cullQuoteForHerd; engine/dairy-operations.ts#dairyReplacementValuation; engine/livestock-breeding.ts#defaultCullPriceCentsPerHead; engine/livestock-genetics.ts#replacementTargetForHerd.
- Representative findings: `dairy-cull-replacement#F1` - Lactation premium prices the first dairy herd, not the receiving herd; `dairy-cull-replacement#F3` - No pre-trade quote for cull_livestock; `dairy-cull-replacement#F4` - Replacement pressure is advisory only
- Fix sketch: resolve `targetHerd` from `replacesHerdId`, then `housingId`, then species; publish a labelled direct-cull quote or route both outlets through one quote; add a replacement opportunity naming `buy_livestock` or price empty-stall time.
- Acceptance: buying into herd B while herd A is dry prices off B and the quote equals settlement per outlet, and a herd below target shows an opportunity with an enabling tool; no dairy herd strips/echoes caller lactation keys and a full herd shows none.
- Priority: P2 - localized valuation and guidance drift.

### K17. Elevator booking identity and penalty mirrors drift (L3; 3 findings across 1 audit)
- Root cause: Booking state has two representations (`state.scheduled` and `farmBookedUnits`) and consumption does not match the intended buyer: `haul_load` takes the first same-day item with enough bushels regardless of crop/destination, hauling and missed windows remove scheduled entries but not the mirror, and the delivery-miss penalty fund is populated and cleared in the same Night pass.
- Modules/files: tools/registry/logistics.ts:1057-1090, 1142-1168, 307-331; engine/market-system.ts:1069-1106, 1117-1119; engine/buyer-standing.ts:132-138.
- Representative findings: `elevator-matrix#E30-R2` - haul_load can consume a booking made for a different buyer; `elevator-matrix#E30-R2b` - farmBookedUnits drifts from the booking authority; `elevator-matrix#E30-R4` - The delivery-miss penalty fund is added and cleared in the same Night pass
- Fix sketch: filter the covering booking by canonical destination/crop; decrement the mirror wherever `scheduled` is consumed or missed (or derive one view); keep the penalty fund until the next sale or delete the field with documented semantics.
- Acceptance: `haul_load` with dest B consumes B's booking, standing available returns to pre-booking after a haul, and the next sale shows the per-bushel penalty exactly once; no booking for B returns `SLOT_REQUIRED` naming B, and an unconsumed booking still reserves its bushels.
- Priority: P2 - observable in results, bounded economic effect.

## Cross-cutting root causes
- Hand-maintained schema/action tables drift from what handlers read - K2 (dead-stock disposal, feed controls, action list).
- Two computations of one number (preview/status vs settlement) - K11, K17, K5 (`upcomingRent`), K15 (storage weather).
- Caller-declared values stand in for persisted engine truth - K1, K10 (`transitionDays`), K15 (dead humidity resolver).
- Disposal bookkeeping is not shared between paths - K6, K7.
- Duplicate Night passes / per-phase leakage - K7, K8.
- Ledger postings are not derived from the physical movement - K9.
- Seam bypass (owner hours, pooled payable) - K13.

## Backlog overlap hints
- livestock-husbandry / livestock-health - K6, K7, K8, K9, K10.
- storage-logistics / grain-drying - K11, K15.
- markets / market-system / buyer-standing - K11, K14, K17.
- land-leasing / land-auctions - K5.
- security - K3, K4.
- ecosystem-markets / conservation-programs - K12.
- finance / ledger - K1, K9, K13.
- flower-enterprise / postharvest - K14.
- dairy-enterprise - K16.

## Context notes
- All 11 audits are source-verified only; runtime behaviour was not re-probed, so runtime outcome claims are unproven and each fix carries its own regression scenario.
- Prior-finding status: resolved - DC-02, DS-01, DS-03, F101-01, feed-hazard F1-F3, farm-security F4, flower AUD-01. Still open/re-reported - DS-04 (`dead-stock-disposal#F6`), V31-01 (`drydown-moisture#D31-R2`), farm-security F1 (`#FS-4`), feed-hazard F4.
- Severity totals include still-open prior findings re-reported in the current files; feed-hazard's own summary counts F4 in its 6 Medium.
- No Critical was established in any audit; `farm-security#FS-2` and `feedlot-finishing#FL-01` are calibration/design defects rather than broken code paths.
- flex-crop-share keeps its re-audit guard in `README.md`, not the findings file; its FL-4 notes prior F1 is not reproduced.
- elevator-matrix `E30-R2` and `E30-R2b` share an id prefix - cite them distinctly.
- flower AUD-02 is half-resolved (heat group/entries exist; the missing NAV line remains `flower#FL-03`).
- diversified's non-finding re-verifies `sell_power_export`/`settle_power_export` as one engine with a once key; do not reopen it.
