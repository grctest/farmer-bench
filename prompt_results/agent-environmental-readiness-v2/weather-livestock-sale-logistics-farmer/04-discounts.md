# 4. Discounts

## Scope

Weight and quality discounts driven by heat or rain delay.

## What is implemented (source-verified)

- **Payment cut on a weather miss.** `processorPickupOutcome`
  (`src/farmbench/engine/livestock-health.ts`, lines 530–538) sets
  `penaltyPct = 10 + round(weatherSeverity × 10)` (10–20%) for a `WEATHER` miss, 15%
  for a welfare refusal. `src/farmbench/engine/livestock.ts` (lines 730–747) applies
  the cut to the receivable: `reducedAmount = round(amount × (1 − penaltyPct/100))`,
  accumulates `missedPickupCents`, and the settlement writes the cut off to `losses`
  (`src/farmbench/engine/market-system.ts`, lines 1168–1195). The cut is first-miss
  only (`processorPickupPenaltyPct`).
- **Other pricing discounts exist but are not weather-driven.** The sale paths carry
  carcass grade, welfare multiplier, late-sale feed-waste haircut
  (`applyLateSaleDiscountCents`), and transport shrink/mortality
  (`src/farmbench/engine/livestock-welfare.ts#transportWelfare`, lines 315–370).
  Transport shrink is driven by the caller's `transportCondition` and journey hours,
  not rain or heat; `send_to_processing` always prices transport hours at
  `TRANSPORT_HOURS_TO_PROCESSOR` and defaults to `standard`.
- **Weight/quality are derived at sale, not at pickup.** `sellLivestockProduct`
  computes grade/quality from state (welfare, shell, honey grade, milk components)
  and treats caller `weight` / `weightKg` as ignored (`ignoredCallerArgs`).

## Runtime probe

- Forced weather miss at 37.4 mm (`weatherSeverity = 1`): 752c receivable → 602c
  (20% cut = 150c), `missedPickupCents: 150`, notice says "payment cut 20%".
- The same `processorPickupOutcome` at severity 0.6 (20 mm) returns `penaltyPct: 16`.

## What is broken or missing for an agent

1. **No weight or quality discount from heat/rain delay (Medium, F-05).** The only
   weather penalty is a flat payable-percentage cut. A delayed shipment does not
   shrink, downgrade a carcass, or lower the product grade; the prompt's "weight and
   quality discounts driven by heat or rain delay" are absent. An agent cannot reason
   about heat stress or shrink on the animal from the pickup mechanic. This is a
   specification gap, not a wiring bug: the cut is settled and visible, but the
   mechanic is thinner than the lens describes.
2. **Coarse penalty granularity (Low).** `round(weatherSeverity × 10)` collapses any
   forced storm (severity 1.0, rain ≥ 28 mm or heat ≥ 35 °C) to the same 20% cut no
   matter how severe the storm, and a 9 mm drizzle (severity 0) yields no weather
   penalty label beyond `BASE_RISK`.
3. **Welfare refusal score is lost on a fully-depleted herd (Low).** The Night
   outcome falls back to `welfareScore = 60` when no herd of that species remains
   (`livestock.ts`, lines 700–707), so the 15% welfare refusal cannot fire after a
   full `send_to_processing` delivery.

## Verdict

- Outcome: **partial** — the weather-driven payment cut is live, consequential and
  settled; the weight/quality discount described by the lens is not implemented.
- Evidence: `source-verified` + `runtime-probed`.
