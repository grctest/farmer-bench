# Weather and livestock sale logistics - agentic readiness audit

Lens: can an AI agent run a 365-day season through the public tool surface
while timing animal sales to processor pickups, watching heavy rain and extreme
heat for missed pickups, and accounting for delays and discounts before
confirming a sale - and does the year reward that timing?

Fresh source-only audit. No runtime probe, dispatcher probe or live model
provider was run (RULES.md), so runtime behavior is **not re-probed**. The
earlier run in this folder was re-read and replaced; every carried finding was
re-checked against the current tree.

## Documents

| Doc | Stage | Main sources |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Weather forecast, sale-ready animals, pickup schedule, channel terms | `foundation.ts#herdStatus`, `observe-views.ts`, `marketing-channels.md` |
| [02-pickup-outcome.md](02-pickup-outcome.md) | `processorPickupOutcome` under rain and heat | `livestock-health.ts:400-466` |
| [03-delays.md](03-delays.md) | Missed pickups, rescheduling, timing settlement | `livestock.ts:665-739`, `lifecycle-verbs.ts` |
| [04-discounts.md](04-discounts.md) | Weight and quality discounts from heat/rain delay | `livestock-health.ts#processorPickupOutcome`, `livestock.ts:700-725` |
| [05-sale-execution.md](05-sale-execution.md) | `sellLivestockProduct`, inventory mutation, revenue | `registry-livestock-sales.ts:1300-1580` |
| [06-observation.md](06-observation.md) | Pickup risk and discount signals before the sale | `foundation.ts:310-350`, `observe-alerts.ts` |
| [07-profit.md](07-profit.md) | Is the loop rewarded or cosmetic over a year? | `market-system.ts#settleProcessingItems`, `scoring.ts` |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes | all of the above |
| [verification.md](verification.md) | Method, evidence classes, limits | - |

## Verdict

**Partially ready.** Weather does drive missed pickups (forced at >= 28 mm or
>= 35 C), a miss cuts the scheduled payment and reschedules three days, and the
sale books a real receivable and removes head. But the cut is never written off
against the receivable, so NAV and profit keep the full amount; there is no
action to reschedule or cancel a booked pickup; the pickup-risk readout uses
actual future weather rather than the forecast; and a booked pickup cannot
cross the year boundary. `weight` is admitted by the schema but silently
ignored.

Counts: **1 High, 1 Medium, 6 Low** - see [findings-and-fixes.md](findings-and-fixes.md).
