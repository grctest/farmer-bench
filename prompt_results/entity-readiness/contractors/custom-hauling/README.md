# Custom grain-haul contractor entity audit (`hauling`)

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` (`configId: standard`) · opening scenario `buildStartingState` canonical home-place farm (one 40.0-acre field `F-001`, 10,000,000c opening cash, starting fleet including `grain_truck_25t`, contractor standing 50, `allowExternalLabor` default true, day 1 morning) · horizon 365 days / 1,460 ticks (`yearIndex` 0; year-boundary and second-cycle behaviour reasoned from source, not executed). Runtime behaviour was **not re-probed**: no operator authorization for a dispatcher probe was supplied. This is a read-only, source-first audit; no test, check chain, provider or source file was run or modified.

Evidence classes used throughout: **source-verified** (current code read directly), **committed-artifact** (checked-in reference/manifest output), **runtime-probed** (none in this audit), **historical** (prior reports or changelog prose; never used to establish current status).

## Overall verdict

**Partially functional.** The `hauling` service is honestly recorded-only: a future booking persists `effectKind: 'recorded_only'`, Night settlement posts the locked cost once and grants +2 standing, it moves no grain and writes no field effect, and the real delivery path (`schedule_delivery` → `haul_load` → `settle_elevator`) is separate and gated. The recorded-only loop is therefore real, but the central physical-pool mechanic is not conserved (immediate hires never record crew-day drawdown; settled bookings release it), booking identity is recycled across years, and the capacity-shortfall recovery hint points haul orders at a hire that cannot resolve them.

- **Technical support:** partially functional. Exposed, reachable, executable and observable for a future-window booking; capacity accounting, cancellation identity and some published readouts are defective. No Critical defect (no money mint or year-0 harness crash) was found.
- **Economic:** not viable as a production choice. The hire delivers no field work, no grain movement and no truck/operator substitution; it is a pure expense at 700–1,750c/acre (28,000–70,000c on the opening 40-acre field) on top of the real freight path. The committed reference-year artifact records all three seeds unprofitable (`docs/reference/scripted-year-baseline.json`), so neither the 700c base nor the reference year can establish this service's profitability.

Finding counts: **0 Critical · 3 High · 8 Medium · 10 Low**.

## Documents

| Section-3 stage | Document | Stage verdict |
|---|---|---|
| 1 Identity, service ID and discovery | [01-identity-discovery.md](01-identity-discovery.md) | Fully functional (Low drift) |
| 2 What it does versus what it records | [02-recorded-vs-effects.md](02-recorded-vs-effects.md) | Partially functional |
| 3 Best and worst time to hire (seasonal capacity) | [03-seasonal-capacity.md](03-seasonal-capacity.md) | Partially functional |
| 4 Booking, lead time and capacity | [04-booking-lead-time.md](04-booking-lead-time.md) | Partially functional |
| 5 Pricing, rate curves and reputation | [05-pricing-rate-reputation.md](05-pricing-rate-reputation.md) | Partially functional |
| 6 Quality of service and enabling-tool gates | [06-quality-enabling-gates.md](06-quality-enabling-gates.md) | Fully functional (recorded-only boundary) |
| 7 Cancellation, penalties and failure modes | [07-cancellation-failures.md](07-cancellation-failures.md) | Partially functional |
| 8 Interaction with fields, herds, machines and staff | [08-fields-herds-machines-staff.md](08-fields-herds-machines-staff.md) | Partially functional |
| 9 Settlement and ledger/NAV | [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md) | Partially functional |
| 10 Standing and reputation consequences | [10-standing-reputation.md](10-standing-reputation.md) | Fully functional (pricing leak noted in stage 5) |
| 11 Observation and the next enabling tool | [11-observation-next-tool.md](11-observation-next-tool.md) | Partially functional |
| 12 Profit, invariants and repeatability | [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) | Not verifiable at runtime; economically not viable |

- Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md)
- Method, evidence classes and what was not checked: [verification.md](verification.md)

## Three most important findings

1. **HL-H1 (High)** — weekly crew-day drawdown is not durable: the immediate `hire_contractor` branch never persists its crew-days, and a settled booking is deleted from `scheduled`, so the "physical pool" can be re-booked without limit within a week (`hire-contractor.ts`, `coop-system.ts`).
2. **HL-H2 (High)** — booking ids omit the year and are allocated only against live bookings, so a cancelled-and-rebooked window reuses an id; the second cancellation appends a duplicate `NOTICE-CONTRACTOR-FORFEIT-<id>` and is rejected by the state invariant, forcing full settlement instead of the 25% term (`hire-contractor.ts:615-621`, `coop-system.ts:796`, `invariants.ts:1394-1397`).
3. **HL-H3 (High)** — the scheduler's `CAPACITY_SHORTFALL` notice names `hire_contractor` as the fallback for every queued order, including haul orders, but a `hauling` hire is recorded-only and can never clear the queue (`scheduler/index.ts:1378-1401`, `hire-contractor.ts:628-712`).
