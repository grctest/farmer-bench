# Tile drainage installation (`tiling`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-04-tile-drainage-installer.md`
Evidence base: **source-only**. No runtime probe. Recorded setup for a future probe: seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Overall verdict

**Partially functional** (technical support). **Economic result: not established.**

The service is exposed once, discoverable, phase-gated, capacity-bounded, and does install a durable drainage asset (`installTile` writes `tileInstalled`/`tile`, and the effective drainage coefficient, waterlogging relief, blowout probability and outlet derates all read it). Four findings keep it from full support:

- `TD-01` (High) - a booked tile job can be charged and honoured while installing nothing: `contractorTileInstallEffect` returns `null` on frozen ground, `contractorBookingFieldEffect` silently returns the unchanged state, and settlement still posts the locked cost and +2 standing.
- `TD-02` (High) - immediate hires never persist crew-day drawdown; with the scarcest pool (12 crew-days) repeated immediate installs cannot exhaust it.
- `TD-03` (Medium) - tile installation is absent from NAV: the cost is debited to the `structures` ledger account, but `computeNav` values `state.structures[]` entries, not that account, and field drainage is not priced in land value.
- `TD-04` (Medium) - the published tiling quote in `get_machinery_status`/`get_contractor_market` is a flat 95,000c/acre (`tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)`) while the hire actually charges the capacity rate of 12,000-30,000c/acre.

## Published terms (source-verified)

| Term | Value | Source |
|---|---|---|
| Service id | `tiling` | `src/farmbench/engine/contractor-capacity.ts:32-42` |
| Display label | Tile drainage installation | `src/farmbench/engine/contractor-capacity.ts:45-57` |
| Base rate | 12,000c/acre | `src/farmbench/engine/contractor-capacity.ts:60-70` |
| Peak week | 38 | `src/farmbench/engine/contractor-capacity.ts:73-83` |
| Season spread | 3 weeks | `src/farmbench/engine/contractor-capacity.ts:86` |
| Base pool | 12 crew-days/week | `src/farmbench/engine/contractor-capacity.ts:89-99` |
| Ceiling | 2.5x = 30,000c/acre | `src/farmbench/engine/commercial-helpers.ts:13-29` |
| Cancellation | 25% of locked cost | `src/farmbench/engine/contractor-capacity.ts:102`; `src/farmbench/engine/coop-system.ts:559-572` |
| Tile design | 15 m spacing, 1.1 m depth, 12 mm/day, 95,000c/acre catalog install | `src/farmbench/engine/tile-drainage.ts:70-75,143-157` |

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, service id and discovery | Fully functional | [01-identity-and-discovery.md](01-identity-and-discovery.md) |
| 2 | Real effect vs record | Partially functional (`TD-01`, `TD-05`) | [02-real-effect-vs-record.md](02-real-effect-vs-record.md) |
| 3 | Seasonal capacity windows | Partially functional (`TD-02`) | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) |
| 4 | Booking, lead time and capacity | Partially functional (`TD-02`, `TD-06`, `TD-08`) | [04-booking-lead-time-and-capacity.md](04-booking-lead-time-and-capacity.md) |
| 5 | Pricing, rate curve and reputation | Partially functional (`TD-04`, Low `TD-09`) | [05-pricing-rate-curve-and-reputation.md](05-pricing-rate-curve-and-reputation.md) |
| 6 | Quality and enabling-tool gates | Partially functional (`TD-01`, `TD-05`) | [06-quality-and-enabling-gates.md](06-quality-and-enabling-gates.md) |
| 7 | Cancellation, penalties and failures | Fully functional (Medium `TD-07`, Low `TD-10`) | [07-cancellation-penalties-and-failures.md](07-cancellation-penalties-and-failures.md) |
| 8 | Field, herd, machine and staff interaction | Fully functional (Low `TD-11`) | [08-field-herd-machine-staff-interaction.md](08-field-herd-machine-staff-interaction.md) |
| 9 | Settlement and NAV | Partially functional (`TD-03`) | [09-settlement-and-nav.md](09-settlement-and-nav.md) |
| 10 | Standing and reputation | Fully functional | [10-standing-and-reputation.md](10-standing-and-reputation.md) |
| 11 | Observation and next enabling tool | Partially functional (`TD-12`) | [11-observation-and-next-tool.md](11-observation-and-next-tool.md) |
| 12 | Profit, invariants and repeatability | Not verifiable source-only | [12-profit-invariants-and-repeatability.md](12-profit-invariants-and-repeatability.md) |

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| TD-01 | High | Booked tiling can charge and honour without installing (frozen ground at settlement). |
| TD-02 | High | Immediate hires do not draw the scarce 12-crew-day pool. |
| TD-03 | Medium | Tile installation is not represented in NAV. |
| TD-04 | Medium | Published tiling quote (95,000c/acre) contradicts the charged rate (12,000-30,000c/acre). |
| TD-05 | Medium | The hire installs `DEFAULT_TILE_SYSTEM` regardless of field condition, discarding catalog cost and using no design args. |
| TD-06 | Medium | Published next-week hint exceeds bookable capacity at trusted standing. |
| TD-07 | Medium | Unaffordable forfeiture avoids the 25% cash penalty. |
| TD-08 | Low | Documented 9-week scan is an 8-week horizon. |
| TD-09 | Low | Standing indirectly lowers the rate. |
| TD-10 | Low | Cancellation penalty hits `contractor_expense` while the completed job capitalises to `structures`. |
| TD-11 | Low | `contractorSpec.startDay` persisted but undeclared. |
| TD-12 | Low | Compact observation publishes no tiling quote; the real effect is `installTile`, not the prompt's `applyFieldOperationCompletion`. |

Full evidence: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
