# Custom drilling — FarmBench entity audit (re-run 2026-11-28)

Entity: the single custom-hire service `drill` ("Custom drilling"). Every claim below was re-derived from current `src/` and `lat.md/`; this folder fully replaces the prior deliverables.

**Overall verdict: Partially functional.** Technical support: Partially functional. Economic result: Not verifiable (source-only).

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only; no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report, not proof of current behavior), **runtime-probed** (none — no public-dispatcher probe was authorized), **historical** (superseded claim). Source-derived arithmetic can prove an impossibility but cannot prove a dispatcher path succeeds. No `bun test`, check chain or live provider was run.

## Stage index (section 3)

| Stage | Document | Verdict | findings |
|---|---|---|---|
| 1 Identity, service ID and discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional (source-only) | see findings |
| 2 Enabling-tool case versus recorded-only | [stage-02-real-field-effect.md](stage-02-real-field-effect.md) | Partially functional (source-only) | see findings |
| 3 Seasonal capacity windows | [stage-03-seasonal-capacity.md](stage-03-seasonal-capacity.md) | Partially functional (source-only) | see findings |
| 4 Booking, lead time and capacity | [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | Partially functional (source-only) | see findings |
| 5 Pricing, rate curves and reputation | [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | Partially functional (source-only) | see findings |
| 6 Quality of service and enabling-tool gates | [stage-06-enabling-gates.md](stage-06-enabling-gates.md) | Partially functional (source-only) | see findings |
| 7 Cancellation, penalties and failure modes | [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md) | Partially functional (source-only) | see findings |
| 8 Interaction with fields, herds, machines and staff | [stage-08-cross-domain.md](stage-08-cross-domain.md) | Partially functional (source-only) | see findings |
| 9 Settlement and ledger/NAV | [stage-09-settlement-nav.md](stage-09-settlement-nav.md) | Partially functional (source-only) | see findings |
| 10 Standing and reputation consequences | [stage-10-standing.md](stage-10-standing.md) | Partially functional (source-only) | see findings |
| 11 Observation and the next enabling tool | [stage-11-observation.md](stage-11-observation.md) | Partially functional (source-only) | see findings |
| 12 Profit, invariants and repeatability | [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Partially functional (source-only) | see findings |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked, re-verified findings with exact fixes and positive/negative regressions.
- [verification.md](verification.md) — evidence labels, probe status and what remains unproved.

## Finding summary: 2 open, 5 now-fixed

- **Medium** `C-01` — get_machinery_status now publishes the full multi-week quote table
- **Medium** `C-03` — next-available-week hint reuses the requested week's capacity context for later candidate weeks in bookContractor
- **Medium** `C-05` — Night contractor settlement now gates cash affordability
- **Medium** `H-01` — hire_contractor now carries the externalLaborAllowed availability gate
- **Low** `C-02` — prompt-named nextWeekWithCapacity is not the live booking scan
- **Low** `C-04` — label and peak-week drift across engine, tool registry and design doc
- **Low** `DRILL-06` — drill observation now publishes nextAvailableWeek

## Now-fixed items (do not carry forward)

- `C-01` — get_machinery_status now publishes the full multi-week quote table (machinery.ts#getMachineryStatusToolEntry.invoke (machinery.ts:632-636) spreads `weeks: row.weeks` and `nextAvailableWeek` alongside `row.weeks[0]`; contractorMarketView builds nine weeks (:446-496).).
- `C-05` — Night contractor settlement now gates cash affordability (coop-system.ts#settleDueContractorBookings defers up to three nights with CONTRACTOR_BOOKING_DEFERRED when cashCents < costCents (:964-994), expires with a 25% forfeiture and -3 standing (:910-935), and posts the ledger entry only after the gate (:1158-1170). Immediate hire checks cash at hire-contractor.ts:689-698.).
- `H-01` — hire_contractor now carries the externalLaborAllowed availability gate (hire-contractor.ts#hireContractorToolEntry declares `available: externalLaborAllowed` (:158); availableToolsForState also blocks hire_contractor when external labour is disabled (registry.ts:727-729).).
- `C-04` — label and peak-week drift across engine, tool registry and design doc (Engine labels (contractor-capacity.ts:44-57) and tool labels (machinery.ts:413-423) are now aligned ('Custom planting'/'Custom drilling'), and lat.md/machinery-labor.md:69 publishes the correct peak 6 for plant/drill matching PEAK_WEEK (contractor-capacity.ts:81-82).).
- `DRILL-06` — drill observation now publishes nextAvailableWeek (observe-views.ts:3079-3081 computes drillNext and :3161-3166 publishes nextAvailableWeek for the drill block, matching the till block (:3175-3180).).
