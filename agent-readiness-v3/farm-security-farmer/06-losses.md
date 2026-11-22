# Stage 6 — Losses

## Intended behavior

Night theft severity is scaled by the deterrence factor and posted to the ledger. `lat.md/finance-night.md#Night finance internals#Transfers and compliance` and `lat.md/finance.md#Finance and capital#Night settlement` designate `theftNight` as the settlement pass; `lat.md/land-water.md#Farm security` states that `theftNight` multiplies its severity loss by the factor.

## What works now

- `theftNight` is composed into the finance Night system after patronage and before grants (`src/farmbench/engine/finance-system.ts:97-122`), and `events` runs before `finance` in the canonical tick order (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35`), so a theft event starting on a Night tick is visible to settlement in the same tick.
- Matching is exact: `event.eventId === 'theft' && event.startTick === clock.ticks` (`src/farmbench/engine/finance/transfers-night.ts#theftNight:107-109`), avoiding repeat postings for an event on later ticks.
- The loss is multiplied by the live factor and capped at cash on hand: forced-theft probe with lock only posted `losses debit 2,200 / cash credit 2,200` cents from `2500 * 0.88` (`src/farmbench/engine/finance/transfers-night.ts:111-143`). Severity bands are `25,000/10,000/2,500` cents for high/medium/low, and the catalog's theft event is `low` (`src/farmbench/catalog/data/events/events.json:68-75`).
- Postings are balanced and reduce `cash`; `lat.md/finance.md#Finance and capital#Ledger` is satisfied.

## What is broken or missing now

- **The seed-1 theft path never fires.** A full 365-day dispatcher year (1460 ticks) produced `TOTAL theft events 0` and no theft-related ledger postings. The theft event has `annual_probability: 0.05` and `duration_ticks: 1` (`src/farmbench/catalog/data/events/events.json:68-75`), and `createEventSystem` draws per tick against `1-(1-0.05)^(1/1460)` (`src/farmbench/engine/events.ts:87-108`). For the audited seed there is simply no loss event, so no amount of security spend changes the outcome (FS-02).
- **Theft is posted twice, once outside deterrence.** `src/farmbench/engine/events.ts#createEventSystem:129-147` posts an `Event loss` for theft at trigger time using `eventLossCents({exposureCents: 80_000, severity})`. For low severity the magnitude band is `(0.25+0.75)/2 = 0.5` (`src/farmbench/engine/events-breadth.ts:38`, `#eventLossCents:109-120`), i.e. a **40,000-cent ($400) undeterred debit**. `theftNight` then posts at most `2,500` cents scaled by the factor. Total realized loss would be `$400 + up to $25*factor`; security can change at most ~6% of it (FS-03).
- The dual posting also caps differently: `events.ts` debits `losses` without a cash-on-hand cap, while `theftNight` clamps to `Math.min(cash, rawLoss)` (`src/farmbench/engine/finance/transfers-night.ts:120`), so the two legs do not even settle consistently.
- Alarm investigations and patrols do not feed the loss computation; only controls/cameras/patrol recency do (`src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:324-355`).

Fixes are in [findings-and-fixes.md](findings-and-fixes.md), FS-02 and FS-03.
