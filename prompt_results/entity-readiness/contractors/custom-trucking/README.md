# `trucking` custom hire — FarmBench entity audit (re-run 2026-11-28)

Entity: the single custom-hire service `trucking` ("Custom trucking"). Every claim below was re-derived from current `src/` and `lat.md/`; this folder fully replaces the prior deliverables.

**Overall verdict: Partially functional.** Technical support: Partially functional. Economic result: Not verifiable (source-only).

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only; no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report, not proof of current behavior), **runtime-probed** (none — no public-dispatcher probe was authorized), **historical** (superseded claim). Source-derived arithmetic can prove an impossibility but cannot prove a dispatcher path succeeds. No `bun test`, check chain or live provider was run.

## Stage index (section 3)

| Stage | Document | Verdict | findings |
|---|---|---|---|
| 1 Identity, service ID and discovery | [stage-1.md](stage-1.md) | Partially functional (source-only) | see findings |
| 2 Real effect versus recorded-only | [stage-2.md](stage-2.md) | Partially functional (source-only) | see findings |
| 3 Seasonal capacity windows | [stage-3.md](stage-3.md) | Partially functional (source-only) | see findings |
| 4 Booking, lead time and capacity | [stage-4.md](stage-4.md) | Partially functional (source-only) | see findings |
| 5 Pricing, rate curves and reputation | [stage-5.md](stage-5.md) | Partially functional (source-only) | see findings |
| 6 Quality of service and enabling-tool gates | [stage-6.md](stage-6.md) | Partially functional (source-only) | see findings |
| 7 Cancellation, penalties and failure modes | [stage-7.md](stage-7.md) | Partially functional (source-only) | see findings |
| 8 Interaction with fields, herds, machines and staff | [stage-8.md](stage-8.md) | Partially functional (source-only) | see findings |
| 9 Settlement and ledger/NAV | [stage-9.md](stage-9.md) | Partially functional (source-only) | see findings |
| 10 Standing and reputation consequences | [stage-10.md](stage-10.md) | Partially functional (source-only) | see findings |
| 11 Observation and the next enabling tool | [stage-11.md](stage-11.md) | Partially functional (source-only) | see findings |
| 12 Profit, invariants and repeatability | [stage-12.md](stage-12.md) | Partially functional (source-only) | see findings |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked, re-verified findings with exact fixes and positive/negative regressions.
- [verification.md](verification.md) — evidence labels, probe status and what remains unproved.

## Finding summary: 6 open, 0 now-fixed

- **High** `TR-01` — immediate trucking hire moves grain and bypasses CDL/axle and receiving gates
- **Low** `TR-Q9` — published quote surface is nine weeks, not the documented eight
- **Medium** `TR-BELOW` — below-quote offered rate is rejected only on future bookings
- **Low** `TR-ROUND` — per-acre quote rounds to whole cents, not the documented ceil(rateCents/10)
- **Low** `TR-PENALTY` — ContractorBooking.cancellationPenaltyCents is per crew-day and has no live reader
- **Medium** `TR-OBSSEED` — compact-observation booking capacity uses hardcoded seed 'farmbench'

## Now-fixed items (do not carry forward)

- `C-01` — get_machinery_status now publishes row.weeks + nextAvailableWeek (machinery.ts:632-636).
- `H-01` — externalLaborAllowed availability gate (hire-contractor.ts:158; registry.ts:727-729).
- `C-05` — Night cash-affordability deferral/forfeiture (coop-system.ts:910-994).
- `C-03 (hire path)` — per-candidate capacity context in the hire hint (hire-contractor.ts:463-471).
