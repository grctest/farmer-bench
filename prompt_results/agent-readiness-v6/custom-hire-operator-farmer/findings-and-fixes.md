# Findings and fixes — custom-hire operator audit

> **Audit configuration.** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (fixed settings fallback `'1'`). No tests, full check chain, dispatcher probe or live model provider were run. Findings are **source-verified** unless labelled otherwise; no runtime success is claimed.

Severity: **Critical** = core-loop blocker, state corruption, harness crash or money mint · **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap · **Medium** = partial mechanic, hidden state or material agent friction · **Low** = localized schema/document/helper drift.

## Summary

| Severity | Ids | Count |
| --- | --- | --- |
| Critical | CH-01, CH-02 | 2 |
| High | CH-03, CH-04, CH-05, CH-06 | 4 |
| Medium | CH-07, CH-08, CH-09, CH-10, CH-11, CH-12 | 6 |
| Low | CH-14 (F26-02), CH-15 | 2 |

---

## Resolved since prior audit (source-verified)

These were open or worded differently in the prior report / prompt implementation notes and are re-derived from current source.

1. **F26-01 (High) — resolved as stated.** The prior defect was that `customJobFieldEffect` replaced the ordered operation with `till`. Current `src/farmbench/engine/custom-job-market.ts#FIELD_SERVICE_CONTRACTOR` (lines 99–103) maps `custom_harvest → combine_harvest`, `custom_tillage → till`, `custom_spraying → spraying`. The ordered operation is preserved. Caveat: the helper is still unreachable because of the field-binding defect (CH-01), and `harvest`/`spray` still have no `applyFieldOperationCompletion` effect; those are tracked separately.
2. **Prior CH-13 (Low) — resolved.** `COLD_WEAR_MULTIPLIER` (`engine/machinery.ts#COLD_WEAR_MULTIPLIER`, line 167) now has three live consumers: `engine/machinery-system.ts#createMachinerySystem` (line 439), `tools/registry/inputs.ts` (line 997), `tools/livestock/registry-livestock.ts` (line 1840). Not a dead export any more.
3. **F26-02 (Low) — still open; tracked as CH-14.** No per-tool hand-written schema or `TOOL_ARG_KEYS_BY_NAME` entry for quote/accept. Re-derived, not assumed.

---

## Critical

### CH-01 — `accept_custom_job` pays without reachable delivery (core-loop blocker)

- **Evidence:** source-verified. `custom-job-market.ts#acceptCustomJob` (325–543) posts revenue at lines 428–457 and persists the accepted id; the only production-order branch is `customJobFieldEffect` (133–198), which is gated on `completedCleanly`. It binds a field with `candidate.id === offer.clientId || candidate.parcelId === offer.clientId` (145–148) while every `CustomJobOffer.clientId` is `neighbour:<id>` (`publishedCustomJobOffers`, 226 and 259). The opening field is `F-001` / parcel `home_place_40` (`catalog/data/parcels.json` line 8; `scenario.ts` 540+). No field can match, so `workOrderId` is always `null`, no `contractor_booking` is appended, `bookContractor` is discarded (154–161), and no fuel/wear/labour/contractor cost is posted. Even if a field matched, `contractorBookingWorkOrder` (coop-system.ts 854–894) maps `combine_harvest → harvest`, `spraying → spray`, and `applyFieldOperationCompletion` (crop-operations.ts 1656–1665) returns unchanged state for those operations. Lateness comes solely from caller `daysLate`; `offer.deadlineDay` is never read (only written at custom-job-market.ts 232 and 265).
- **Exact fix:** In `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect`, stop deriving the client field from `offer.clientId`. Add an explicit published `fieldId` to `CustomJobOffer` (authored by the neighbour offer or a posted custom-work offer) and bind on `candidate.id === offer.fieldId`; refuse with a specific code (e.g. `NO_TARGET_FIELD`) when absent. Route `combine_harvest`/`spraying` through the same real completion helpers the buy-side `hire_contractor` uses (`applyCropWorkOrderCompletion` / `applySprayWorkOrder` in `tools/registry/machinery/hire-contractor.ts`), not `applyFieldOperationCompletion`. Persist the resulting `contractor_booking` item into `state.scheduled` with the run seed (not `'farmbench'` at line 155) and a `bookedCrewDaysForWeek` callback, and post the crew cost once. Do not settle revenue unless the work order exists or a documented recorded-only path is taken.
- **Positive regression:** Accept a clean neighbour `custom_harvest` offer naming a real, mature field; assert a `contractor_booking` scheduled item and a completed work order exist, the field stand/lot changed, crew cash was posted once, and `custom_work` income reconciles with the delivered work.
- **Negative regression:** Accept the same offer twice (`ALREADY_ACCEPTED`), accept one with no target field (`NO_TARGET_FIELD`, no cash movement), and accept one where the contractor pool is exhausted (`CONTRACTOR_UNAVAILABLE`, no work order, no cash movement).

### CH-02 — Self-authored offers plus two independent cap ledgers permit money minting (Critical)

- **Evidence:** source-verified. `tools/registry/finance.ts#post_custom_offer` (2705–2753) appends arbitrarily many `custom_offer:` rows with caller-chosen rate/units and no count cap. `acceptCustomJob` enforces its season cap against `jobs.settled` (`revenueCents` sum, custom-job-market.ts 388–411) and applies `cappedAncillaryIncomeCents` **per call** (407) with no phase accumulator. `record_ancillary_income` enforces its season cap against `extendedSystems.ancillary.incomeCents` (finance.ts registry 2998–3025). The two ledgers are independent, so each can reach 4,000,000¢, and many accepts in one phase each receive a fresh phase cap.
- **Exact fix:** Make `seasonAncillaryRemainingCents` read one authority: have `acceptCustomJob` read and write `extendedSystems.ancillary.incomeCents`/`recordedThisPhaseCents`/`capPhase`/`capDay` exactly as `record_ancillary_income` does (or factor both through a single `recordAncillaryIncome(state, ...)` helper in `engine/ancillary-income.ts`). Replace the per-call `cappedAncillaryIncomeCents` with the cumulative `remainingCap` computation. Cap the number of `custom_offer:` rows per year (e.g. `MAX_CUSTOM_OFFERS_PER_YEAR`) and require either a real neighbour id or a work-order target, so an agent cannot author its own demand.
- **Positive regression:** Accept two offers in one phase; assert the second is truncated by `remainingPhaseCapCents` and that both paths draw from the same `seasonIncomeCents`. Repeat across phases/days and assert the season total never exceeds 4,000,000¢.
- **Negative regression:** Post 100 self-authored offers and attempt to settle all; assert the offer-count cap rejects the surplus, total ancillary cash across both tools stays ≤ 4,000,000¢, and a mocked caller-supplied rate/units cannot raise the cap.

---

## High

### CH-03 — Late/failed accepted job debits its liability from cash twice

- **Evidence:** source-verified. `acceptCustomJob` computes `net = max(0, revenue − liability)` (custom-job-market.ts 420) and then posts both `cash debit net / custom_work credit net` and `losses debit liability / cash credit liability` (428–457). Cash delta = `revenue − 2×liability`. The worked 2-day-late 20,000¢ job in the evening yields −4,500¢ instead of 0. `record_ancillary_income` subtracts liability once inside `net = margin − liability` (finance.ts registry 3055) and posts a single cash leg.
- **Exact fix:** In `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`, post liability once. Either (a) keep `net = revenue − liability` and drop the second `losses`/`cash` entry pair (so the loss is embedded in reduced net revenue), or (b) post gross revenue to cash and a single `losses`/`cash` liability leg, mirroring the record path. Choose (a) for parity with today's `net` semantics and assert `cash delta = revenue − liability`.
- **Positive regression:** A clean accept of 4,500¢ posts cash +4,500; a 2-day-late accept of the same job posts cash 0 and a `losses` debit of 4,500, with a balanced ledger.
- **Negative regression:** A failed job with `liability > revenue` clamps to `revenue`, never drives cash negative from the liability leg alone, and a duplicate accept cannot post a second liability.

### CH-04 — Late/failed jobs double-apply standing, bypass the published hit, and zero-revenue accepts farm reputation

- **Evidence:** source-verified. `customJobStanding` (custom-job-market.ts 106–130) posts `delta = −max(1, hit)` through `postCustomWorkStanding` (community.ts 749–765, which writes reputation at `neighbour:<id>` and neighbour standing) and then, for a failure, `applyCustomWorkStandingHit` (finance.ts 202–220) posts the same `−hit` to contractor reputation and neighbour standing again. The published `ancillary-income.ts#customWorkStandingHit` (failure 30, late `min(25,5×days)`) is never called; the accept path uses `Math.max(1, round(daysLate + (completed?0:2)))` (422). The zero-entry branch (458–493) still calls standing while posting no money, and `recordCustomWorkSale(state, 0)` adds +1 to contractor, so repeated distinct offers can push contractor score to 100 and buy-side capacity to 1.2× (`contractorAllocationFactor`, contractor-capacity.ts 522–527).
- **Exact fix:** In `custom-job-market.ts#customJobStanding`, call the published `customWorkStandingHit(daysLate, completed)` once, and route it exclusively through `applyCustomWorkStandingHit` (which already writes contractor reputation and canonical neighbour standing). Remove the duplicate `postCustomWorkStanding` call for the negative case; for a clean job keep `postCustomWorkStanding(+1)` plus at most one `recordCustomWorkSale` credit. In the zero-revenue/zero-liability branch (458–493), either skip reputation entirely or require a real delivered work order before crediting standing.
- **Positive regression:** One late job docks contractor reputation and neighbour standing by exactly the published hit once; one clean job credits them once; `get_reputation contractor` and `get_community` agree on the magnitude.
- **Negative regression:** Ten zero-revenue posted-offer accepts leave contractor score unchanged and buy-side capacity at the neutral 1.0 factor; a failed job never docks a neighbour twice.

### CH-05 — Contractor capacity not persisted on immediate hire; fixed seed in the custom-job capacity quote

- **Evidence:** source-verified. `hire-contractor.ts#bookedCrewDaysForWeek` (113–140) counts only `contractor_booking` scheduled items. The immediate branch (714–725) consults `bookContractor` but appends no such item and completes immediately, so each immediate hire sees the pristine pool. `customJobFieldEffect` calls `bookContractor`/`contractorWeekQuote` with the literal seed `'farmbench'` (custom-job-market.ts 155, 192) rather than the run seed, so its capacity view can disagree with `get_contractor_market`.
- **Exact fix:** In `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`, persist a consumed-crew-days marker for immediate hires (e.g. a `contractor_crew_used:<year>:<week>:<service>` funds entry with the crew-day count) and include it in `bookedCrewDaysForWeek`. Thread the run `seed` into `acceptCustomJob` (new option) and pass it to `customJobFieldEffect` → `bookContractor`/`contractorWeekQuote`, replacing the hardcoded `'farmbench'`. Add the same consumed marker when the custom-job field effect books capacity.
- **Positive regression:** Two immediate combines in one week: the second sees reduced `availableCrewDays` and can return `CONTRACTOR_UNAVAILABLE` with a correct `nextAvailableWeek`; `get_contractor_market` and the accept path quote the same pool for a given seed.
- **Negative regression:** A caller offering a higher `rateCentsPerAcre` cannot create crew-days; a cancelled immediate marker cannot double-count; a cross-year booking does not suppress this year's capacity.

### CH-06 — Static one-shot neighbour supply, rolling unenforced deadlines, no second cycle

- **Evidence:** source-verified. `publishedCustomJobOffers` (218–272) emits exactly one offer per `farm`/`coop` neighbour (three at opening, from `neighbours.json`). `offerId` embeds the service and neighbour id, so the same id is stable, and `acceptedOfferIds` makes it one-shot. `deadlineDay = min(365, day + 7 + index % 5)` is recomputed from the current clock on each read and is never consumed by `acceptCustomJob`; no alert or scheduled item derives from it. No Night/system process republishes neighbour offers.
- **Exact fix:** In `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers`, derive offers from a deterministic per-year/per-week seeded schedule (e.g. `custom_offer:<year>:<week>:<neighbour>` with a stable id), and fix `deadlineDay`/`deadlineYearIndex` at offer creation (persist on the seam) rather than recomputing from the clock. In `acceptCustomJob`, compute `daysLate` from `state.clock` vs the persisted deadline when the caller does not supply it (caller `daysLate` becomes an override, not the authority). Add a Night pass (or extend `labor-system.ts#runNightDomainPasses`) that republishes due offers and emits deadlines into observation.
- **Positive regression:** A second cycle of neighbour offers appears in a later week; accepting after the persisted deadline applies liability without a caller `daysLate`; a deadline alert appears in observation with an `enablingTool`.
- **Negative regression:** An accepted id cannot reappear as a new offer in the same year; a caller-supplied `daysLate = 0` cannot erase a real lateness; a past-deadline offer not accepted does not silently roll forward forever.

---

## Medium

### CH-07 — Standing reported but not priced into custom-work rates or terms

- **Evidence:** source-verified. `quoteCustomJob` returns `buyerStanding` (custom-job-market.ts 303) for display, but `publishedCustomJobOffers` uses the fixed `4,000 + (index % 4) × 500` rate (229). A `grep` over `src/farmbench/**` shows no `reputationPriceMultiplier`/`communityStandingMultiplier` caller in the custom-job path; those helpers are only used by buyer-standing, elevator, credit and spray-pricing paths.
- **Exact fix:** In `publishedCustomJobOffers`, fold both `getBuyerStanding(state, COUNTERPARTY.contractor)` via `reputationPriceMultiplier` and the neighbour's standing via `communityStandingMultiplier` into `rateCents`/`units`/terms (caller never supplies them), and report the applied factor in `quoteCustomJob`. Keep one authority so quote and acceptance cannot disagree.
- **Positive regression:** A high contractor score and high neighbour standing produce a higher published rate/looser terms in both quote and accepted settlement; a low score produces a lower rate.
- **Negative regression:** A caller cannot pass a rate or multiplier that bypasses the standing-derived price; neutral standing (50) yields exactly the published base rate.

### CH-08 — Owner-hour budgets are per-call only and the record path skips the check

- **Evidence:** source-verified. `customJobOwnerHours` (custom-job-market.ts 205–211) and `CUSTOM_JOB_OWNER_HOURS_AVAILABLE = 12` are applied per accept (375–387); nothing reserves hours across calls, the scheduler or wellbeing. `record_ancillary_income` checks the owner-hour conflict only when `ownerHours` is supplied or `offFarmHours > 0` (finance.ts registry 2902–2911), so a custom-work call that omits them bypasses the 12-hour gate.
- **Exact fix:** In `record_ancillary_income`, derive `ownerHours` unconditionally from persisted `units × hoursPerUnit` (via `customJobOwnerHours`/`offFarmWageCents`) and remove the conditional at line 2903. Add a per-day owner-hour ledger in `extendedSystems.ancillary` (or reuse `wellbeing.workedHoursToday`/`scheduler/capacity.ts#ownerHoursForState`) that both custom-work paths increment and check, so multiple accepts/jobs in a day share the 12-hour budget.
- **Positive regression:** Two jobs whose combined owner hours exceed 12 are refused with `CAPACITY_EXCEEDED` on the second; `ownerHoursStatusForState` reflects the reserved hours.
- **Negative regression:** Omitting `ownerHours` and `offFarmHours` still runs the conflict check; a caller-supplied `ownerHours = 0` cannot bypass the derived minimum.

### CH-09 — Two divergent custom-work settlement paths

- **Evidence:** source-verified. `accept_custom_job` and `record_ancillary_income` differ on: work evidence (none vs completed harvest order), direct costs (none vs caller-declared), phase cap (per call vs cumulative), season cap (separate ledgers), standing target (`neighbour:<id>`+contractor vs `clientId` reputation only), liability cash legs (two vs one) and success payload (`cappedCents` present only when entries exist).
- **Exact fix:** Factor a single settlement helper in `engine/ancillary-income.ts` (e.g. `settleAncillaryCustomWork(state, publishedTerms, options, clock)`) that owns cap accumulation, cost posting, liability and standing, and have both tool handlers call it. Keep only the evidence gate different (neighbour offers may use a published work order; posted offers require a completed harvest order) and disclose that difference in both descriptions.
- **Positive regression:** The same published job, the same day, and the same caller marks produce identical cash, `cappedCents`, ledger accounts and standing deltas through both tools.
- **Negative regression:** A capped or loss-making job still posts the real cash movement and returns `OK` in both paths; neither path can double-post or mint.

### CH-10 — Custom-work licence is self-grantable for free

- **Evidence:** source-verified. `post_custom_offer` appends `custom_work_licence` to `programsState.applications` when `licenceGranted === true` (finance.ts registry 2735–2740), with no fee, certification or timing gate. `acceptCustomJob` then treats the licence as present (custom-job-market.ts 350–359).
- **Exact fix:** Remove `licenceGranted` from `post_custom_offer`. Grant `custom_work_licence` only through a priced, gated path (a certification application/tool with a fee and eligibility), and have `acceptCustomJob` check the persisted certification seam rather than a free application string.
- **Positive regression:** An agent that completes the priced certification can accept a licence-required offer; one that cannot gets `LICENCE_REQUIRED` with an `enablingTool`.
- **Negative regression:** `post_custom_offer {licenceGranted:true}` no longer creates the licence; accepting a licence-required offer without the certification posts nothing and returns a specific refusal.

### CH-11 — Observation omits neighbour offers and accepted jobs; cap slice reads the other seam

- **Evidence:** source-verified. `observe-views.ts#...` (1833–1854) builds `customHire.offers` from `publishedCustomWorkOffers` (posted offers only), with `enablingTool: 'record_ancillary_income'`, and `capCents` from `extendedSystems.ancillary`. It never reads `publishedCustomJobOffers` or `customJobMarket.acceptedOfferIds`/`settled`. The `custom_work` profit lever points to `record_ancillary_income` (profit-opportunities.ts 306–310), not the neighbour-job sell path.
- **Exact fix:** Extend the `customHire` slice in `src/farmbench/engine/observe-views.ts` to include neighbour offers from `publishedCustomJobOffers(state)` with `enablingTool: 'quote_custom_job'`/`'accept_custom_job'`, their persisted `deadlineDay`, owner hours and `accepted` flag, plus the `customJobMarket` settled rows and its remaining cap. Make `capCents` report both ledgers once CH-02 unifies them, and update the `custom_work` lever to point at `accept_custom_job` for neighbour-authored work.
- **Positive regression:** The morning observation lists an unaccepted neighbour offer with its deadline and enabling tool, and after acceptance shows the job as accepted with its settlement.
- **Negative regression:** No phantom enabling tool is emitted (validated by `noticeEnablingTool`), and an accepted offer cannot still be advertised as available.

### CH-12 — Free shop upgrade, missing `hours` schema key, shop repair does not capture paused orders

- **Evidence:** source-verified. `shop.ts#upgradeShopBayHours` (138–155) returns `costCents: 0`; `manage_shop` reads `input['hours']` (tools/registry/shop.ts 103) but `hours` is absent from `fallbackArgKeysFor('manage_shop')` (it sits only in `ENV_READINESS_HANDLER_ARG_KEYS`, not `COMMON_TOOL_ARG_KEYS`). `openRepairJob` (shop.ts 308–423) sets `outOfService`/`readyTick` but not `repairResumeWorkOrderIds`, unlike the direct `repair_machine` path whose paused ids are resumed by `machinery-system.ts#completeReadyRepairs` (1049–1103).
- **Exact fix:** Price `upgradeShopBayHours` through the ledger (add a `structures`/`repairs` debit and cash credit, with a published cost per added bay hour). Add `hours` (and its alias `bay_hours`) to `TOOL_ARG_KEYS_BY_NAME['manage_shop']` in `input-schema-fallbacks.ts`. In `openRepairJob`, persist `repairResumeWorkOrderIds = pausedWorkOrderIdsForMachine(state, machineId)` on the machine so `completeReadyRepairs` resumes them at the ready tick.
- **Positive regression:** A paid upgrade increases bay hours and posts a balanced entry; a schema-driven caller can express `hours`; a shop repair of a machine holding a paused order resumes it at Night.
- **Negative regression:** An upgrade without cash is refused; a stale/empty resume list cannot resume orders the new job never paused; `hours` above `MAX_SHOP_BAY_HOURS` is refused.

---

## Low

### CH-14 (F26-02) — quote/accept have no per-tool schema or fallback entry

- **Evidence:** source-verified. `grep` over `input-schema-fallbacks.ts` finds no `quote_custom_job`/`accept_custom_job` key in `TOOL_ARG_KEYS_BY_NAME`; `fallbackArgKeysFor` (1401–1420) falls back to `['action']` plus `COMMON_TOOL_ARG_KEYS`, which happens to supply `offerId`/`daysLate`/`completed` (via `V6_HANDLER_ARG_KEYS`, 1129+) but not `hours` (read by the accept handler at market-channels.ts 1416). The provider schema is therefore broader than the handler needs and omits one key the handler reads.
- **Exact fix:** Add explicit `TOOL_ARG_KEYS_BY_NAME['quote_custom_job'] = ['offerId','offer_id','id']` and `TOOL_ARG_KEYS_BY_NAME['accept_custom_job'] = ['offerId','offer_id','id','hours','completed','daysLate']`, plus a hand-written closed `inputSchema` (or `withRequiredArgs` alternatives) so the provider surface is exact. Remove unused keys from the generated view.
- **Positive regression:** A provider call with `offerId`, `hours`, `completed`, `daysLate` validates and reaches the handler; `tool-schema-parity` passes for both tools.
- **Negative regression:** An unknown argument is rejected by AJV with a named path; omitting `hours` still runs the unconditional owner-hour derivation.

### CH-15 — `nextAvailableWeek` semantics and missing `cappedCents` on zero-posting accept

- **Evidence:** source-verified. `machinery.ts#contractorMarketView` (490–494) sets `nextAvailableWeek` to the first week with `availableCrewDays >= 1`, i.e. room for at least one crew-day, not room for a requested crew size or every service. `acceptCustomJob`'s zero-entry return (458–493) includes `grossCents`, `liabilityCents`, `netCents` but omits `cappedCents`, unlike the normal return (532).
- **Exact fix:** In `contractorMarketView`, document the field as `firstWeekWithAnyCrewDay` and add an optional `crewDays` argument that uses `contractorAvailableCrewDays` for the requested size. In `custom-job-market.ts#acceptCustomJob`, add `cappedCents: grossCents - capped.incomeCents` to the zero-entry data object.
- **Positive regression:** `get_contractor_market` answers the requested crew size, and both accept returns disclose `cappedCents`.
- **Negative regression:** A week with 1 free crew-day is not advertised as available for a 6-crew-day job; a zero-posting accept never misreports a cap of zero.

---

## Verification note

All fixes above are **source-derived proposals**; none was applied and no test was run. Runtime success, terminal profitability and a fixed-seed dispatcher path remain **not verified** by this audit.
