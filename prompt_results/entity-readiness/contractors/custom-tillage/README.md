# Custom tillage (`till`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-07-custom-tillage.md`
Evidence base: **source-only**. No runtime probe. Recorded setup for a future probe: seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Overall verdict

**Partially functional** (technical support). **Economic result: not established.**

The service is exposed once, discoverable, phase-gated, capacity-bounded, and performs a real field operation through `applyFieldOperationCompletion` on both the immediate and booked paths. No-till fields are refused at hire time and skipped without charge at Night; frozen/saturated fields are refused or deferred. Findings:

- `TL-01` (High) - immediate hires never persist crew-day drawdown, so the contested spring pool cannot starve from the agent's own immediate use.
- `TL-02` (Medium) - the hired till order carries no `till_soil` effect data (depth/passes), so seedbed quality is never stamped and the pass runs the bare default branch, unlike the direct work-order path.
- `TL-03` (Medium) - published next-week hints can exceed bookable capacity at trusted standing.
- `TL-04` (Medium) - an unaffordable forfeiture escapes the 25% cash penalty.
- `TL-09` (Low) - `lat.md` publishes peak week 6 for till while the source owns 5.

## Published terms (source-verified)

| Term | Value | Source |
|---|---|---|
| Service id | `till` | `src/farmbench/engine/contractor-capacity.ts:32-42` |
| Display label | Custom tillage | `src/farmbench/engine/contractor-capacity.ts:45-57` |
| Base rate | 2,500c/acre | `src/farmbench/engine/contractor-capacity.ts:60-70` |
| Peak week | 5 | `src/farmbench/engine/contractor-capacity.ts:73-83` |
| Season spread | 3 weeks | `src/farmbench/engine/contractor-capacity.ts:86` |
| Base pool | 30 crew-days/week | `src/farmbench/engine/contractor-capacity.ts:89-99` |
| Ceiling | 2.5x = 6,250c/acre | `src/farmbench/engine/commercial-helpers.ts:13-29` |
| Cancellation | 25% of locked cost | `src/farmbench/engine/contractor-capacity.ts:102`; `src/farmbench/engine/coop-system.ts:559-572` |

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, service id and discovery | Fully functional | [01-identity-and-discovery.md](01-identity-and-discovery.md) |
| 2 | Real effect vs record | Partially functional (`TL-02`) | [02-real-effect-vs-record.md](02-real-effect-vs-record.md) |
| 3 | Seasonal capacity windows | Partially functional (`TL-01`) | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) |
| 4 | Booking, lead time and capacity | Partially functional (`TL-01`, `TL-03`, `TL-05`) | [04-booking-lead-time-and-capacity.md](04-booking-lead-time-and-capacity.md) |
| 5 | Pricing, rate curve and reputation | Fully functional (Low `TL-06`) | [05-pricing-rate-curve-and-reputation.md](05-pricing-rate-curve-and-reputation.md) |
| 6 | Quality and enabling-tool gates | Partially functional (`TL-02`, Low `TL-10`) | [06-quality-and-enabling-tool-gates.md](06-quality-and-enabling-tool-gates.md) |
| 7 | Cancellation, penalties and failures | Fully functional (Medium `TL-04`) | [07-cancellation-penalties-and-failures.md](07-cancellation-penalties-and-failures.md) |
| 8 | Field, herd, machine and staff interaction | Fully functional (Low `TL-08`) | [08-field-herd-machine-staff-interaction.md](08-field-herd-machine-staff-interaction.md) |
| 9 | Settlement and NAV | Fully functional | [09-settlement-and-nav.md](09-settlement-and-nav.md) |
| 10 | Standing and reputation | Fully functional | [10-standing-and-reputation.md](10-standing-and-reputation.md) |
| 11 | Observation and next enabling tool | Partially functional (`TL-07`, `TL-09`) | [11-observation-and-next-tool.md](11-observation-and-next-tool.md) |
| 12 | Profit, invariants and repeatability | Not verifiable source-only | [12-profit-invariants-and-repeatability.md](12-profit-invariants-and-repeatability.md) |

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| TL-01 | High | Immediate hires do not draw the physical pool. |
| TL-02 | Medium | Hired till runs without `till_soil` effect data; no seedbed quality stamp. |
| TL-03 | Medium | Published next-week hint exceeds bookable capacity at trusted standing. |
| TL-04 | Medium | Unaffordable forfeiture avoids the 25% cash penalty. |
| TL-05 | Low | Documented 9-week scan is an 8-week horizon. |
| TL-06 | Low | Standing indirectly lowers the rate. |
| TL-07 | Low | Observation booking capacity omits `yearIndex`. |
| TL-08 | Low | `contractorSpec.startDay` persisted but undeclared. |
| TL-09 | Low | `lat.md` peak-week documentation says 6 for till; source is 5. |
| TL-10 | Low | A till settlement fault surfaces a `plant_field` notice. |

Full evidence: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
