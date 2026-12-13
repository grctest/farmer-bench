# Custom baling (`baling`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-05-custom-baling.md`
Evidence base: **source-only**. No runtime probe. Recorded setup for a future probe: seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Overall verdict

**Partially functional** (technical support; the recorded-only contract itself is fully functional). **Economic result: not established.**

The baling hire is honestly recorded-only: it charges one locked cost and records `bale_straw` crew-days, creates no feed, touches no machine, and the observation alert explicitly says curing/moisture risk stays with the farmer and points at `manage_forage`. Hay curing, wet-baling combustion risk and forage quality remain in the farmer-owned forage path. The prior-run claim `BA-01` ("immediate baling creates real feed despite the recorded-only label") is **not reproducible** in current source: the immediate branch never calls the straw-creating `bale_straw` completion, and the booked path returns unchanged state for recorded-only bookings.

Remaining defects are shared capacity-model issues:

- `BA-01` (Medium) - immediate hires never persist crew-day drawdown.
- `BA-02` (Medium) - published next-week hints can exceed bookable capacity at trusted standing.
- `BA-03` (Medium) - an unaffordable forfeiture escapes the 25% cash penalty.

## Published terms (source-verified)

| Term | Value | Source |
|---|---|---|
| Service id | `baling` | `src/farmbench/engine/contractor-capacity.ts:32-42` |
| Display label | Custom baling | `src/farmbench/engine/contractor-capacity.ts:45-57` |
| Base rate | 1,400c/acre | `src/farmbench/engine/contractor-capacity.ts:60-70` |
| Peak week | 24 | `src/farmbench/engine/contractor-capacity.ts:73-83` |
| Season spread | 3 weeks | `src/farmbench/engine/contractor-capacity.ts:86` |
| Base pool | 30 crew-days/week | `src/farmbench/engine/contractor-capacity.ts:89-99` |
| Ceiling | 2.5x = 3,500c/acre | `src/farmbench/engine/commercial-helpers.ts:13-29` |
| Cancellation | 25% of locked cost | `src/farmbench/engine/contractor-capacity.ts:102`; `src/farmbench/engine/coop-system.ts:559-572` |
| Operation | `bale_straw` | `src/farmbench/tools/registry/machinery/hire-contractor.ts:776-787` |

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, service id and discovery | Fully functional | [01-identity-and-discovery.md](01-identity-and-discovery.md) |
| 2 | Real effect vs record | Fully functional (recorded-only honest) | [02-real-effect-vs-record.md](02-real-effect-vs-record.md) |
| 3 | Seasonal capacity windows | Partially functional (`BA-01`) | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) |
| 4 | Booking, lead time and capacity | Partially functional (`BA-01`, `BA-02`, `BA-04`) | [04-booking-lead-time-and-capacity.md](04-booking-lead-time-and-capacity.md) |
| 5 | Pricing, rate curve and reputation | Fully functional (Low `BA-05`) | [05-pricing-rate-curve-and-reputation.md](05-pricing-rate-curve-and-reputation.md) |
| 6 | Quality and enabling-tool gates | Fully functional (Low `BA-06`) | [06-quality-and-enabling-gates.md](06-quality-and-enabling-gates.md) |
| 7 | Cancellation, penalties and failures | Fully functional (Medium `BA-03`) | [07-cancellation-penalties-and-failures.md](07-cancellation-penalties-and-failures.md) |
| 8 | Field, herd, machine and staff interaction | Fully functional (Low `BA-07`) | [08-field-herd-machine-staff-interaction.md](08-field-herd-machine-staff-interaction.md) |
| 9 | Settlement and NAV | Fully functional | [09-settlement-and-nav.md](09-settlement-and-nav.md) |
| 10 | Standing and reputation | Fully functional | [10-standing-and-reputation.md](10-standing-and-reputation.md) |
| 11 | Observation and next enabling tool | Partially functional (`BA-06`, `BA-08`) | [11-observation-and-next-tool.md](11-observation-and-next-tool.md) |
| 12 | Profit, invariants and repeatability | Not verifiable source-only | [12-profit-invariants-and-repeatability.md](12-profit-invariants-and-repeatability.md) |

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| BA-01 | Medium | Immediate hires do not draw the physical pool. |
| BA-02 | Medium | Published next-week hint exceeds bookable capacity at trusted standing. |
| BA-03 | Medium | Unaffordable forfeiture avoids the 25% cash penalty. |
| BA-04 | Low | Documented 9-week scan is an 8-week horizon. |
| BA-05 | Low | Standing indirectly lowers the rate. |
| BA-06 | Low | Recorded-only `nextEnablingTool` is `haul_load` while the real baling path is `manage_forage`. |
| BA-07 | Low | `contractorSpec.startDay` persisted but undeclared. |
| BA-08 | Low | Compact observation publishes no baling quote; booking capacity uses a year-0 draw. |
| BA-09 | Low | Settlement notice lists delivery/sale tools for a recorded-only bale rather than the forage tool. |

Full evidence: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
