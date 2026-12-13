# Custom spraying (`spraying`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-02-custom-spraying.md`
Evidence base: **source-only**. No runtime probe was authorised or performed. Recorded setup for a future probe: seed `42`, ruleset `realism_v1`, default standard-difficulty opening state (`createRun`, standard diversified farm), horizon 365 days.

## Overall verdict

**Partially functional** (technical support). **Economic result: not established.**

The service is exposed once, discoverable, phase-gated, capacity-bounded and settled at Night only against a bound `spray_field` application. Two High findings block full support:

- `SP-01` - an immediate hire with `productId` + positive rate applies the chemistry through `applySprayWorkOrder` without the `spray_field` hard gates (label/PHI/REI/plant-back/setback, applicator certification, pollinator strictness, wind/humidity checks). The prompt's contract says immediate use is rejected with `ENABLING_TOOL_REQUIRED`; only the productless case is.
- `SP-02` - immediate hires never persist crew-day drawdown, so the pool cannot starve from the agent's own immediate use.

A further Medium finding (`SP-03`) makes a booked spray forfeit at the window's start day unless the application has already completed, so the written `endDay` window is not usable for settlement without the three deferrals that only plant/drill bookings get.

## Published terms (source-verified)

| Term | Value | Source |
|---|---|---|
| Service id | `spraying` | `src/farmbench/engine/contractor-capacity.ts:32-42` |
| Display label | Custom spraying | `src/farmbench/engine/contractor-capacity.ts:45-57` |
| Base rate | 900c/acre | `src/farmbench/engine/contractor-capacity.ts:60-70` |
| Peak week | 16 | `src/farmbench/engine/contractor-capacity.ts:73-83` |
| Season spread | 3 weeks | `src/farmbench/engine/contractor-capacity.ts:86` |
| Base pool | 40 crew-days/week | `src/farmbench/engine/contractor-capacity.ts:89-99` |
| Ceiling | 2.5x = 2,250c/acre | `src/farmbench/engine/commercial-helpers.ts:13-29` |
| Cancellation | 25% of locked cost | `src/farmbench/engine/contractor-capacity.ts:102`; `src/farmbench/engine/coop-system.ts:559-572` |

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, service id and discovery | Fully functional | [01-identity-and-discovery.md](01-identity-and-discovery.md) |
| 2 | Real effect vs record (enabling-tool case) | Partially functional (`SP-01`) | [02-real-effect-vs-record.md](02-real-effect-vs-record.md) |
| 3 | Seasonal capacity windows | Partially functional (`SP-02`) | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) |
| 4 | Booking, lead time and capacity | Partially functional (`SP-02`, `SP-04`, `SP-06`) | [04-booking-lead-time-and-capacity.md](04-booking-lead-time-and-capacity.md) |
| 5 | Pricing, rate curve and reputation | Fully functional (Low `SP-07`, Medium `SP-04`) | [05-pricing-rate-curve-and-reputation.md](05-pricing-rate-curve-and-reputation.md) |
| 6 | Quality and enabling-tool gates | Partially functional (`SP-01`, `SP-09`) | [06-quality-and-enabling-gates.md](06-quality-and-enabling-gates.md) |
| 7 | Cancellation, penalties and failures | Fully functional (Medium `SP-03`, `SP-05`) | [07-cancellation-penalties-and-failures.md](07-cancellation-penalties-and-failures.md) |
| 8 | Field, herd, machine and staff interaction | Fully functional (Low `SP-10`) | [08-field-herd-machine-staff-interaction.md](08-field-herd-machine-staff-interaction.md) |
| 9 | Settlement and NAV | Fully functional | [09-settlement-and-nav.md](09-settlement-and-nav.md) |
| 10 | Standing and reputation | Fully functional | [10-standing-and-reputation.md](10-standing-and-reputation.md) |
| 11 | Observation and next enabling tool | Partially functional (`SP-08`) | [11-observation-and-next-tool.md](11-observation-and-next-tool.md) |
| 12 | Profit, invariants and repeatability | Not verifiable source-only | [12-profit-invariants-and-repeatability.md](12-profit-invariants-and-repeatability.md) |

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| SP-01 | High | Immediate product spray bypasses the `spray_field` hard gates; immediate use is not always rejected. |
| SP-02 | High | Immediate hires do not persist crew-day drawdown. |
| SP-03 | Medium | Booked spray forfeits at start day if the bound application has not completed; the end-day window is not usable without deferrals. |
| SP-04 | Medium | Published next-week hint exceeds bookable capacity at trusted standing. |
| SP-05 | Medium | Unaffordable forfeiture avoids the 25% cash penalty. |
| SP-06 | Low | Documented 9-week scan is an 8-week horizon. |
| SP-07 | Low | Standing indirectly lowers the rate as well as raising capacity. |
| SP-08 | Low | Observation's spraying quote omits `yearIndex` (year 0 in later years). |
| SP-09 | Low | `spray_field` accepts any `bookingId` at creation; binding is only checked at Night. |
| SP-10 | Low | `contractorSpec.startDay` is persisted but undeclared. |

Full evidence, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
