# Custom hauling (`hauling`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-03-custom-hauling.md`
Evidence base: **source-only**. No runtime probe. Recorded setup for a future probe: seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Overall verdict

**Partially functional** (technical support). **Economic result: not established.**

The service is exposed once, discoverable, phase-gated, capacity-bounded, and honestly marked `recorded_only` at hire time: a booked haul posts one locked cost and standing at Night and moves no grain. Medium findings remain:

- `HU-01` - immediate hires do not persist crew-day drawdown, so the physical pool cannot starve from the agent's own use (shared capacity-model defect).
- `HU-02` - the immediate-hire response reports `hauledLotId`, `hauledBushels`, `dest` and a distance basis although no inventory moves; the description says recorded-only, the payload reads like a delivery.
- `HU-03` - published next-week hints can exceed bookable capacity at trusted standing.
- `HU-04` - an unaffordable forfeiture escapes the 25% cash penalty.

The prior-run claim that the immediate haul "moves grain bypassing gates" was re-derived: current source moves no grain on this path. The honest statement is that it records a haul-shaped payload without moving anything.

## Published terms (source-verified)

| Term | Value | Source |
|---|---|---|
| Service id | `hauling` | `src/farmbench/engine/contractor-capacity.ts:32-42` |
| Display label | Custom hauling | `src/farmbench/engine/contractor-capacity.ts:45-57` |
| Base rate | 700c/acre | `src/farmbench/engine/contractor-capacity.ts:60-70` |
| Peak week | 31 | `src/farmbench/engine/contractor-capacity.ts:73-83` |
| Season spread | 3 weeks | `src/farmbench/engine/contractor-capacity.ts:86` |
| Base pool | 60 crew-days/week | `src/farmbench/engine/contractor-capacity.ts:89-99` |
| Ceiling | 2.5x = 1,750c/acre | `src/farmbench/engine/commercial-helpers.ts:13-29` |
| Cancellation | 25% of locked cost | `src/farmbench/engine/contractor-capacity.ts:102`; `src/farmbench/engine/coop-system.ts:559-572` |

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, service id and discovery | Fully functional | [01-identity-and-discovery.md](01-identity-and-discovery.md) |
| 2 | Recorded-only honesty | Partially functional (`HU-02`) | [02-recorded-only-honesty.md](02-recorded-only-honesty.md) |
| 3 | Seasonal capacity windows | Partially functional (`HU-01`) | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) |
| 4 | Booking, lead time and capacity | Partially functional (`HU-01`, `HU-03`, `HU-05`) | [04-booking-lead-time-and-capacity.md](04-booking-lead-time-and-capacity.md) |
| 5 | Pricing, rate curve and reputation | Fully functional (Low `HU-06`, Medium `HU-03`) | [05-pricing-rate-curve-and-reputation.md](05-pricing-rate-curve-and-reputation.md) |
| 6 | Quality and enabling-tool gates | Fully functional | [06-quality-and-enabling-gates.md](06-quality-and-enabling-gates.md) |
| 7 | Cancellation, penalties and failures | Fully functional (Medium `HU-04`) | [07-cancellation-penalties-and-failures.md](07-cancellation-penalties-and-failures.md) |
| 8 | Field, herd, machine and staff interaction | Fully functional (Low `HU-08`) | [08-field-herd-machine-staff-interaction.md](08-field-herd-machine-staff-interaction.md) |
| 9 | Settlement and NAV | Fully functional | [09-settlement-and-nav.md](09-settlement-and-nav.md) |
| 10 | Standing and reputation | Fully functional | [10-standing-and-reputation.md](10-standing-and-reputation.md) |
| 11 | Observation and next enabling tool | Partially functional (`HU-07`, `HU-09`) | [11-observation-and-next-tool.md](11-observation-and-next-tool.md) |
| 12 | Profit, invariants and repeatability | Not verifiable source-only | [12-profit-invariants-and-repeatability.md](12-profit-invariants-and-repeatability.md) |

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| HU-01 | Medium | Immediate hires do not draw the physical pool. |
| HU-02 | Medium | Immediate recorded-only response names a hauled lot/bushels/destination with no grain movement. |
| HU-03 | Medium | Published next-week hint exceeds bookable capacity at trusted standing. |
| HU-04 | Medium | Unaffordable forfeiture avoids the 25% cash penalty. |
| HU-05 | Low | Documented 9-week scan is an 8-week horizon. |
| HU-06 | Low | Standing indirectly lowers the rate. |
| HU-07 | Low | Observation booking capacity omits `yearIndex`. |
| HU-08 | Low | `contractorSpec.startDay` persisted but undeclared. |
| HU-09 | Low | Compact observation publishes no hauling quotes (market tool does). |

Full evidence: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
