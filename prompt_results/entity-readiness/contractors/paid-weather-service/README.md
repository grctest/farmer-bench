# Paid weather service information-provider audit (`paid_weather_service`)

Fixed audit parameters (recorded, **not executed**): seed `farmbench-audit-paid-weather-service-01` (carried forward from the prior pass as a recorded parameter), ruleset `standard`, opening `buildStartingState(catalog)` on the default home-place farm (day 1, year 0), horizon 365 days / 4 phases / 1,460 ticks.

No runtime probe was performed. `bun test`, the full check chain, a live model provider and a fixed-seed dispatcher probe were forbidden by the operator. Every claim in this report is **source-verified** from the current tree unless explicitly labelled **committed-artifact** (the `lat.md/` design docs and `README.md`/`CHANGELOG.md`, treated as intent, not proof), **historical** (the earlier report in this folder or the prompt's own implementation notes), or **not re-probed**. Source arithmetic can establish a defect or an impossibility; it cannot establish that a dispatcher path succeeds.

## Overall verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The identity, six weather topics, fidelity chain, fee posting, freshness clock, Night signal delivery, storm/frost work-order gates and standing neutrality are all live. Heat and cold never gate work, the frost gate decides on a different persisted number than the observation it shows the agent, and the delivered-weather-signal seam is outside the advice invariant and observation surfaces.
- **Economic: Not established.** The base point forecast is free (`get_weather_forecast`), and the engine already gates frost from seeded truth and storm from the cached work window at no cost. The 2,000¢ per-visit fee and the 18,000¢/year `weather_premium` subscription therefore buy a tighter band and an extra (sometimes false) block, not a unique weather-loss avoidance. No fixed-seed 365-day run was executed, and one seed cannot establish entity profitability.

## Finding counts

**Critical 0 · High 4 · Medium 4 · Low 3 (11 total).** See [findings-and-fixes.md](findings-and-fixes.md).

## Documents

| Stage (prompt section 3) | Document | Result |
|---|---|---|
| 1 Identity, service ID and discovery | [01-identity-service-discovery.md](01-identity-service-discovery.md) | Pass |
| 2 What it actually does versus what it only records | [02-real-effect-vs-record.md](02-real-effect-vs-record.md) | Partial |
| 3 Best time to engage | [03-best-time-to-engage.md](03-best-time-to-engage.md) | Pass |
| 4 Worst time to engage and freshness consequences | [04-worst-time-freshness.md](04-worst-time-freshness.md) | Partial |
| 5 Booking, lead time and capacity | [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) | Pass |
| 6 Pricing and reputation | [06-pricing-reputation.md](06-pricing-reputation.md) | Pass |
| 7 Service quality and gates | [07-service-quality-gates.md](07-service-quality-gates.md) | Partial |
| 8 Cancellation, penalties and failure modes | [08-cancellation-failure-modes.md](08-cancellation-failure-modes.md) | Partial |
| 9 Interaction with fields, herds, machines and staff | [09-interactions.md](09-interactions.md) | Pass (with caveat) |
| 10 Settlement, ledger and NAV | [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) | Pass |
| 11 Standing and reputation | [11-standing-reputation.md](11-standing-reputation.md) | Pass |
| 12 Profit and repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Not verifiable at runtime; economic not established |
| 13 Invariants, guard paths and 365-day durability | [13-invariants-durability.md](13-invariants-durability.md) | Partial (365-day run not re-probed) |

## Headline findings

- **PW-H1 (High):** the harvest frost gate reads the raw `AdviceRead.minTempC` forecast point; the accuracy/bias/fidelity chain only changes the displayed `observation.value` and band, so fidelity never changes the plant/spray/harvest decision.
- **PW-H2 (High):** `heat` and `cold` are advertised as decision-usable work-window signals but `heatRisk` is an `advisoryOnly` view and `cold` has no gate at all.
- **PW-H3 (High):** the storm work-order gate thresholds a noise-perturbed scalar at `>= 1`; a true storm paid read rounds below the threshold for roughly half the noise range, so the paid signal can fail to warn.
- **PW-H4 (High):** the paid service is dominated by free substitutes (free 7-day forecast, engine-derived frost gate, cached lightning gate, free bulletin/coffee reads), so the 2,000¢ fee has no demonstrated unique decision value.

Preserved prior finding ids from the earlier report in this folder are historical leads only: **PW-01** (frost gate — partly resolved, see [verification.md](verification.md#resolved-since-prior-audit)) and **PW-02** (delivered signal — see the same section). The prior report's `WX-A1` is superseded.

Method, evidence classes and resolved-since-prior-audit: [verification.md](verification.md).
