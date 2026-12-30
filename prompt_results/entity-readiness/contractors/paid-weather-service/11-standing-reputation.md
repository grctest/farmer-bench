# Standing and reputation

## Scope

Verify whether subscribing moves any standing or reputation band; if the
relationship is standing-neutral, flag it explicitly. Check that any claimed
effect has a live caller and that the free alternatives do not silently carry a
paid-service reputation bonus.

## Evidence matrix

| Gate | Public surface / source symbol | Verified behaviour | Evidence class |
|---|---|---|---|
| Advice read standing effect | `get_advice` response | `standingEffect: 'none'` in both the report and every paid response; `standing` field is the *farm's own* advisor rating derived from cash/debt, not a counterparty reputation | source-verified |
| Subscription standing effect | `info-economy.ts` `subscribe` | no reputation mutation; the subscription record carries only contract terms (kind, expiry, noise, covered ids, lag reduction) | source-verified |
| Reputation readers | `buyer-standing.ts`, `reputation.ts` | neither imports nor reads `extendedSystems.infoNetwork` for advice purchases; no standing band enters `get_advice` pricing | source-verified |
| Free alternatives | `extension_bulletin`, `neighbour_coffee` | identical neutral handling; no reputation difference from the paid source | source-verified |
| Claimed effect with a live caller | none | no consumer anywhere reads a "weather service reputation" field | source-verified |

## Flagged relationship

Buying `paid_weather_service` (or `weather_premium`) is **standing-neutral**.
It moves neighbour/counterparty reputation zero points; the only "standing"
number published in `get_advice` is `advisorAdvice`'s own farm-health rating,
which is derived from `finance.cashCents`, `debtCents` and
`operatingLineCents` and does not change the price or gate. No free alternative
carries a paid-service reputation bonus.

## Outcome

**Pass (explicitly standing-neutral)** — no claimed effect, no live caller, and
no hidden fee or gate from standing.

Evidence class: `source-verified`. Runtime path not re-probed.

