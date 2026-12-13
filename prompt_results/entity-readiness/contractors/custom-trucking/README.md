# Custom trucking (`trucking`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-06-custom-trucking.md`
Evidence base: **source-only**. No runtime probe. Recorded setup for a future probe: seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Overall verdict

**Partially functional** (technical support). **Economic result: not established.**

The service is exposed once, discoverable, phase-gated, capacity-bounded, and honestly `recorded_only` at hire time: a booked trucking window posts one locked cost and standing at Night and moves no grain. The real delivery path (`haul_load`/`schedule_delivery`) keeps CDL/farm-exemption, axle/GVW and payload gates. Medium findings:

- `TR-01` - immediate hires do not persist crew-day drawdown.
- `TR-02` - the immediate response reports `hauledLotId`, `hauledBushels`, `dest` and a distance basis although no inventory moves.
- `TR-03` - published next-week hints can exceed bookable capacity at trusted standing.
- `TR-04` - an unaffordable forfeiture escapes the 25% cash penalty.

## Published terms (source-verified)

| Term | Value | Source |
|---|---|---|
| Service id | `trucking` | `src/farmbench/engine/contractor-capacity.ts:32-42` |
| Display label | Custom trucking | `src/farmbench/engine/contractor-capacity.ts:45-57` |
| Base rate | 900c/acre | `src/farmbench/engine/contractor-capacity.ts:60-70` |
| Peak week | 31 | `src/farmbench/engine/contractor-capacity.ts:73-83` |
| Season spread | 3 weeks | `src/farmbench/engine/contractor-capacity.ts:86` |
| Base pool | 50 crew-days/week | `src/farmbench/engine/contractor-capacity.ts:89-99` |
| Ceiling | 2.5x = 2,250c/acre | `src/farmbench/engine/commercial-helpers.ts:13-29` |
| Cancellation | 25% of locked cost | `src/farmbench/engine/contractor-capacity.ts:102`; `src/farmbench/engine/coop-system.ts:559-572` |
| Operation | `haul` | `src/farmbench/tools/registry/machinery/hire-contractor.ts:776-787` |

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, service id and discovery | Fully functional | [01-identity-and-discovery.md](01-identity-and-discovery.md) |
| 2 | Recorded-only honesty | Partially functional (`TR-02`) | [02-recorded-only-honesty.md](02-recorded-only-honesty.md) |
| 3 | Seasonal capacity windows | Partially functional (`TR-01`) | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) |
| 4 | Booking, lead time and capacity | Partially functional (`TR-01`, `TR-03`, `TR-05`) | [04-booking-lead-time-and-capacity.md](04-booking-lead-time-and-capacity.md) |
| 5 | Pricing, rate curve and reputation | Fully functional (Low `TR-06`, Medium `TR-03`) | [05-pricing-rate-curve-and-reputation.md](05-pricing-rate-curve-and-reputation.md) |
| 6 | Quality and enabling-tool gates | Fully functional | [06-quality-and-enabling-gates.md](06-quality-and-enabling-gates.md) |
| 7 | Cancellation, penalties and failures | Fully functional (Medium `TR-04`) | [07-cancellation-penalties-and-failures.md](07-cancellation-penalties-and-failures.md) |
| 8 | Field, herd, machine and staff interaction | Fully functional (Low `TR-08`) | [08-field-herd-machine-staff-interaction.md](08-field-herd-machine-staff-interaction.md) |
| 9 | Settlement and NAV | Fully functional | [09-settlement-and-nav.md](09-settlement-and-nav.md) |
| 10 | Standing and reputation | Fully functional | [10-standing-and-reputation.md](10-standing-and-reputation.md) |
| 11 | Observation and next enabling tool | Partially functional (`TR-07`) | [11-observation-and-next-tool.md](11-observation-and-next-tool.md) |
| 12 | Profit, invariants and repeatability | Not verifiable source-only | [12-profit-invariants-and-repeatability.md](12-profit-invariants-and-repeatability.md) |

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| TR-01 | Medium | Immediate hires do not draw the physical pool. |
| TR-02 | Medium | Immediate recorded-only payload names a hauled lot/bushels/destination with no grain movement. |
| TR-03 | Medium | Published next-week hint exceeds bookable capacity at trusted standing. |
| TR-04 | Medium | Unaffordable forfeiture avoids the 25% cash penalty. |
| TR-05 | Low | Documented 9-week scan is an 8-week horizon. |
| TR-06 | Low | Standing indirectly lowers the rate. |
| TR-07 | Low | Observation booking capacity omits `yearIndex`; no trucking quote in the compact slice. |
| TR-08 | Low | `contractorSpec.startDay` persisted but undeclared. |

Full evidence: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
