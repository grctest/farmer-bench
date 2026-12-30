# Profit and repeatability

## Scope

Reconcile the 2,000¢ subscription against the value of an avoided weather loss
in a fixed-seed season, comparing all three sources; a second subscription
period must work with fresh advice and a new freshness clock. Report technical
support and economic viability separately; do not infer value from a scripted
reference or a single seed.

## Evidence matrix

| Item | Source symbol | Verified / derived | Evidence class |
|---|---|---|---|
| Fixed-seed 365-day run | — | **not run**; no operator authorization for a dispatcher probe | not probed |
| Avoided weather-loss value | `registry-work-orders.ts` frost gate; `harvest-gates.ts#harvestFrostOutcome` | the paid signal only adds a `FROST_RISK` refusal on harvest; the seeded-weather frost gate already refuses today's frost for frost-tender crops | source-verified |
| Free forecast equivalence | `registry/observe.ts#get_weather_forecast` | the free tool already returns the same `forecastWeatherWithConfidence` point/band for up to 7 days, with coarse bands | source-verified |
| Free advice alternatives | `info-advice.ts` (`weatherPending`) | `extension_bulletin` / `neighbour_coffee` produce no `signalRef` and no gate, so their value is informational only (PW-02) | source-verified |
| Subscription cost | `SUBSCRIPTION_CATALOG` `weather_premium` | 18,000¢ for 365 days, waives the 2,000¢ per-read fee; per-read fee 2,000¢ without it | source-verified |
| Break-even arithmetic | derived | 18,000 / 2,000 = 9 paid reads per year; below that, pay-per-read is cheaper | source-verified (arithmetic) |
| Second period | `info-subscriptions.ts#createActiveSubscription`, `activeSubscriptions` | a new subscription after expiry gets a new `expiresYearIndex/Day` and a new noise multiplier; `weather_premium` subscription multiplier stays a fixed 0.6 | source-verified |
| New freshness clock | `info-state.ts#addInfoDays`, `adviceReadId` | each new paid read gets a new read id and a `current + 3` expiry; delivered signals get a fresh `signalExpiry` | source-verified |
| Repeatability guard | `subscribe` `hasActiveSubscription` / `MAX_SUBSCRIPTIONS` | one active record per catalog id; a second period requires expiry or cancel, then re-subscribe | source-verified |

## Technical support vs economic viability

- **Technical support: partially functional.** The accounting, freshness clock
  and repeat-period mechanics are source-verified. The product cannot be called
  functionally complete because 2 of 5 weather topics have no gate and the free
  sources cannot participate in a decision (PW-01, PW-02).
- **Economic viability: not verified.** Without a fixed-seed run the avoided
  loss cannot be measured. Source analysis shows the paid service's only
  priced benefit is avoiding a frost-damaged harvest or a loaf delay; the free
  `get_weather_forecast` tool already supplies the underlying forecast, so the
  2,000¢ buys an extra gate, not information. This does not establish
  profitability or loss for any seed and must not be read as a result.

## Outcome

**Not verified (economic)** — repeat mechanics pass in source; no fixed-seed
probe was performed, and the three-source comparison is blocked by PW-02.

Evidence class: `source-verified` for mechanics; no `runtime-probed` claim.

