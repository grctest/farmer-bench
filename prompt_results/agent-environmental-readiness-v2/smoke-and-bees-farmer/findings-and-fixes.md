# Findings and fixes — smoke-and-bees farmer (re-run vs current source)

Severity order High → Medium → Low. Evidence labels: [S] source-verified, [R] runtime-probed, [C] committed-artifact.

## F40-01 — High — No profitable fixed-seed smoke-avoidance season
**[C]** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`. **[S]** `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no smoke lens.
**Fix:** publish a careful/control `smoke_and_bees` season with taint/grade/profit deltas.

## F40-02 — Medium — `get_apiary_quality` omits smoke taint
**[S]** `foundation.ts#apiaryQuality:609-663` has no `smokeTaintPct`; `ApiaryObservation:948+` does, and taint drives grade (`apiary-quality.ts:141-158`). The agent cannot read taint from the primary quality tool even though an alert exists (`bees.ts:776-783`).
**Fix:** add `smokeTaintPct` to the quality row.

## F40-03 — Medium — Stale smoke/quality fields in food-safety observation
**[S]** `observe.ts:543-557` reads `view.smokeTaintPct`/`moisturePct`/`floralPurityPct` via an unsafe cast; `ApiaryState` stores `smokeTaintPct` (`bees.ts:214`) and `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`). Two of three reads fall back to defaults, so reported grade can be wrong.
**Fix:** read the persisted field names directly.

## F40-04 — Low — `smoke_damaged` is inventory-generic, not a honey grade
**[S]** `bin-entry.ts:270-338` applies `grade: 'smoke_damaged'` to any inventory lot; honey smoke harm is `smokeTaintPct → processing` (`apiary-quality.ts:123,155`) with `smoke_damaged:0.35` in `grade-discounts.ts:43`. No honey-equivalent bin-entry grade exists, but honey taint is a separate, live path.
**Fix:** documentation only — clarify bin-entry smoke damage and honey taint are distinct mechanics.

## Previously reported, now resolved / no longer reproducing (verified this run)
- **No dead link:** smoke restricts work (`work-windows.ts:122`), curtails bee forage (`forageIndex` smoke factor at `apiary-quality.ts:394`, wired at `bees.ts:1096,1516`), taints honey and debits colony health (`bees-winter-storage.ts:90-105`), and wildfire events raise the smoke index (`events.ts:485-514`) — **[S]/[R]** all confirmed.
- Work window auto-enabled by climate system (`weather.ts:1081`) — **[S]** confirmed; the older "smoke inert for bees" framing no longer reproduces.
