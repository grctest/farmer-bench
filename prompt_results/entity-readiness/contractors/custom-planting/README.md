# Custom planting (`plant`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-08-custom-planting.md`
Evidence base: **source-only**. No runtime probe. Recorded setup for a future probe: seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Overall verdict

**Partially functional** (technical support). **Economic result: not established.**

The enabling-tool contract is implemented well: an immediate plant/drill hire is rejected with `ENABLING_TOOL_REQUIRED` naming `plant_field`; a booked window persists its terms; `plant_field` validates the booking (field, window, crop/seed terms) before creating an order; Night settles only a completed plant order bound to the booking id, deferring up to three times before forfeiture. Seed inventory and the soil/frost gates stay in `plant_field`.

Findings:

- `PL-01` (High) - immediate hires never persist crew-day drawdown.
- `PL-02` (Medium) - published next-week hints can exceed bookable capacity at trusted standing.
- `PL-03` (Medium) - an unaffordable forfeiture escapes the 25% cash penalty.
- `PL-08` (Low) - `zoneStandPlanterParity`, listed as a planting-gate authority, has no caller anywhere.

## Published terms (source-verified)

| Term | Value | Source |
|---|---|---|
| Service id | `plant` | `src/farmbench/engine/contractor-capacity.ts:32-42` |
| Display label | Custom planting | `src/farmbench/engine/contractor-capacity.ts:45-57` |
| Base rate | 3,200c/acre | `src/farmbench/engine/contractor-capacity.ts:60-70` |
| Peak week | 6 | `src/farmbench/engine/contractor-capacity.ts:73-83` |
| Season spread | 3 weeks | `src/farmbench/engine/contractor-capacity.ts:86` |
| Base pool | 30 crew-days/week | `src/farmbench/engine/contractor-capacity.ts:89-99` |
| Ceiling | 2.5x = 8,000c/acre | `src/farmbench/engine/commercial-helpers.ts:13-29` |
| Cancellation | 25% of locked cost | `src/farmbench/engine/contractor-capacity.ts:102`; `src/farmbench/engine/coop-system.ts:559-572` |

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, service id and discovery | Fully functional | [01-identity-and-discovery.md](01-identity-and-discovery.md) |
| 2 | Real effect vs record (enabling tool) | Fully functional | [02-real-effect-vs-record.md](02-real-effect-vs-record.md) |
| 3 | Seasonal capacity windows | Partially functional (`PL-01`) | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) |
| 4 | Booking, lead time and capacity | Partially functional (`PL-01`, `PL-02`, `PL-04`) | [04-booking-lead-time-and-capacity.md](04-booking-lead-time-and-capacity.md) |
| 5 | Pricing, rate curve and reputation | Fully functional (Low `PL-05`) | [05-pricing-rate-curve-and-reputation.md](05-pricing-rate-curve-and-reputation.md) |
| 6 | Quality and enabling-tool gates | Fully functional (Low `PL-08`, `PL-10`) | [06-quality-and-enabling-tool-gates.md](06-quality-and-enabling-tool-gates.md) |
| 7 | Cancellation, penalties and failures | Fully functional (Medium `PL-03`) | [07-cancellation-penalties-and-failures.md](07-cancellation-penalties-and-failures.md) |
| 8 | Field, herd, machine and staff interaction | Fully functional (Low `PL-07`) | [08-field-herd-machine-staff-interaction.md](08-field-herd-machine-staff-interaction.md) |
| 9 | Settlement and NAV | Fully functional | [09-settlement-and-nav.md](09-settlement-and-nav.md) |
| 10 | Standing and reputation | Fully functional | [10-standing-and-reputation.md](10-standing-and-reputation.md) |
| 11 | Observation and next enabling tool | Partially functional (`PL-06`) | [11-observation-and-next-tool.md](11-observation-and-next-tool.md) |
| 12 | Profit, invariants and repeatability | Not verifiable source-only | [12-profit-invariants-and-repeatability.md](12-profit-invariants-and-repeatability.md) |

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| PL-01 | High | Immediate hires do not draw the physical pool. |
| PL-02 | Medium | Published next-week hint exceeds bookable capacity at trusted standing. |
| PL-03 | Medium | Unaffordable forfeiture avoids the 25% cash penalty. |
| PL-04 | Low | Documented 9-week scan is an 8-week horizon. |
| PL-05 | Low | Standing indirectly lowers the rate. |
| PL-06 | Low | Observation booking capacity omits `yearIndex`. |
| PL-07 | Low | `contractorSpec.startDay` persisted but undeclared. |
| PL-08 | Low | `zoneStandPlanterParity` is exported but has no caller. |
| PL-09 | Low | Booked window settles at `dueDay`; only three deferrals extend it. |
| PL-10 | Low | `plant_field` accepts an unvalidated `bookingId`. |

Full evidence: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
