# Custom combine harvest (`combine_harvest`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-01-custom-combine-harvest.md`
Evidence base: **source-only**. No runtime probe was authorised or performed. Recorded persona setup for any future probe: seed `42`, ruleset `realism_v1`, default standard-difficulty opening state (`createRun`, standard diversified farm), horizon 365 days (one crop year, week 30 in March).

## Overall verdict

**Partially functional** (technical support). **Economic result: not established.**

Technical support is broad: the service is exposed once, discoverable in three read surfaces, reachable in M/A/E, gated by external-labour policy, priced from a seeded physical pool, booked with a persisted locked cost, and settled at Night with one ledger posting and one standing adjustment. Two High findings keep it from fully functional:

- `CH-01` - the Night-settled booked harvest runs without the combine flag or grain-handling catalog, so moisture loss, shatter, rotor loss, cracked grain and dockage are systematically zero on the booked path while the immediate path pays them.
- `CH-02` - immediate hires never persist their crew-day drawdown, so repeated immediate hires in one week cannot exhaust the seeded pool.

The economic result cannot be established source-only: the 3,500c-8,750c/acre rate must be reconciled against delivered grain and NAV in a seeded 365-day run, and `CH-01`/`CH-02` distort any such run until fixed.

## Published terms (source-verified)

| Term | Value | Source |
|---|---|---|
| Service id | `combine_harvest` | `src/farmbench/engine/contractor-capacity.ts:32-42` |
| Display label | Custom combine harvest | `src/farmbench/engine/contractor-capacity.ts:45-57`; `src/farmbench/tools/registry/machinery.ts:426-436` |
| Base rate | 3,500c/acre | `src/farmbench/engine/contractor-capacity.ts:60-70` |
| Peak week | 30 | `src/farmbench/engine/contractor-capacity.ts:73-83` |
| Season spread | 3 weeks | `src/farmbench/engine/contractor-capacity.ts:86` |
| Base pool | 24 crew-days/week | `src/farmbench/engine/contractor-capacity.ts:89-99` |
| Ceiling | 2.5x = 8,750c/acre | `src/farmbench/engine/commercial-helpers.ts:13-29` |
| Cancellation | 25% of locked cost | `src/farmbench/engine/contractor-capacity.ts:102`; `src/farmbench/engine/coop-system.ts:559-572` |

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, service id and discovery | Fully functional (Low schema drift) | [01-identity-and-discovery.md](01-identity-and-discovery.md) |
| 2 | Real effect vs record | Partially functional (`CH-01`, `CH-03`) | [02-real-effect-vs-record.md](02-real-effect-vs-record.md) |
| 3 | Seasonal capacity windows | Partially functional (`CH-02`) | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) |
| 4 | Booking, lead time and capacity | Partially functional (`CH-02`, `CH-04`, `CH-05`) | [04-booking-lead-time-and-capacity.md](04-booking-lead-time-and-capacity.md) |
| 5 | Pricing, rate curve and reputation | Fully functional (Low `CH-06`, Medium `CH-04`) | [05-pricing-rate-curve-and-reputation.md](05-pricing-rate-curve-and-reputation.md) |
| 6 | Service quality and enabling gates | Partially functional (`CH-01`, `CH-07`) | [06-service-quality-and-enabling-gates.md](06-service-quality-and-enabling-gates.md) |
| 7 | Cancellation, penalties and failures | Fully functional (Medium `CH-08`) | [07-cancellation-penalties-and-failures.md](07-cancellation-penalties-and-failures.md) |
| 8 | Field, machinery and crew interaction | Fully functional (Low `CH-09`) | [08-field-machinery-crew-interaction.md](08-field-machinery-crew-interaction.md) |
| 9 | Settlement and NAV | Fully functional (Medium `CH-10`) | [09-settlement-and-nav.md](09-settlement-and-nav.md) |
| 10 | Standing and reputation | Fully functional (Low `CH-11`) | [10-standing-and-reputation.md](10-standing-and-reputation.md) |
| 11 | Observation and next enabling tool | Partially functional (`CH-12`) | [11-observation-and-next-tool.md](11-observation-and-next-tool.md) |
| 12 | Profit, invariants and repeatability | Not verifiable source-only | [12-profit-invariants-and-repeatability.md](12-profit-invariants-and-repeatability.md) |

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| CH-01 | High | Booked Night harvest omits `contractorCombine` and `grainHandling`; quality/loss parity is broken. |
| CH-02 | High | Immediate hires do not persist crew-day drawdown; the physical pool cannot starve from repeated immediate use. |
| CH-03 | Low | Immediate harvest charges without harvesting when the crops catalog is absent at invoke time. |
| CH-04 | Medium | `nextWeekWithCapacityFor` and market readouts ignore the physical pool cap at trusted standing. |
| CH-05 | Low | Documented 9-week booking scan is implemented as an 8-week horizon. |
| CH-06 | Low | Reputation-adjusted capacity feeds the rate curve, so standing also moves price. |
| CH-07 | Low | Bare `header` alias is read by the handler but absent from the exported schema. |
| CH-08 | Medium | An unaffordable forfeiture still removes the booking and costs 3 standing but posts no 25% penalty. |
| CH-09 | Low | `contractorSpec.startDay` is persisted but undeclared on `ScheduledItemState`. |
| CH-10 | Low | Booked-settlement harvest records no persisted work order; only a notice and field/inventory deltas remain. |
| CH-11 | Low | Forfeiture alerts name `spray_field` for every service, including combine harvest. |
| CH-12 | Low | Observation booking capacity and the spraying quote omit `yearIndex`; multi-year reads use year 0. |

The full evidence, fixes and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md); method and evidence classes are in [verification.md](verification.md).
