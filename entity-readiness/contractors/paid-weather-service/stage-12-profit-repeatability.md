# Stage 12 — Profit and repeatability

**Gate verdict:** Repeatable = pass technically, **economically = fail / not verifiable**. **Stage: not functional** as an economic loop.

## Question

Can 2,000¢ be reconciled against an avoided weather loss in a fixed-seed season across all three sources, and does a second subscription period work with fresh advice and a new freshness clock?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Fee reconciled against avoided weather loss | **Not possible from source** — no avoided-loss channel from advice; no paid-service counterfactual | grep `paid_weather_service` in `src/`, `tests/`, `scripts/`, `docs/` → only two catalog definitions | source-verified |
| Second subscription period works | Technically yes — expiry by absolute day, `hasActiveSubscription` allows re-subscribe after expiry | `info-subscriptions.ts#infoNotExpired:212-221,#hasActiveSubscription:138-147`; `info-economy.ts:436-448` | source-verified |
| New freshness clock on second period | **Does not hold** — no freshness clock exists to reset | `info-advice.ts:264-265` (label only) | source-verified |
| Three sources compared economically | No paid-service ROI evidence; reference driver never calls advice tools | `docs/reference/scripted-year-baseline.json`; `runner/scripted.ts` (grep: no `get_advice`/`subscribe`) | committed-artifact + source-verified |
| Free substitutes dominate | Holds — actual 7-day forecast and work-window read are free | `observe.ts#get_weather_forecast:422-503`; `registry/work-windows.ts:18-61` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `subscribe`, `get_advice`, `get_subscriptions`, `get_weather_forecast` | respective registry entries | source-verified |
| Registration / availability | Paid tools always available; free substitutes always available | `registry.ts#availableToolsForState:498-517` | source-verified |
| Handler | Paid: 2,000¢/visit or 18,000¢/year; free: no fee | `info-advice.ts:113-128`; `info-economy.ts:456-465`; `observe.ts:431-503` | source-verified |
| Engine mutation | Only fee/counters for paid; free substitutes do not mutate state | `info-advice.ts:226-252`; `observe.ts:493-503` | source-verified |
| Scheduler / Night caller | No advice consumer; weather/work-window systems run regardless of purchase | `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`; `work-windows.ts:104-119` | source-verified |
| Persisted state / invariants | Subscription expiry crosses year boundary via absolute-day arithmetic | `info-state.ts#addInfoDays:195-205,#infoNotExpired:212-221` | source-verified |
| Observation / alert | No ROI, spend or decision-attribution readout | `info-value.ts#infoValueToolEntries` (no ROI seam); historical `information-roi-farmer` F6 | source-verified + historical |
| Ledger / NAV settlement | Fee reduces cash/NAV once; no compensating credited value | `info-advice.ts:208-224`; `scoring.ts:508` | source-verified |

## Findings

- **PWS-04 (High)**: free `get_weather_forecast` + `manage_work_windows` provide the decision-relevant weather data the paid service is supposed to sell; no positive ROI channel exists.
- **PWS-03 (Critical)**: no decision/settlement consumer of the paid read, so any fee is a pure cost.
- **PWS-12 (Medium)**: no test or lens references `paid_weather_service`/`weather_premium`; economic viability is unmeasured even by proxy.

## Verdict detail

Technical support: **Not functional**. Economic viability: **Not verifiable** (no authorized runtime season); structurally **negative ROI** because the paid output is a cash-derived scalar available for free in more useful form elsewhere. Seed-1/seed-3 reference profitability is a whole-farm scripted result and must not be attributed to this provider.

Runtime: **not re-probed**.
