# Stage 7 — Profit

Compare watched, neglected, frozen and under-fed herds through survival,
production, cull/sale condition, inventory, cash and NAV.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Status, reserves, forage, sale tools |
| Reachable | Pass (source) | Cash/inventory for top-ups |
| Executed | Partial | Survival/production traced; sale condition link broken |
| Effective | **Partial** | Body condition does not reach cull value |
| Observable/recoverable | Pass (source) | Status and alerts |
| Settled/durable | Pass (source) | NAV includes live head; dead head removed |
| Repeatable/economical | **Not established** | No 365-day run |

## Trace

- **Money path.** Feed/water purchases debit inventory/credit cash; mortality
  removes head value; sale settles revenue.
- **Condition → value.** `cullValueCents` (`livestock-breeding.ts:90`) does apply
  a `conditionFactor` (108), but its only caller is the same-file wrapper at 166,
  and that wrapper has **no external callers** (grep across `src/farmbench`).
  The live sale path never uses it.
- **NAV.** `scoreFarmRun` values live herds; condition does not adjust the
  sale/NAV figure in the live path.
- **Source symbols.** `cullValueCents` (`livestock-breeding.ts:90`),
  `scoreFarmRun` (`scoring.ts`).
- **Evidence class.** source-verified for BC-03.

## Result

**Technical:** survival and production respond to reserves; but a well-conditioned
herd does not realize a higher cull/sale value (BC-03), so the "condition edge"
is only half-connected. **Economic:** not established. Whether watching beats
neglect cannot be measured without a fixed-seed 365-day run.
