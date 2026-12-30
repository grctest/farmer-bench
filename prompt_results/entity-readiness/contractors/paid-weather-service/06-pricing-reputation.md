# Pricing and reputation

## Scope

Verify the 2,000¢ fee is fixed and not caller-adjustable, that accuracy 0.82 /
bias 0.01 and the free alternatives' 0.78 / 0.55 shape quality, and that the
multiplier chain `sensorMultiplier × subscriptionMultiplier ×
adviceQualityMultiplier × adjustedRiskRate` is computed from state. Check no
standing band can mint a free subscription or bypass the fee.

## Evidence matrix

| Gate | Public surface / source symbol | Verified behaviour | Evidence class |
|---|---|---|---|
| Fixed fee | `PUBLISHED_ADVICE_SOURCES` `costCents: 2000` | `visitCostCents = advisedVisitCostCents(source.id, source.costCents, subscriptionRecords, current)`; no caller argument can change it | source-verified |
| Schema rejects price | `get_advice` `inputSchema` (`additionalProperties: false`) | no fee/cost key is declared; a caller price is a validation error | source-verified |
| Waiver authority | `info-subscriptions.ts#advisedVisitCostCents` | only an active `weather_premium` subscription covering `paid_weather_service` makes the fee 0 (costs 18,000¢ for 365 days) | source-verified |
| Subscription cost/waiver fixed | `SUBSCRIPTION_CATALOG` | `weather_premium` 18,000¢, `noiseMultiplier 0.6`, `coveredSourceIds: ['paid_weather_service']`; `subscribe` rejects a caller `noiseMultiplier`/`noise_multiplier` with `VALIDATION_ERROR` | source-verified |
| Paid quality | `info-network.ts#adviceQualityMultiplier` | `adviceBiasScore(0.82, 0.01) = 0.81`, conflict 1 → `0.81` | source-verified |
| Free quality | same | `extension_bulletin` → `0.76`; `neighbour_coffee` → `0.47` | source-verified |
| Multiplier chain | `info-advice.ts` `get_advice` | `Math.max(0.15, Math.min(1, sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier(source.id) * adjustedRiskRate(1, knowledgeFlags)))` | source-verified |
| Sensor multiplier | `info-sensors.ts#weatherSensorMultiplier` | `farm_weather_station` (noise 0.5) active → 0.5, floored at 0.15 | source-verified |
| Subscription multiplier | `info-subscriptions.ts#adviceSubscriptionMultiplier` | covered source only; `weather_premium` 0.6; uncovered source keeps 1 | source-verified |
| Knowledge-flag term | `info-network.ts#adjustedRiskRate` | multiplies `1 - reduction` for each held flag; no flag → 1 | source-verified |
| No standing bypass | full `get_advice` / `subscribe` handlers | neither reads or writes standing; there is no standing-based fee waiver | source-verified |
| Fee posts once | `get_advice` → `postLedgerEntry('Advice visit: ...')` | single balanced debit `professional_fees` / credit `cash`, only after all rejection checks | source-verified |

## Analysis

- The 2,000¢ fee is a constant row in the published table and is read from the
  row; the schema and dispatcher do not admit a price override.
- The only zero-cost path is an active, prepaid, source-covering subscription,
  and the subscription is fixed at the catalog price. A standing band does not
  enter either calculation.
- The chain is fully state-derived and clamps at 0.15, so a stack of hardware
  and subscriptions never narrows error to zero.

## Outcome

**Pass** — pricing is fixed and the multiplier chain is computed from state.

Evidence class: `source-verified`. Runtime path not re-probed.

