# Best time to engage

## Scope

With a 0-day lag and `ADVICE_FRESHNESS_DAYS = 3`, the paid forecast is only
useful for three days; best practice is to buy it on the morning of a work
window. Check the agent can see the fee, accuracy, freshness and the free
alternatives before subscribing and that a stale forecast is rejected.

## Evidence matrix

| Gate | Public surface / source symbol | Verified behaviour | Evidence class |
|---|---|---|---|
| Freshness constant | `src/farmbench/tools/registry/info-advice.ts#ADVICE_FRESHNESS_DAYS` | `3`; published as `freshnessDays` in the free report and in every paid response | source-verified |
| Read expiry | `info-advice.ts` (`expiresAt = addInfoDays(current, 3)`) | purchase on day D expires on day D+3 (inclusive, see `info-state.ts#infoNotExpired`) | source-verified |
| Stale read rejected | `get_advice` with `adviceReadId` → `staleRead` → `infoNotExpired` | returns code `STALE_ADVICE` with the read id, expiry and `enablingTool: 'get_advice'`, before any charge | source-verified |
| Stale signal rejected | `market-advice.ts#adviceSaleDecision` → `adviceSignalFresh` | returns `STALE_ADVICE` when the delivered signal expiry has passed | source-verified |
| Caller cannot set expiry | `info-advice.ts` handler | `expiresAt` is computed from the clock; the closed `inputSchema` also has no expiry key | source-verified |
| Fee visible | free `get_advice` (`sources`), `Observation.info.adviceSources` | `costCents: 2000`, plus accuracy `0.82`, bias `0.01`, lag `0`, ownerHours `0` | source-verified |
| Free alternatives visible | same | `extension_bulletin` and `neighbour_coffee` rows in the same list, plus the `weather_premium` 18,000¢ subscription with its covered-source/waiver metadata | source-verified |
| 0-day delivery | `info-advice.ts` + `market-advice.ts#advanceAdviceNight` | request is staged with `dueAt = current day`, but is only resolved in the Night finance pass | source-verified (finding PW-17) |
| Warning before lapse | `info-state.ts#adviceAlerts` → `observe-alerts.ts` | reads within 2 days of expiry surface as `event` alerts naming `get_advice`; expired reads surface once as stale | source-verified |

## Analysis

- The three-day clock is consistent across the retained read
  (`adviceReads[].expiresAt`), the delivered signal (`signalExpiry`) and the
  observation alerts. A stale read or stale signal reference cannot be
  relabelled fresh; the id and date are server-derived from the seed, year, day,
  source and topic.
- Best practice is therefore to buy the frost signal the day before the planned
  harvest: the read is for `day+1`, the signal is published at Night, and it
  remains usable for the next three calendar days.
- The "0-day lag" is not literally same-day decision-usable: because resolution
  happens in `advanceAdviceNight` (Night), an agent buying at morning of a work
  window cannot pass that `signalRef` to a harvest order that same day. This is
  finding PW-17, not a freshness breach.
- Discovery is complete before spending: the free report and the observation
  both disclose the fee, accuracy, bias, freshness and the free alternatives.

## Outcome

**Pass (with PW-17 caveat)** — freshness and pre-purchase disclosure are
implemented; the effective lag is one tick rather than zero.

Evidence class: `source-verified`. Runtime path not re-probed.

