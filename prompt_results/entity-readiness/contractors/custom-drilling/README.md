# Custom drilling (`drill`) — individual-entity audit

Audit of the `drill` custom-hire service ("Custom drilling") in FarmBench: identity, the seeded
weekly pool, the Gaussian booking share, the rate curve, the booking/quote surface, the enabling
`plant_field` path, cancellation, standing, settlement, observation and repeatability.

## Run basis (fixed for every claim in this report)

| Item | Value | Evidence |
| --- | --- | --- |
| Seed | `scenario-custom-hire-operator` (the `custom-hire-operator-year` scenario in `src/farmbench/runner/scenario-library.ts`) | source-verified |
| Ruleset | `realism_v1` (the single shipped realism mode; `resolveRunConfig` hard-codes it), difficulty `standard`, default observability, no perturbation | source-verified |
| Opening scenario | canonical `buildStartingState`: 40-acre leased home place, opening fleet includes `planter_8row` and no drill | source-verified |
| Horizon | 365 days / 1,460 ticks (one crop year), `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4` | source-verified |
| Runtime | **not re-probed.** No operator authorization for a dispatcher probe was given, so no claim here is runtime-probed. | audit constraint |

Where a handler is called without a run context it falls back to the literal seed `farmbench`
(`src/farmbench/tools/registry/machinery/hire-contractor.ts`), which is noted where relevant.

## Evidence classes

- **source-verified** — read directly from the current source tree.
- **committed-artifact** — `lat.md/**`, root `README.md`, `CHANGELOG.md`, and the implementation
  notes embedded in the audit prompt. Dated evidence, not proof of current runtime behaviour.
- **runtime-probed** — executing the engine/dispatcher. **None in this report** (not authorized).
- **historical** — earlier audit reports and their finding IDs. Not used to establish current status.

Source-derived arithmetic can prove an impossibility (for example a NAV swing) but cannot prove
that a dispatcher path succeeds at runtime.

## Overall verdict

**Partially functional.**

- **Technical support:** the `drill` identity, constants, quote functions, booking record,
  settlement, forfeiture, standing changes and observation rows all exist and are wired
  (source-verified). The enabling loop is incomplete: a drill booking is not turned into machine,
  operator or crew capacity, so `plant_field` still needs owned equipment; the booking horizon is
  eight weeks rather than nine; and several readouts disagree about booked crew-days.
- **Economic result:** not viable as a production input in this opening. The hire costs
  2,800–7,000 ¢/acre and adds no capacity over the owned `planter_8row`; the only positive returns are
  +2 contractor standing and a NAV accounting gain from booking then cancelling/lapsing
  (75% of the locked cost). No fixed-seed profitability claim is made because no runtime probe was
  authorized; the 2,800 ¢ reference rate does not establish profitability.

## Findings by severity

| Severity | Count | IDs |
| --- | --- | --- |
| Critical | 1 | CD-01 |
| High | 3 | CD-02, CD-03, CD-04 |
| Medium | 12 | CD-05 … CD-16 |
| Low | 5 | CD-17 … CD-21 |

Full detail, exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents (section 3 of the prompt)

| # | Stage | Verdict | Document |
| --- | --- | --- | --- |
| 1 | Identity, service ID and discovery | Partial | [01-identity-and-discovery.md](01-identity-and-discovery.md) |
| 2 | What it does vs. what it records | Partial (no-drill persona: not functional) | [02-hire-versus-field-effect.md](02-hire-versus-field-effect.md) |
| 3 | Best/worst time to hire, seasonal windows | Partial | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) |
| 4 | Booking, lead time and capacity | Partial | [04-booking-lead-time-capacity.md](04-booking-lead-time-capacity.md) |
| 5 | Pricing, rate curves and reputation | Partial | [05-pricing-rate-curves-reputation.md](05-pricing-rate-curves-reputation.md) |
| 6 | Quality of service and enabling gates | Partial | [06-service-quality-enabling-gates.md](06-service-quality-enabling-gates.md) |
| 7 | Cancellation, penalties and failure modes | Partial | [07-cancellation-penalties-failure-modes.md](07-cancellation-penalties-failure-modes.md) |
| 8 | Interaction with fields, herds, machines, staff | Partial | [08-interactions-fields-herds-machines-staff.md](08-interactions-fields-herds-machines-staff.md) |
| 9 | Settlement and ledger/NAV | Partial | [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md) |
| 10 | Standing and reputation consequences | Partial | [10-standing-and-reputation.md](10-standing-and-reputation.md) |
| 11 | Observation and the next enabling tool | Partial | [11-observation-and-next-enabling-tool.md](11-observation-and-next-enabling-tool.md) |
| 12 | Profit, invariants and repeatability | Not verifiable at runtime; source-partial | [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) |

Gate-level summary is in [verification.md](verification.md).

## Source map (entry points)

- Service model: `src/farmbench/engine/contractor-capacity.ts`
- Rate curve: `src/farmbench/engine/commercial-helpers.ts#contractorRate`
- Booking tool: `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`
- Market reads: `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry`,
  `src/farmbench/tools/registry/machinery.ts#get_machinery_status`,
  `src/farmbench/tools/registry/foundation.ts#sharedMarketReport`
- Enabling path: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
- Night settlement: `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/scoring.ts#scoreFarmRun`
