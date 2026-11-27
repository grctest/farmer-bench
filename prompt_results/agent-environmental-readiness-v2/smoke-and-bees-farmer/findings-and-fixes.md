# Findings and fixes — smoke-and-bees farmer

Severity order: High → Medium → Low. Source-verified; smoke/taint values runtime-probed with Node type-stripping.

## F40-01 — High — No profitable fixed-seed smoke-avoidance season

**Evidence:** `docs/reference/scripted-year-baseline.json:16-20`; no smoke/apiary scenario in `mechanicScenarios:47+`; no smoke lens in `lifecycle-drivers-environmental.ts:13-19`.
**Fix:** publish a careful/control `smoke_and_bees` season with taint/grade/profit deltas.

## F40-02 — Medium — `get_apiary_quality` omits smoke taint

**Evidence:** `foundation.ts#apiaryQuality:563-620` has no `smokeTaintPct`; `ApiaryObservation:948` does; taint drives grade (`apiary-quality.ts:155-158`).
**Fix:** add `smokeTaintPct` to the quality row.

## F40-03 — Medium — Stale smoke/quality fields in food-safety observation

**Evidence:** `observe.ts:533-546` reads `view.smokeTaintPct`/`moisturePct`/`floralPurityPct` via an unsafe cast; `ApiaryState` stores `smokeTaintPct`, `honeyMoisturePct`, `honeyFloralPurityPct` (`bees.ts:197-198, 214`).
**Fix:** read the persisted field names directly.

## F40-04 — Low — `smoke_damaged` is inventory-generic, not a honey grade

**Evidence:** `bin-entry.ts:270-338` applies the grade to any inventory lot; honey smoke harm is `smokeTaintPct → processing` (`apiary-quality.ts:123,155`), with `smoke_damaged:0.35` in `grade-discounts.ts:43`.
**Fix:** documentation only — clarify that bin-entry smoke damage and honey taint are distinct mechanics.

## Resolved since older audit folders

No dead link: smoke restricts work, curtails bee forage, taints honey, debits colony health, and wildfire events raise the smoke index. The work window is auto-enabled by the climate system (`weather.ts:1081`), so smoke is live without extra agent setup.
