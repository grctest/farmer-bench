# Custom planting (`plant` custom-hire service) — individual-entity audit

**Audit scope.** One hireable service only: `service: 'plant'` in the regional custom-hire contractor market. Everything about fields, seed, crops, soil temperature, owned planters/operators, weather, ledger and scoring is in scope only where the `plant` hire depends on it. `drill`, `till`, `tiling`, `combine_harvest`, `spraying`, custom baling/haulage and owned-machine audits are explicitly out of scope.

**Method and evidence policy.** Source-first. All design docs in `lat.md/*.md` (non-test, non-cache), root `README.md` and `CHANGELOG.md` were read first; reality was then re-derived from `src/` before consulting any prior audit. No `bun test`, no full check chain, no live provider, and **no dispatcher probes were authorized or run**. Every material claim below is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`; there is **no runtime-probed claim in this audit**. Recorded persona/ruleset/opening scenario/horizon for source-derived reasoning: fixed seed `farmbench` default in publish reads where no seed is supplied, `standard` ruleset, default opening farm, single 365-day season; no seed-1 profitability is assumed.

## Verdicts

| Dimension | Result |
|---|---|
| **Overall** | **Partially functional** (source-only; runtime not re-probed) |
| **Technical support** | Partially supported: identity, constants, 8-week quote surface, capacity/rate math, phase and external-labour gating, immediate-use rejection and 25% cancellation are source-verified; the honoured-booking enabling/settlement loop is not source-verified as a closed loop and contains a Night plant-effect bypass, an uncaught-tick-throw path, and fractional-acre crash paths. |
| **Economic viability** | **Not verifiable** from source alone and not established by any seed. Source arithmetic proves multiple mis-settlements: full cost can be charged with no stand, cancelled penalty can be expired away, honoured booked planting awards no `+2`, and a stand can be written without a second seed draw. |

## Findings summary

12 findings: **Critical 3, High 5, Medium 3, Low 1**. Full ranking, exact fixes and positive/negative regression scenarios are in `findings-and-fixes.md`.

## Documents

| File | Contents |
|---|---|
| `stage-01-identity-and-discovery.md` | §3.1 service ID, `CONTRACTOR_SERVICES`, schema/registration, 8-week quotes, `contractorSource`, external-labour hiding, `plant` vs `drill` |
| `stage-02-what-it-does-vs-records.md` | §3.2 enabling-tool case: immediate use rejected → `plant_field`; no stand from hire alone; paid-no-stand paths |
| `stage-03-seasonal-capacity-windows.md` | §3.3 week-6 peak, 3-week spread, 30×0.85–1.15 pool, booked share, capacity/soil-temp slot scan |
| `stage-04-booking-lead-time-capacity.md` | §3.4 9-week scan, field/phase/acres/crewDays checks, `CONTRACTOR_UNAVAILABLE`, persisted booking, enabling consumption |
| `stage-05-pricing-rate-reputation.md` | §3.5 rate curve, 8000¢ ceiling, quote floor, offered-rate gate, reputation factor |
| `stage-06-quality-and-enabling-gates.md` | §3.6 seed availability, soil-temperature gate, stand quality persistence, recovery after blocked planting |
| `stage-07-cancellation-and-failures.md` | §3.7 25% penalty, −3 standing, all named rejection paths, rebooking path |
| `stage-08-interactions.md` | §3.8 field/herds/machines/staff, rotation memory, service separation |
| `stage-09-settlement-ledger-nav.md` | §3.9 `contractor_expense`, cash, NAV, single charge, tick/year persistence |
| `stage-10-standing-reputation.md` | §3.10 +2/−3, score persistence into next booking and observation |
| `stage-11-observation-and-alerts.md` | §3.11 `buildObservation`/`runTick` disclosures, enabling rejection, actionable alerts |
| `stage-12-profit-invariants-repeatability.md` | §3.12 full-season reconciliation, guard paths, repeat season, technical vs economic split |
| `findings-and-fixes.md` | Ranked C/H/M/L findings, exact symbol fixes, positive + negative regressions |
| `verification.md` | Gate-by-gate results, source-symbol index, evidence classes, explicit non-claims |

## Scope guardrails honoured

No source, test, catalog, config or `lat.md/` file was modified. No sibling audit folder was written to or modified. `plans/` and `deferred/` were not consulted for status.
