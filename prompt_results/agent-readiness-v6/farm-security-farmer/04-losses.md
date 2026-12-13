# Stage 6 - Losses

Source-only: no probe. Claims **source-verified**.

| Element | Exact source | Detail |
| --- | --- | --- |
| Event generation | `src/farmbench/engine/events.ts#createEventSystem` (theft branch, lines ~788-800) | `theft` is special-cased: it triggers when `annualProbability > 0 && clock.phase === 'night' && clock.day === theftDay`, with `theftDay` seeded 1..365. There is **no probability draw** for theft, so the catalog's 0.05 annual probability is ignored and theft fires every year (FS-3). |
| Night timing | `CANONICAL_SYSTEM_ORDER`: `events` before `finance`; `src/farmbench/engine/finance/transfers-night.ts#theftNight` settles only when `event.startTick === clock.ticks` | The event starts at the Night tick, and finance runs later in the same tick, so the loss settles. |
| Severity loss | `theftNight` | `low 2,500 / medium 10,000 / high 25,000` cents; the catalog severity is `low`. |
| Deterrence scaling | `theftNight` | `rawLossCents = round(lossBySeverity * theftDeterrenceFactor(next))` - called **without** siteId (FS-4). |
| Cash cap and receivable | `theftNight` | `lossCents = min(max(0, cash), rawLoss)`; the remainder `uncoveredCents` posts through `postUncoveredObligation(..., 'theft:<id>', ..., 'losses')` as an accounts-payable obligation. Prior F3 is therefore not reproducible: the loss is fully booked.
| Posted once | `onceKey settlement:theft:<event id>:<year>` and `uncoveredOnceKey` | Guards replay and reflection re-runs.
| Observation | Theft event in `state.events`, ledger posting in the observation, `theftDeterrenceFactor` on security status | Loss is observable.
| Invariants | `assertStateInvariants` after the tick | The posting is balanced; no scheduled item is rewritten.

Stage 6 verdict: **fully functional** for settlement (once, cash-capped with payable remainder, observable), with the theft trigger's probability defect (FS-3) as the calibration issue.

## Economic arithmetic (source-derived, no probe)

One `low` theft event per year at 2,500 cents is the maximum avoided loss; even a perfect deterrence factor (floor 0.05) saves 2,375 cents a year. The cheapest control (lock, 45,000 cents) can avoid at most 300 cents a year (12% of 2,500), and a weekly patrol (62,400 cents/year) avoids at most 250 cents. Every control has a payback measured in centuries. This is why FS-2 is ranked High for the persona even though each mechanic is technically supported.
