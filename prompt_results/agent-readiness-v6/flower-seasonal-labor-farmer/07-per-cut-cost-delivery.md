# Stage 7 — Per-cut cost and delivery commitments

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` · active
domains `farm`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class
**source-verified** only · runtime: not re-probed.

Stage verdict: **partially functional**. Each cut carries a real labour accrual and the
enterprise budget reconciles it; the florist channel has real capacity, grade and standing
gates. But there is no per-stem/per-bunch cost basis (SL-09), the florist delivery window is
not bound to a cutting crew and a booked delivery is never consumed by the sale (SL-05, High),
and a short cutting crew produces no observation alert (SL-12).

## Evidence matrix

| Element | Symbol / caller | Behaviour | Evidence |
|---|---|---|---|
| Cut posting | `labor.ts#postFlowerCutLabour` | `hours = flowerCutHoursForAcres(crop, acres)` (cap 24), `payCents = hours × wage + overtime`; posting `{key,cropId,yearIndex,cut,workerId,hours,payCents}` | source-verified |
| Cut cost stack | `flower-enterprise.ts#flowerEnterpriseBudget` | `labour = follow-posting payCents + direct labor ledger`, `cooler`, `packing`, `cullLoss` with posting ids; `costPerCutCents = round(costCents / cutCount)` | source-verified |
| Hiring cost | `hiringCostCents` (posted once at hire) | not folded into the flower budget's cost stack (a per-enterprise allocation would be a new line) | source-verified |
| Wage bands | catalog `labour.wage_bands`; `rookie` bands enforced in `hire_worker` | `WAGE_OUT_OF_BAND` refuses; the budget reads actual accrued `payCents`, not bands | source-verified |
| Onboarding hours | `labour-ramp.ts#onboardingHoursFactorForWorker` | affects the scheduler's phase crew-hours factor, **not** the posting hours | source-verified |
| Direct channel | `market-channels.ts#sell_direct` (78, `M/A/E`) | `directCapacityRemaining(channel.daily_capacity_units, channelSoldToday)` — 2,400 bunches/day for `florist_direct`; `directSalePriceCents(base, premium 18%, standing)`; `settledLotPriceCents`; `directLabourCostCents` (2 min/bunch × 1,800c/h); standing delta +2/−2/−8 | source-verified |
| Cull outlet | `flower_cull` channel (900/day, -60%, `accepted_grades: ['cull']`) | refused non-cull lots dispose at `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH = 25`c | source-verified |
| Demand settlement | `diversification.ts` (136.6) → `flower-enterprise.ts#settleFloristDemand` | annual seed-derived headroom 120–480 bunches (`floristDemandCapBunches`), grade + cooler gated, one settlement per day, above headroom `CAPACITY_EXCEEDED` | source-verified |
| Standing read | `get_market_standing` (`market-channels.ts:475`) | publishes `counterpartyStanding`, `directSales`, `blacklistedBuyers` | source-verified |
| Delivery slot | `logistics.ts#schedule_delivery` (53) / `deliverySlotsForDest` | `florist_direct` slot is `morning` (phase `M`); a booking is a `scheduled` row with `unit: 'bunch'` | source-verified |
| Delivery outcome | `direct-channels.ts#directDeliveryOutcome` | reads `state.scheduled` `delivery` rows for the channel; a past-due row makes the sale late; no booking ⇒ `deliveredOnTime: false` | source-verified |
| Delivery miss | `market-system.ts#applyDeliveryWindowMisses` (Night, `market-system.ts:573`) | past-due bookings dock `counterpartyStanding` by `deliveryWindowStandingDelta`, post 8c × quantity `fines`/cash and emit `DELIVERY_WINDOW_MISSED` | source-verified |
| Standing block | `buyer-standing.ts#buyerStandingBlock` | `BUYER_SUSPENDED`, enabling tool `get_market_standing` / `appeal_contract_default` | source-verified |

## SL-05 — the delivery commitment is not bound to the crew and a fulfilled booking is penalised

Source-verified facts:

1. `setStandingDuty` accepts only `CARE_TASKS` (`care.ts:18`, livestock chores). There is no
   flower-cut, packing or delivery duty, so no roster can bind a crew to a florist window.
   `SPECIALTY_FOR_CARE_TASK.flower_cut` (`workforce.ts:135`) is unreachable.
2. `sell_direct` and `settle_florist_demand` never read or remove a `scheduled` delivery
   booking (no `scheduled` references in `src/farmbench/tools/registry/market-channels.ts`; the
   only consumers are `haul_load` in `logistics.ts` and the specialty sale path in
   `markets-specialty.ts`).
3. Therefore, if the agent books the morning florist slot with `schedule_delivery` (the only
   explicit delivery-window tool, and the one `directDeliveryOutcome` rewards with +2 standing),
   performs the sale on that day, and moves on, the booking remains in `state.scheduled`.
   The next Night, `applyDeliveryWindowMisses` treats it as missed: standing −(5 + ceil(late)),
   an 8c-per-bunch cash penalty, and a `DELIVERY_WINDOW_MISSED` notice. A fulfilled delivery is
   punished, and the miss penalty is labelled per bushel
   (`DELIVERY_MISS_PENALTY_CENTS_PER_BU`, SL-16).
4. Conversely, if the agent sells without a booking, `directDeliveryOutcome` returns
   `deliveredOnTime: false` and no +2 standing is earned — the only way to be "on time" is to
   book, and the only way to book is to take the next-night penalty.
5. `schedule_delivery` also runs the booking through the elevator bushel capacity
   (`receivingCapacityBu` falls back to `ELEVATOR_DAILY_BU_CAP = 5,000` for a non-ranked dest),
   so a bunch booking is capped by a bushel number.

## SL-09 — no per-stem/per-bunch labour basis

- `FLOWER_CUT_HOURS_PER_ACRE` (12 h/ac) and `flowerCutHoursForAcres` are the only cut hours
  authority in `postFlowerCutLabour`; `FLOWER_CUT_STEM_CUT_RATE` (2,500 stems/h) and
  `flowerCutBookedHours` exist but are used only by the Night fatigue pass
  (`labor-system.ts:638`), never by the posting or the budget.
- `FlowerCutLabourPosting` stores `hours` and `payCents` only — no per-bunch or per-stem cost.
  `flowerEnterpriseBudget.costPerCutCents` is per cut (aggregate), not per unit.
- A cut's bunch count is the lot quantity (`biologicalYieldPerAcre × quantityFactor × acres`),
  which is not stored against the posting, so per-bunch cost cannot be derived after the fact
  without joining the lot.

## SL-12 — short cutting crew is not an actionable observation

`createHarvestWorkOrder` returns `QUEUED` with `reason: 'HAND_HARVEST_CREW_REQUIRED'` and
`crewEnablingTool: 'manage_harvest'` at booking time. Once the agent leaves that turn, the
proposed/queued order is visible in `get_work_orders` but no `domainObservationAlerts` entry
exists for a hand-harvest crew gap (only `haulOrderAlerts` covers queued haul orders), and
`namedDeadlines` has no lead time to a closing cut window.

## Verdict

- Exposed/Reachable: pass — `sell_direct`, `settle_florist_demand`, `schedule_delivery`,
  `get_market_standing` are registered and gated correctly for units, grade, capacity, cooler.
- Executed/Effective: partial — cut labour accrues and the budget adds it; the florist
  delivery-window loop mis-penalises a fulfilled booking and is not crew-linked (SL-05).
- Per-stem basis: **absent** (SL-09).
- Runtime: **not re-probed**.
