# Damage math

Magnitude and several calibrated loss curves are wired; two named helpers remain dead (`stockOutImpact`, `crustingStandFactor`).

- **S/R** `src/farmbench/engine/events-breadth.ts#eventMagnitude` (`:56`) is now used by `market-system.ts:251` and `community.ts:183`; `#EVENT_MAGNITUDE_CEILING = 1.5` is applied there and in `eventLossCents` (`:121`) — **STALE** "ceiling unused". **R:** `eventMagnitude('derecho','high') = 1.1`, `eventLossCents({eventId:'flood',severity:'high',exposureCents:1_000_000}) = 950,000`, bounded by exposure; `stockOutImpact({eventId:'stock_out',severity:'high',daysOut:7}) = {priceMultiplier:1.375, availabilityPct:58}`.
- **S** `#stockOutImpact` has no production caller (only its definition, `:103`) — finding EF-5 (Medium). `timing-curves.ts#crustingStandFactor` (`:227`) likewise has no caller; `floweringHeatFactor` is used at `agronomy.ts:1289,1319,1515` and `shatterLossFactor` at `crop-completion.ts:1660` — those earlier "dead helper" claims are **STALE**.
- **S** `events.ts#compoundEventFactor` (`:813`) caps overlapping hazard scaling; `isEventActive` half-open window avoids double application across phases.
- **R** no full-season hail/frost/flood loss-application probe was executed; the helper outputs above are direct calls, not a claim that each fired in a 365-day run.

Verdict: loss helpers are mostly live and bounded; stock-out and crusting factors remain unconnected to settlement.
