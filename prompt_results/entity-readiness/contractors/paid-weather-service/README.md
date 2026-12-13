# Paid weather service (`paid_weather_service`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-24-paid-weather-service.md`
Evidence base: **source-verified** only; no runtime probe, no test suite, no live provider. Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. Not executed.

## Overall verdict

**Partially functional (technical).** The weather provider is real and mostly consequential: its published row is 0.82 accuracy / 0.01 bias / 2,000c / 0-day lag / 0 owner-hours; the multiplier chain (`sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate`) is computed from state; forecasts come from the seeded weather engine; frost blocks harvest from an active paid read; and a delivered storm signal blocks work when referenced. The residual gap is that the heat topic is advisory only (`advisoryOnly`, `heatRisk`) with no work gate (PW-01). The prompt's framing of the 2,000c as a subscription is inaccurate: it is a per-read visit fee, waived by the separate 18,000c `weather_premium` subscription.

**Economic result: not established.** The marginal value of 0.82 accuracy over the free 0.78 bulletin at 2,000c per read was not measured; no fixed-seed run was performed.

## Stage matrix

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, service ID, discovery | Functional | `PUBLISHED_ADVICE_SOURCES` row (`info-network.ts:126-134`); free alternatives distinct (`:66-74`, `:54-64`) |
| 2 | Does vs records | Functional | frost gate (`registry-work-orders.ts:676-707`), storm gate (`:603-646`) |
| 3 | Best time to engage | Functional | 0-day lag, 3-day freshness, stale read rejected |
| 4 | Worst time and freshness | Functional | freshness enforced; paid forecast cannot override actual weather |
| 5 | Booking, lead time, capacity | Functional | day/topic dedupe; 0 owner-hours; no capacity limit |
| 6 | Pricing and reputation | Functional | 2,000c from the source; subscription waiver state-derived; no standing override |
| 7 | Service quality and gates | Partially functional | accuracy/bias and multipliers applied; heat topic ungated (PW-01) |
| 8 | Cancellation, penalties, failure | Functional | specific codes; subscription lapse is non-destructive |
| 9 | Interactions | Functional | weather work-window decisions, sensors and cash only |
| 10 | Settlement, ledger, NAV | Functional | fee posts once; subscription cost once per term |
| 11 | Standing and reputation | Functional (neutral, documented) | no standing effect (PW-04) |
| 12 | Profit and repeatability | Not established | no fixed-seed run |
| 13 | Invariants and durability | Functional | info state bounded and persisted; invariant hub |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| PW-01 | Medium | Heat advice is advisory-only; no work-order gate consumes it |
| PW-02 | Low | The 2,000c is a per-read fee, not a subscription; the real subscription is 18,000c/year |
| PW-03 | Low | Frost is gated automatically from a paid read, while storm requires the agent to pass a signalRef |
| PW-04 | Low | Subscribing is standing-neutral; no seller conflict |

Full detail: `findings-and-fixes.md`.

## Evidence legend

- **source-verified** - read from current source in this workspace.
- **committed-artifact** - a checked-in document or baseline, not current behaviour by itself.
- **runtime-probed** - an authorized dispatcher run; **none in this audit**.
- **historical** - an older report or prompt premise; used only as a pointer.

## Files

`README.md` (index), `stage-01-identity-discovery.md` ... `stage-13-invariants-durability.md`, `findings-and-fixes.md`, `verification.md`.
