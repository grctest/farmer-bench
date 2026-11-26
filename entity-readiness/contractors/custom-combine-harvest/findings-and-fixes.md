# Findings and fixes — custom combine harvest

Ranked source-first from current `src/`; no runtime dispatcher probe was executed, so no finding claims runtime success. Evidence class for every finding below is **source-verified** unless noted. Fixed audit parameters (not executed): seed `1`, ruleset `standard`, standard opening scenario, 365-day / 1460-tick horizon.

## Severity counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 2 | CCH-01, CCH-02 |
| High | 3 | CCH-03, CCH-04, CCH-05 |
| Medium | 5 | CCH-06, CCH-07, CCH-08, CCH-09, CCH-10 |
| Low | 3 | CCH-11, CCH-12, CCH-13 |

Severity rule applied: Critical = core-loop blocker, state corruption, harness crash or money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

---

## CCH-01 — Critical: a booked future `combine_harvest` window charges full cost but harvests nothing

**Finding.** The advertised path that uses the 9-week scan (`hire_contractor` with `startDay`/`bookOnly`) persists a `contractor_booking` scheduled item. At Night, `settleDueContractorBookings` charges the full `amountCents` to `contractor_expense`/cash, removes the item and emits `CONTRACTOR_BOOKING_SETTLED`, but `contractorBookingWorkOrder` maps every non-spray/plant/till service — including `combine_harvest` — to `haul`, and `contractorBookingFieldEffect` has no `haul` branch and returns state unchanged. No maturity check, no `WO-CONTRACTOR-HARVEST`, no stand clearing, no grain lot, no reputation +2. This is the exact "pay 3500¢–8750¢/acre and get only a notice while the standing crop remains unharvested" defect, and the notice mislabels it as settled.

**Source.** `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder:287-295`, `#contractorBookingFieldEffect:321-399` (fall-through `:398`), `#settleDueContractorBookings:479-512`; live Night caller `src/farmbench/engine/labor-system.ts#runNightDomainPasses:606`; contrast immediate path `src/farmbench/tools/registry/machinery.ts:1239-1278`.

**Fix.** In `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder`, add a `combine_harvest → 'harvest'` case; in `#contractorBookingFieldEffect`, add a harvest branch that requires `field.cropStand?.stage === 'mature'`, builds effectData `{ kind: 'harvest_crop', cropId: field.cropStand.cropId }`, and calls `applyCropWorkOrderCompletion(state, order, input.crops ?? crops, clock, ..., seed)`; on a non-mature stand, defer the booking and emit a `CONTRACTOR_CROP_NOT_MATURE` notice naming `hire_contractor`/`advance_one_day` instead of charging; only post `contractor_expense`/cash (`:480-492`) when the field effect succeeded. Also apply `adjustReputation(..., COUNTERPARTY.contractor, +2, 'contractor job honoured')` once on successful settlement (see CCH-07).

**Positive regression scenario.** Book `combine_harvest` with `startDay` on a field whose stand is `mature`, advance to the due Night, assert the stand is cleared, one graded inventory lot exists, `harvestLog` grew, `contractor_expense` debited exactly once, and contractor reputation rose by 2.

**Negative regression scenario.** Book the same service on a field with a non-mature stand; on the due Night assert no expense posting occurs, the booking is deferred with a specific maturity notice naming the enabling tool, and the standing crop is unchanged.

---

## CCH-02 — Critical: fractional `acres` is accepted and produces a fractional ledger amount (harness fault)

**Finding.** `hire_contractor` validates `acres` as `typeof number > 0 <= field.acres` but never as a safe integer (`:1003`, also `:1001-1009`). Both paths compute `costCents = ratePerAcre * acres` (`:1130`, `:1213`). `postLedgerEntry` requires a positive safe integer (`ledger.ts#validateEntries:402-405`), so an immediate call throws `TypeError`, which the dispatcher classifies as `HARNESS_ERROR` rather than a validation rejection. A future booking persists fractional `amountCents` in `state.scheduled`; `assertScheduledItems` skips non-`input_delivery` items (`invariants-extra.ts:613-641`), so the fault is deferred to the Night `postLedgerEntry` inside `runTick` — a mid-tick harness crash that can terminate a run.

**Source.** `src/farmbench/tools/registry/machinery.ts:1001-1009`, `:1130`, `:1213`; `src/farmbench/engine/ledger.ts#postLedgerEntry:132-190`, `#validateEntries:389-408`; `src/farmbench/engine/coop-system.ts:488`; `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems:613-641`; `src/farmbench/engine/tick.ts:102-104`.

**Fix.** At `machinery.ts:1003` add `|| !Number.isSafeInteger(acres)` to the rejection so the handler returns `VALIDATION_ERROR` with `{field:'acres'}`. Add the same guard in the legacy branch (`:905-910`). In `invariants-extra.ts#assertScheduledItems`, validate `kind === 'contractor_booking'` items too: `amountCents` positive safe integer, `quantity` (crew-days) positive safe integer, `productId` in the published service set, `supplierId` matching an existing field. Keep the ledger integer check as the final backstop.

**Positive regression scenario.** `hire_contractor` with `acres: 40` and a mature 40-acre field posts an integer `contractor_expense` and completes normally at both tool boundary and Night.

**Negative regression scenario.** `hire_contractor` with `acres: 40.5` returns `VALIDATION_ERROR`/`rejected` with no state change; a hand-crafted scheduled contractor item with fractional `amountCents` is rejected by `assertStateInvariants` before any Night posting, with no harness error.

---

## CCH-03 — High: charged per-acre is 10× below the published 3500¢ base/rate curve

**Finding.** `contractorRate` (and `get_contractor_rate`) returns cents per acre from `base × (1 + 1.5·booked²)` capped at `base × 2.5` — 3500–8750¢ for `combine_harvest`. But both hire branches set `ratePerAcre = Math.ceil(rateCents / 10)` (`:1111`, `:1212`) and charge `ratePerAcre × acres`. At an empty week the farm pays 350¢/acre, not 3500¢/acre; an advisory `get_contractor_rate` read returns the undivided figure, so readouts and settlements disagree by 10×. The prompt's quoted-per-acre literal is `ceil(rateCents/10)`, but the economic claim is a 3500¢/acre base, so the cost basis is materially misleading and understates harvest cost — relevant to any fixed-seed profitability conclusion.

**Source.** `src/farmbench/engine/commercial-helpers.ts#contractorRate:8-18`; `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS:27`, `#CONTRACTOR_RATE_CEILING_MULTIPLE:68`, `#contractorQuotedRateCents:153-158`; `src/farmbench/tools/registry/machinery.ts:1111-1114`, `:1212-1213`; `src/farmbench/tools/registry/markets.ts:198-214`.

**Fix.** Decide one published unit. Recommended: treat `rateCents` as cents per acre and charge `costCents = rateCents × acres` with `quotedRatePerAcre = rateCents` (remove the `/10` at `machinery.ts:1111` and `:1212`), updating any committed quote artifact. If the `/10` is intentional, rename the constant to `BASE_RATE_CENTS_PER_TEN_ACRES`, make `get_contractor_rate` return the same divided figure, and correct the docs; do not leave both bases live. Keep the offered-rate floor and ceiling intact.

**Positive regression scenario.** At an empty week (`remainingCapacityPct = 100`), hiring 40 acres posts exactly `3500 × 40 = 140,000` cents (or the consistently documented divided unit) and `get_contractor_rate` returns the same per-acre figure used by settlement.

**Negative regression scenario.** An offered rate below the published quote is rejected with the same code, and a rate at the ceiling cannot be undercut by a different unit conversion in the handler; assert quote/readout/settlement agree.

---

## CCH-04 — High: non-mature immediate hire is silently charged instead of refused

**Finding.** The immediate branch applies a real harvest only when `field.cropStand.stage === 'mature'` (`machinery.ts:1239-1243`); otherwise it still posts the full charge, appends a `status: 'complete'` work order, awards +2 reputation and returns `effect: 'recorded'` with no enabling tool or notice. The engine's own maturity gate (`crop-completion.ts:788-792`) is bypassed because the completion call is skipped. An agent can pay for a green stand and receive no crop with no actionable next step.

**Source.** `src/farmbench/tools/registry/machinery.ts:1239-1243`, `:1280`, `:1317-1329`, `:1370-1406`, `:1415`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:788-792`, `:1397-1409`.

**Fix.** In `machinery.ts`, before charging, if `operation === 'harvest'` and the stand is missing or not `mature`, return a specific rejection (e.g. `CROP_NOT_MATURE`) with data `{ fieldId, stage, enablingTool: 'advance_one_day' /* or wait */, nextCheckDay }` and no ledger/work-order/reputation mutation. Alternatively, call `applyCropWorkOrderCompletion` unconditionally for `harvest_crop` and let its `TypeError` map to a stable validation code via `classifyToolError`, but prefer the explicit non-destructive guard. Add a matching notice through `observe-alerts.ts#noticeEnablingTool` so the observation names the gate.

**Positive regression scenario.** A mature stand hired immediately is harvested and charged once.

**Negative regression scenario.** A vegetative/pod-fill stand hired immediately returns `CROP_NOT_MATURE` with an enabling tool, cash and ledger unchanged, and no work order or reputation gain.

---

## CCH-05 — High: caller-controlled `acres` can under-price a whole-field harvest

**Finding.** `hire_contractor` accepts an optional `acres` ≤ `field.acres` (`:1002-1009`), uses it for cost and crew-days (`:1130`, `:1193`, `:1213`), but the synthetic `WO-CONTRACTOR-HARVEST` uses `field.acres` (`:1250`) and `applyCropWorkOrderCompletion` settles the whole field (`crop-completion.ts:1370-1372`). Booking 1 acre on a 100-acre mature field therefore harvests 100 acres for 1 acre of cost. This is caller-controlled economics on a real production outcome.

**Source.** `src/farmbench/tools/registry/machinery.ts:1001-1009`, `:1130`, `:1193`, `:1213`, `:1250`; `src/farmbench/engine/crop-completion.ts:1364-1375`; `src/farmbench/engine/contractor-capacity.ts#bookContractor:265-299`.

**Fix.** Make the settled acreage authoritative from the field: use `field.acres` for both the charge and the work order, or reject `acres !== field.acres` with `VALIDATION_ERROR` when the service will perform a whole-field harvest. If partial-acre service is intended, pass the caller `acres` into effectData and have `applyCropWorkOrderCompletion` apply a proportional field effect rather than clearing the whole stand.

**Positive regression scenario.** Hiring `combine_harvest` on a 40-acre field with `acres: 40` charges 40 acres and harvests 40 acres.

**Negative regression scenario.** `acres: 1` on that field is either rejected or charged/settled for exactly 1 acre; assert no case exists where cost is 1 acre and `harvestLog`/inventory reflect 40.

---

## CCH-06 — Medium: reputation factor can inflate the physical pool and read tools disagree

**Finding.** `reputationAdjustedContractorCapacityPct` multiplies remaining capacity by `0.8 + score/250`; at score 100 the factor is 1.2, so a farm with 12 physically free crew-days sees 14.4 and `bookContractor`'s `availableCrewDays` floor becomes 14 — more than the physical pool. `get_contractor_market` publishes raw, unadjusted `remainingCapacityPct` and a raw `nextWeekWithCapacity`, while `get_machinery_status`, `bookContractor` and the booking result use the adjusted figure, so the same week can be advertised as available in one tool and priced/rejected differently in another. At 0% remaining the multiplication is correctly zero.

**Source.** `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct:385-400`, `#contractorAdjustedRemainingPct:327-340`, `#bookContractor:278-317`; `src/farmbench/tools/registry/machinery.ts:214-232` vs `:857-867`, `:1093-1099`, `:1182-1185`.

**Fix.** Apply reputation as a *priority/allocation* factor bounded by physical availability: `adjustedPct = Math.min(physicalRemainingPct, physicalRemainingPct * factor)` is a no-op for positive capacity, so instead cap `availableCrewDays = Math.min(Math.floor(pct/100 × pool), physicalAvailableCrewDays)` in `bookContractor`, and document that trusted standing improves queue priority, not headcount. Make `get_contractor_market` call `contractorAdjustedRemainingPct` with the same `contractorContext` as `get_machinery_status` and compute `nextWeekWithCapacity` from those adjusted weeks, so both tools and booking agree.

**Positive regression scenario.** At score 0/50/100 with a pool of 24 and 12 booked days, both read tools report the same remaining percentage and next week; booking never exceeds 12 crew-days.

**Negative regression scenario.** At score 100 and 0 physically free days, `bookContractor` still returns `CONTRACTOR_UNAVAILABLE` and no amount of standing or offered rate creates capacity.

---

## CCH-07 — Medium: future-booking honours never award +2 reputation

**Finding.** Immediate `hire_contractor` calls `adjustReputation(..., +2, 'contractor job honoured')` (`machinery.ts:1392-1406`). `settleDueContractorBookings` posts the cost, clears the item and emits a settled notice but never adjusts reputation (`coop-system.ts:493-512`), so the primary scheduled-booking path cannot improve standing and the documented +2 honouring protocol is only half-live.

**Source.** `src/farmbench/tools/registry/machinery.ts:1392-1406`; `src/farmbench/engine/coop-system.ts#settleDueContractorBookings:479-512`; `src/farmbench/engine/reputation.ts#adjustReputation:119-150`.

**Fix.** In `coop-system.ts#settleDueContractorBookings`, after a successful ledger post and field effect, wrap the returned state with `adjustReputation(next, COUNTERPARTY.contractor, 2, 'contractor job honoured', clock)` exactly once per booking id (the existing notice-id dedupe at `:417-418` already prevents a second pass over the same item). Import `adjustReputation`/`COUNTERPARTY`.

**Positive regression scenario.** A settled future `combine_harvest` booking raises contractor score 50→52 once; a second Night tick leaves it at 52.

**Negative regression scenario.** A deferred or expired booking does not change reputation; a cancelled booking applies −3 only.

---

## CCH-08 — Medium: lapsing a booking evades the 25% cancellation penalty and −3

**Finding.** `cancel_contractor_booking` correctly charges 25% and −3. But when the agent simply does nothing, `settleDueContractorBookings` defers up to three days on insufficient cash and then removes the item with `CONTRACTOR_BOOKING_EXPIRED` (`coop-system.ts:425-447`) and no penalty or −3. A fully funded farm can also let the booking pass its window (the `now - dueStamp > 7` branch) with no forfeiture, so the published cancellation term is avoidable and the physical week is consumed without consequence.

**Source.** `src/farmbench/engine/coop-system.ts#settleDueContractorBookings:425-447`, `:448-477`; `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking:1450-1503`; `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyFromCostCents:359-363`.

**Fix.** Add a shared `settleBookingForfeiture(state, item, clock, reason)` helper in `coop-system.ts` that posts the 25% `contractor_expense`/cash entry and applies −3 through `adjustReputation`, then call it from both `cancel_contractor_booking` and the expiry branch of `settleDueContractorBookings` (keep the deferral branch penalty-free while cash is merely late). Guard with a notice id so a cancelled booking is not charged twice, and make the expiry notice disclose the forfeiture.

**Positive regression scenario.** Cancelling a locked booking charges exactly 25% and −3 once.

**Negative regression scenario.** Letting the same booking expire after its window charges the same 25% and −3 once, and the recorded forfeiture appears in the expiry notice; no double charge occurs if cancel and expiry both run.

---

## CCH-09 — Medium: observation under-discloses contractor decision state

**Finding.** `buildObservation`'s contractor view contains only `bookings[{id, kind, dueDay, dueYearIndex, amountCents}]` and `npcContractorCapacityPct`. It omits the service ID, booked field, booked week, 8-week quotes, booked share, remaining crew-days, locked rate, maturity state of the target stand and the next enabling tool. The data exists in `get_contractor_market`/`get_machinery_status` and booking results, but a text-only agent reading a single observation cannot reconcile a booked week against a maturing stand.

**Source.** `src/farmbench/engine/observe.ts:1503-1513`, `:1749`; `src/farmbench/engine/observe-views.ts:2372-2384`; `src/farmbench/tools/registry/machinery.ts:206-233`, `:856-881`, `:1166-1189`.

**Fix.** Extend `observe-views.ts` contractor tail to include, for `combine_harvest`: current `weekIndex`, `quotes[]` (pool/bookable/remaining/quoted rate/next week), each booking's `service`/`fieldId`/`weekIndex`/`ratePerAcre`/`lockedCostCents`, the target stands' `stage`, and `enablingTool` when a booked field is not mature. Validate any new tool name with `validateRegisteredToolReference` (`observe.ts:1733`). Bound the quote slice to 8 entries.

**Positive regression scenario.** An observation on the Sunday before week 30 shows peak booked share, remaining crew-days, an immature booked field and an `advance_one_day` hint; the agent can decide to wait or rebook.

**Negative regression scenario.** An owner-only farm with no bookings and external labour allowed returns a neutral contractor view without throwing or exposing seed data.

---

## CCH-10 — Medium: owned machine wear and fuel charged for a contractor job

**Finding.** The immediate handler finds the first serviceable owned machine and charges `wearHours` and a `fuel` ledger debit (`machinery.ts:1330-1368`) even though the work order and the completion path use `machineId: 'CONTRACTOR'` and `operatorId: 'CONTRACTOR'`. Crew-days are supposed to substitute for owned operator/machine capacity, so this double-counts owned capacity and inflates the true cost of hiring. The completion path finds no machine with id `CONTRACTOR` and uses default combine settings/header (`crop-completion.ts:1000-1002`), so the owned machine's real header/condition is not what produced the grain either.

**Source.** `src/farmbench/tools/registry/machinery.ts:1330-1368`, `:1370-1376`, `:1391-1406`; `src/farmbench/engine/crop-completion.ts:995-1002`; `src/farmbench/engine/labor-system.ts:635-646` (fatigue correctly skips `CONTRACTOR`).

**Fix.** Remove the owned-machine wear/fuel block for `hire_contractor` jobs (`:1330-1368`), or make it conditional on the service explicitly declaring it supplies no machine and on the work order actually binding that machine id (`machineId === workMachine.machineId`). Keep the fatigue exclusion for `CONTRACTOR` operators, and let the contractor settlement price any fuel/wear internally in the locked rate.

**Positive regression scenario.** A farm with one serviceable combine hires `combine_harvest`; the owned machine's `engineHours` and `condition` are unchanged and no `fuel` posting is added.

**Negative regression scenario.** A farm with no owned machines hires the same service and still harvests and settles identically, proving the hire does not depend on owned kit.

---

## CCH-11 — Low: `contractorSource` label is on `get_competitors`, not `get_shared_market`

**Finding.** The prompt expects `get_shared_market` to expose shared capacity with `contractorSource` `npc_arena` or `seeded_regional_market`. `sharedMarketReport` returns `competitorArenaSummary` (which includes `npcContractorCapacityPct`) but no source label; the label is computed only in the `get_competitors` handler (`advanced-systems.ts:1808-1811`). An agent using the documented discovery tool cannot tell which market model it is reading.

**Source.** `src/farmbench/tools/registry/foundation.ts#sharedMarketReport:612-621`; `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary:196-226`; `src/farmbench/tools/registry/advanced-systems.ts:1796-1812`.

**Fix.** Export one `contractorSourceFor(state)` helper (e.g. in `competitor-arena.ts`) and include `contractorSource` in both `sharedMarketReport` and the `get_competitors` data object, replacing the inline ternary at `advanced-systems.ts:1808-1811`.

**Positive regression scenario.** `get_shared_market` and `get_competitors` return the same `contractorSource` value for an arena with and without competitors.

**Negative regression scenario.** A state with no competitor seam reports `seeded_regional_market` from both tools and never throws.

---

## CCH-12 — Low: pool/quotes not reseeded by year; cross-year booking contamination

**Finding.** `contractorPoolCrewDays`/`contractorBookedShare` take `(seed, service, weekIndex)` with no year coordinate, so year 2's week 30 has exactly the same seeded pool and NPC demand as year 1. `bookedCrewDaysForWeek` derives a week from `item.dueDay` only and ignores `dueYearIndex`, so a booking due in week 5 of next year is subtracted from week 5 of the current year's quote, and a second-season booking can be double-counted or mispriced.

**Source.** `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays:90-107`, `#contractorBookedShare:115-136`, `#contractorWeekQuote:229-256`; `src/farmbench/tools/registry/machinery.ts#bookedCrewDaysForWeek:105-118`; `:1131-1134` sets `dueYearIndex`.

**Fix.** Thread `yearIndex` into the seed coordinate of `contractorPoolCrewDays`/`contractorBookedShare` (e.g. `rngPhaseCoordinate(yearIndex, ...)`) and add a `yearIndex` parameter to `contractorWeekQuote` callers; in `machinery.ts#bookedCrewDaysForWeek`, require `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex` before counting a booking into the current year's week.

**Positive regression scenario.** Two seasons with the same seed produce different week-30 pools, and a booking due next year does not appear in this year's remaining capacity.

**Negative regression scenario.** Same-year bookings still draw down the correct week's capacity and produce `CONTRACTOR_UNAVAILABLE` at 0% as before.

---

## CCH-13 — Low: advisory `get_contractor_rate` trusts caller base/remaining; `hire_contractor` schema has no required args

**Finding.** `get_contractor_rate` accepts `baseCents` and `remainingCapacityPct` from the caller and returns `contractorRate` on them, so a text-only agent can be quoted an arbitrary rate unrelated to the persisted market. Separately, `REQUIRED_TOOL_ARGS` in `registry.ts` has no `hire_contractor` entry, so the provider-facing schema does not require `service` or `fieldId` even though the handler needs them (it falls through to a legacy cash-sink branch with arbitrary `rateCentsPerAcre`, `:901-952`). Neither path mints cash, but both are materially misleading and can waste cash.

**Source.** `src/farmbench/tools/registry/markets.ts:198-214`; `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS:258-313`; `src/farmbench/tools/registry/machinery.ts:900-952`.

**Fix.** Make `get_contractor_rate` read `service`/`weekIndex` (or `baseCents`/`remainingCapacityPct` from `contractorWeekQuote(seed, service, week)`) instead of trusting caller numbers, or mark it `agentSafe: false`/advisory in its description. Add `hire_contractor: [['service','operation'], ['fieldId','field_id'], ['acres']]` to `REQUIRED_TOOL_ARGS` and consider rejecting the legacy no-service cash-sink branch from provider calls.

**Positive regression scenario.** `get_contractor_rate({service:'combine_harvest', weekIndex:30})` returns the seeded quote and ignores any caller-supplied price.

**Negative regression scenario.** A `hire_contractor` call missing `service` or `fieldId` is rejected by schema validation with a structured `VALIDATION_ERROR` before any cash moves.
