# Stage 7 — NAV scoring

Question: does `sensorCapitalCents` bucket the capital at settlement rather than losing it?

## What works

- `src/farmbench/engine/scoring.ts#sensorCapitalCents` (private, line 362) sums the catalog `costCents` of every `state.sensors` unit that is `active` and not past `installedAt + lifetimeDays`, then `computeNav` adds it as the `sensors` bucket (line 815, bucket declared at line 328 and labelled `basis` at line 137). Source-verified.
- The bucket participates in both bases, with the forced-liquidation haircut from `FORCED_LIQUIDATION_HAIRCUTS` (sensors 0.5 per `lat.md/design-decisions.md#Gameability resistance`).
- `sensorResidualCents` guarantees a fallback valuation at or below purchase cost, so a purchase cannot mint NAV (`info-sensors.ts` lines 267–284).

## What is broken or missing

- Valuation is full cost until the expiry day, then zero in one step: a 1,825-day sensor loses its whole NAV on day 1,826. There is no depreciation curve or condition input (F2).
- The `equipment` ledger asset is never reduced when NAV drops the sensor at expiry, so the balance sheet and NAV diverge permanently (F4).
- No readout exposes the sensor NAV bucket to the agent or to `get_nav_breakdown` beyond the aggregate bucket.

## Evidence

- Source-verified: `scoring.ts` lines 350–380 and 800–830; `info-sensors.ts#sensorResidualCents`; `design-decisions.md` haircut list.
