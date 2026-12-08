# Stage 7 — Profit

Compare watched, neglected, frozen and under-fed herds through survival,
production, cull/sale condition, inventory, cash and NAV.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Status, reserves, forage, sale tools |
| Reachable | Pass (source) | Cash/inventory for top-ups |
| Executed | Pass (source) | Survival/production and cull/sale valuation traced |
| Effective | **Pass (source)** | Body condition reaches cull value (corrected in enhancement pass) |
| Observable/recoverable | Pass (source) | Status and alerts |
| Settled/durable | Pass (source) | NAV includes live head; dead head removed |
| Repeatable/economical | **Not established** | No 365-day run |

## Trace

- **Money path.** Feed/water purchases debit inventory/credit cash; mortality
  removes head value; sale settles revenue.
- **Condition → value.** `cullValueCents` (`livestock-breeding.ts:90`) applies a
  `conditionFactor` (108). Its same-file wrapper `defaultCullPriceCentsPerHead`
  (`:148`, calling at `:166`) IS live: `sellLivestock` prices through
  `liveSaleListedPriceCentsPerHead` (`registry-livestock.ts:2484-2532`) at
  `:2694`, passing `herd.conditionScore`; the economic-cull handler does the same
  (`animal-care.ts:1078-1086`); calf/processing quotes also pass condition
  (`livestock-processing.ts:1080`, `quotes.ts:440,571`, `observe-views.ts:1047`).
  Corrected: the earlier "wrapper has no external callers" claim is false on
  current source.
- **NAV.** `scoreFarmRun` values live herds at book `herd.valueCents`
  (`zone-observability.ts:306-321`), so condition adjusts realized sale value,
  not the NAV book figure - a valuation-policy gap, not the original BC-03.
- **Source symbols.** `cullValueCents` (`livestock-breeding.ts:90`),
  `defaultCullPriceCentsPerHead` (`:148`), `liveSaleListedPriceCentsPerHead`
  (`registry-livestock.ts:2484`), `scoreFarmRun` (`scoring.ts`).
- **Evidence class.** source-verified.

## Result

**Technical:** survival and production respond to reserves, and cull/sale value
responds to body condition. **Economic:** not established. Whether watching beats
neglect cannot be measured without a fixed-seed 365-day run.
