# Tile-drainage installer (`tiling` custom hire) — individual-entity audit

Standalone FarmBench audit of the `tiling` hireable service only. Source-first: all findings below were derived from current `src/` before consulting any prior audit. No dispatcher probe, `bun test`, full check chain, or live provider was run.

## Verdicts

- **Overall: Partially functional.** The hire/booking/settlement loop executes and posts cash, but the advertised tile-drainage effect is not produced by this service.
- **Technical support: Partially functional.** Registration, capacity curves, 8-week quotes, cancellation, and ledger posting are live; the drainage-producing mutation is not wired to `tiling`.
- **Economic viability: Not verifiable (source-only).** No runtime season was probed; a source-verified pricing/effect mismatch prevents treating the service as profitable drainage installation.

## Finding counts

| Rank | Count |
|---|---|
| Critical | 1 |
| High | 4 |
| Medium | 4 |
| Low | 3 |

Top findings: `TDI-C1` (tiling never installs tile), `TDI-H1` (fractional acres → harness error), `TDI-H2` (booked honour loses +2), `TDI-H3` (till price for a drainage label), `TDI-H4` (discovery surfaces omit tiling). See `findings-and-fixes.md`.

## Persona / evidence record

- **Fixed seed:** `1` (recorded for the persona; **not executed** — no runtime probe authorized). Engine helpers default to the literal `farmbench` seed label in several call sites (e.g. `contractorWeekQuote` consumers when no `context.seed` is bound).
- **Ruleset:** `standard` (leaderboard default; README.md:13).
- **Opening scenario:** default opening state (owner-operated, no `drainage.tileInstalled`, `runConfig.allowExternalLabor` unset → `externalLaborAllowed === true` at `labour-management.ts:128`).
- **Horizon:** 365 days / 1460 ticks (`simulation.md`, `clock.ts#PHASE_WINDOWS`).
- **Evidence labels used:** `source-verified` (current `src/` read + call-graph/arithmetic), `committed-artifact` (lat.md/README/CHANGELOG snapshot, dated, not proof of current behavior), `runtime-probed` (**none**), `historical` (prior audits; not used to establish status).

## Stage index

| Stage | Topic | File |
|---|---|---|
| 1 | Identity, service ID, discovery | `stage-1-identity-discovery.md` |
| 2 | Real effect vs recorded booking | `stage-2-real-effect.md` |
| 3 | Seasonal capacity windows | `stage-3-capacity-windows.md` |
| 4 | Booking, lead time, capacity | `stage-4-booking.md` |
| 5 | Pricing, rate curve, reputation | `stage-5-pricing-reputation.md` |
| 6 | Quality / enabling-tool gates | `stage-6-enabling-gates.md` |
| 7 | Cancellation, penalties, failures | `stage-7-cancellation.md` |
| 8 | Fields, herds, machines, staff | `stage-8-interactions.md` |
| 9 | Settlement and ledger/NAV | `stage-9-settlement.md` |
| 10 | Standing and reputation | `stage-10-standing.md` |
| 11 | Observation and next enabling tool | `stage-11-observation.md` |
| 12 | Profit, invariants, repeatability | `stage-12-repeatability.md` |

## Key source anchors

- Capacity engine: `src/farmbench/engine/contractor-capacity.ts` (constants 26–71, `bookContractor` 265–318, `reputationAdjustedContractorCapacityPct` 385–400).
- Rate curve: `src/farmbench/engine/commercial-helpers.ts#contractorRate` 8–18.
- Tool entries: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` 180 (`get_machinery_status` 181–305, `get_contractor_market` 842–884, `hire_contractor` 885–1427, `cancel_contractor_booking` 1428–1505).
- Booked-job Night settlement: `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` 402–515, called from `src/farmbench/engine/labor-system.ts:606`.
- Real till completion: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` 1000–1180.
- Real tile installation (different tool): `src/farmbench/tools/registry/field-work.ts` ~825–975 (`installTile` at 948).
- Drainage live paths: `src/farmbench/engine/agronomy-field-weather.ts:127–199` (blowout), `:250–265` (soil-water drainage).
