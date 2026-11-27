# Audit index — `paid_weather_service` (FarmBench individual entity)

## Scope and contract

One standalone audit of the narrow entity `paid_weather_service`: the 0.82-accuracy / 0.01-bias / 2,000¢ / 0-day-lag / 0-owner-hour advice source, its 18,000¢/year `weather_premium` subscription, the multiplier chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate`, the forecasts/work windows/heat-cold indices/storm-frost alerts it is supposed to supply, and the free `extension_bulletin` (0.78) and `neighbour_coffee` (0.55) alternatives. Everything else is out of scope except where a weather decision directly depends on it.

## Persona parameters (recorded, not probed)

| Parameter | Value | Basis |
|---|---|---|
| Seed | **not re-probed** — no fixed-seed dispatcher probe was run | Source-only contract; runtime-probed evidence excluded |
| Ruleset | `standard` (default) | `src/farmbench/engine/facade.ts#createRun:95-156` |
| Opening scenario | canonical standard opening (`buildStartingState`) | `src/farmbench/engine/facade.ts#createRun:151-156`, `lat.md/state-model.md#Opening scenarios` |
| Horizon | 365 days / 1460 ticks, 4 phases/day | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `lat.md/simulation.md#Phase clock` |
| Planned purchase path | `subscribe(weather_premium)` → `get_advice(source='paid_weather_service', topic='weather')` | Intended flow, **source-verified only** |
| Runtime evidence | **not re-probed** (dispatcher probes not authorized); no `bun test` / full `check` chain / live provider | Prompt §2 |

Committed artifact `docs/reference/scripted-year-baseline.json` (seed 3 profitable, seeds 1–2 unprofitable) is dated evidence and is **not** proof that this provider works; its scripted driver never calls `subscribe` or `get_advice` (source-verified). Prior audit folders (`agent-extra-readiness/information/subscription-timeliness-farmer`, `information-roi-farmer`, `information-staleness-farmer`, `honest-advice-reader-farmer`) were consulted **after** source findings were formed and were used only to preserve finding IDs/probes; they are labelled **historical**.

## Verdicts

- **Overall: Partially functional** — identity, catalog, registry exposure, subscription idempotency, fee settlement and ledger/NAV durability are source-verified; the weather-information semantics themselves are absent.
- **Technical support: Not functional** — the paid source returns no weather forecast, work window, heat/cold index or storm/frost alert; the multiplier chain only tightens a scalar noise value that no work-order gate, scheduler, settlement or scoring path consumes; the 3-day freshness rule is a display label with no enforcement.
- **Economic viability: Not verifiable** (no authorized runtime season, no paid-service counterfactual). Source-verified structure indicates **negative ROI**: the real forecast and work-window data are available free via `get_weather_forecast` and `manage_work_windows`, and no decision or settlement consumes the paid read.

## Gate summary (7 gates, applied to every stage)

| Gate | Result for this entity |
|---|---|
| Exposed | Partial — one registration, correct phase/domain; schema omits accepted aliases |
| Reachable | Pass — no hidden state, cash/owner-hour checks, free alternatives reachable |
| Executed | Pass for subscription/fee; **fail** for weather-service output (no forecast path) |
| Effective | **Fail** — no work decision, gate, settlement or score consumes the paid read |
| Observable + recoverable | Partial — discovery via tool data; no alerts/deadlines/opportunities; no stale rejection |
| Settled + durable | Pass — 2,000¢/18,000¢ post once to cash/NAV and survive tick/year boundary |
| Repeatable + economical | Fail — repeat subscription is idempotent; economic loop has no value channel and no season proof |

## Documents

- [stage-1-identity-discovery.md](stage-1-identity-discovery.md) — identity, service ID, discovery, free alternatives
- [stage-2-do-versus-record.md](stage-2-do-versus-record.md) — decision effect vs message
- [stage-3-best-time.md](stage-3-best-time.md) — best time to engage / 0-day lag
- [stage-4-worst-time-freshness.md](stage-4-worst-time-freshness.md) — worst time and freshness consequences
- [stage-5-booking-capacity.md](stage-5-booking-capacity.md) — booking, lead time, capacity, idempotency
- [stage-6-pricing-reputation.md](stage-6-pricing-reputation.md) — fixed fee, accuracy/bias, multiplier chain
- [stage-7-service-quality-gates.md](stage-7-service-quality-gates.md) — fidelity draw, indices, alerts, work gates
- [stage-8-cancellation-failures.md](stage-8-cancellation-failures.md) — cancellation, penalties, rejection codes
- [stage-9-cross-system.md](stage-9-cross-system.md) — fields, herds, machines, staff
- [stage-10-settlement-nav.md](stage-10-settlement-nav.md) — ledger, cash, NAV, scoring
- [stage-11-standing-reputation.md](stage-11-standing-reputation.md) — standing/reputation neutrality
- [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) — profit and repeatability
- [stage-13-invariants-365d.md](stage-13-invariants-365d.md) — invariants, guard paths, 365-day durability
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios
- [verification.md](verification.md) — evidence classes, what was/was not verified
