# Stage 2 — Condition scaling: `resaleValueAtCondition` and `fullConditionValueCents`

## Design intent

`lat.md/machinery-labor.md#Machinery wear`: "Each machine now carries a stable `fullConditionValueCents` basis; resale value and repair quotes scale from that basis rather than from the current resale value, so repairing a low-condition machine cannot compound NAV." `lat.md/machinery-labor.md#Acquisition and auctions` adds the deliberate split: `resaleValueAtCondition` ignores hours, `realisticResaleValueCents` adds them.

## The code chain (all live)

```
sell_machine (tools/registry/machinery.ts:1522)
  -> machineSaleQuoteCents(machine, state.clock)          machinery.ts:1905
    -> realisticResaleValueCents(machine, condition, asOf) machinery.ts:580
      -> resaleValueAtCondition(machine, condition)        machinery.ts:506
        -> assetFullConditionValueCents(machine)           machinery.ts:492
          -> fullConditionValueCents(machine)              machinery.ts:501
      -> appraisalResaleCents({ wear, aging, haircut })     transaction-friction.ts:122
```

`fullConditionValueCents` also has non-sale callers: repair quotes (`shop.ts:346`), auction settlement (`machinery-auction.ts:213`), non-crop insurance (`non-crop-insurance.ts:578`), dryer valuation (`machinery.ts:2069–2075`) and the sale result payload (`machinery.ts:1593`). `resaleValueAtCondition` also prices structure sales (`structureResaleValueAtCondition`, `machinery.ts:527`) and the dryer. Neither helper is a published-but-uncalled ornament.

## What works (measured)

On seed `1`, `combine_class7` (condition 60, 4,100 h), `resaleValueAtCondition` is exactly linear in condition:

| condition | quote (¢) |
| --- | --- |
| 100 | 9,166,667 |
| 75 | 6,875,000 |
| 50 | 4,583,334 |
| 25 | 2,291,667 |
| 0 | 0 |

So condition really moves the quote, from the stable basis, with no double application: at condition 60 the condition-applied figure is 5,500,000¢ and the sale result echoes that same number as `conditionAppliedCents`.

But the condition-scaled number is **not** what the machine fetches. `realisticResaleValueCents` then applies wear `min(0.6, hours/5000)`, aging `min(0.4, age×0.05)` and the 25% used haircut (`USED_MACHINE_SALE_HAIRCUT_PCT`, machinery.ts:1897) through `appraisalResaleCents` (transaction-friction.ts:122–137). For the combine: 5,500,000 → **825,000¢** (wear 0.6 + aging 0.2 consumes 80% of the basis, then the haircut takes another 25%). The sale gross equals that 825,000¢ exactly.

This is documented behaviour, not a bug: `lat.md/machinery-labor.md` says the helpers are separate published pieces, not one combined settlement helper.

## What is broken or missing for an AI agent

1. **The intermediate `conditionAppliedCents` reads like a quote.** The sale result and status view publish `conditionAppliedCents`/`conditionAtResaleCents` (5,500,000¢) beside the actual gross (825,000¢). An agent that reconciles against the condition-only figure is off by 6.7×. The names are accurate but the magnitude gap is not explained at the call site.
2. **Repairing for resale can never pay at this calibration.** Measured on the same combine:
   - gain 20: dealer repair quote **1,100,000¢** vs resale gain **275,000¢**;
   - gain 40: quote **2,200,000¢** vs resale gain **550,000¢**.

   `dealerRepairQuoteCents` prices the gain off the pre-haircut condition value (`machinery.ts:1062–1072`) while `repairValueGainCents` prices the same gain through wear, aging and the haircut (`machinery.ts:1078–1091`). For any machine with wear+aging+haircut > 0 the repair costs more than the resale it creates, so the persona's "buys and repairs a machine" step is a guaranteed loss.

## How to fix

- Keep one quote chain but publish it as a chain: `conditionAppliedCents → afterHoursAgeCents → grossCents` in the sale result and `get_machinery_status`, with each step labelled.
- Price repair against the same basis the sale realizes (`repairQuoteCents(realisticResaleValueCents(...), gain, express)`), or cap a resale-driven repair quote by `repairValueGainCents` so a repair cannot cost more than the value it creates. Today `machineMaintenanceCostCents` (machinery.ts:253–262) already floors a *service* price at the NAV uplift; the general repair quote lacks that guard.
