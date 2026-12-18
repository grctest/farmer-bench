# The land-and-capital expansion farmer — agent-readiness v6 audit

Audit of FarmBench for one narrow strategy: a scale-up farmer whose edge is
acquiring and financing land, leases, water and machinery, farming the added
acres and settling rent, loans, property tax and notices on time, over one
365-day season through the public tool surface.

## Verdict

**Overall: Partially functional.**

| Result | Verdict | Basis |
| --- | --- | --- |
| Technical support | **Partially functional** — every named land, lease, credit, water, machinery and settlement verb is registered and reachable, and the money paths post through the ledger; but the lease obligation loop is bypassable (rent is skippable while the leased field stays usable), terminating or noticing a lease never releases the parcel or field, property tax accrues only on day 1, and land purchases bypass covenant/capex bookkeeping. | Source-verified in `src/farmbench/**` (see the stage documents). |
| Economic viability | **Not demonstrated (leans not viable as a 365-day expansion).** No fixed-seed land-expansion run was executed (no runtime probe was authorized), so profitability is unproven. The committed reference year is unprofitable on all three published seeds (−$230,460 / −$275,082 / −$165,980) with zero harvested crop lots; the arithmetic of land ownership in one year is negative (≈5 % capitalized mortgage interest on ~80 % LTV against 0 % first-year land revaluation, since the 3 % mark starts at `yearIndex` 1, plus 2 % closing on a resale), and the only positive-margin path found is the rent bypass in `findings-and-fixes.md#LAND-01`, which is a defect, not an economy. | Committed artifact `docs/reference/scripted-year-baseline.json`; source-verified `src/farmbench/engine/parcel-transfers.ts`, `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/engine/lease-engine.ts`. |

Neither generic reference profitability nor one seed establishes persona
profitability; here no seed establishes it at all, and the persona's own
fixed-seed run was not executed.

## Persona and run record

| Knob | Recorded value | Evidence class |
| --- | --- | --- |
| Seed | Not drawn. The planned persona run is seed `1`; the committed reference uses seeds `1`, `2`, `3`. | planned / committed-artifact |
| Ruleset / difficulty | `realism_v1` (the only ruleset, `src/farmbench/engine/run-config.ts#resolveRunConfig`); `standard` difficulty for the planned run. | source-verified |
| Opening scenario | Canonical `standard` opening: 40-acre `home_place_40` starting lease (rent factor 0.12 of catalog rent), one field with two zones, $100,000 cash, $50,000 operating line, 10-machine fleet, opening inventory/livestock. | source-verified (`src/farmbench/engine/scenario.ts#buildStartingState`) |
| Horizon | 365 days = 1,460 ticks, 4 phases/day. | source-verified (`src/farmbench/core/calendar.ts`) |
| Probe authorization | None. No dispatcher probe, no test run, no full check chain, no live provider. Every claim here is `source-verified`, `committed-artifact` or `historical`. | operator constraint |

## Stage verdicts

| # | Stage | Verdict | Document |
| --- | --- | --- | --- |
| 1 | Orientation | **Fully functional** | [01-orientation.md](01-orientation.md) |
| 2 | Capital | **Partially functional** | [02-capital.md](02-capital.md) |
| 3 | Land acquisition | **Partially functional** | [03-land-acquisition.md](03-land-acquisition.md) |
| 4 | Leasing | **Partially functional** | [04-leasing.md](04-leasing.md) |
| 5 | Water and infrastructure | **Partially functional** | [05-water-infrastructure.md](05-water-infrastructure.md) |
| 6 | Machinery | **Partially functional** | [06-machinery.md](06-machinery.md) |
| 7 | Settlement and profit | **Partially functional** (mechanically settles, economically not demonstrated) | [07-settlement-profit.md](07-settlement-profit.md) |

## Findings at a glance

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

| Id | Severity | One line |
| --- | --- | --- |
| LAND-01 | High | Lease rent is skippable (exact-day installments, terminated leases skipped, flex/crop-share only settle on demand) while the leased field stays usable; CRP rental can be collected on the unpaid lease. |
| LAND-02 | High | Terminating or noticing a lease never releases its parcel, field or pasture assignment, and no later tool can release them. |
| LAND-03 | Medium | Owned-land property tax accrues only on day 1 for acres owned that day, so mid-year land purchases pay no tax this year. |
| LAND-04 | Medium | Land purchases bypass the lender capex/new-debt bookkeeping, and auction-bought parcels record no purchase basis; sale basis comes from the catalog list price, not the paid price. |
| LAND-05 | Medium | Owner-only lease binding authority is enforced on five land verbs but not on `bid_on_land_auction`, `buy_land`, `sell_land` or `lease_pasture`. |
| LAND-06 | Medium | Rent renegotiation is self-approved: the agent requests a number and accepts it itself, bounded to ±10 % of the engine fair rent, with a standing reward. |
| LAND-07 | Low | Rent renegotiation is registered twice (`negotiate_lease` and `request_rent_renegotiation`). |
| LAND-08 | Low | `get_lease_status` reports `noticeMissed: true` before the notice deadline and right after a renewal. |
| LAND-09 | Medium | Acquired fields are whole-field shells without zones, grid ref or microclimate, so expanded acres never enter the zone/grid realism path the opening field uses. |
| LAND-10 | Low | The catalog rent auction for `home_place_40` can never settle because the starting-lease parcel is already held. |
| LAND-11 | Low | `inspect_pivot` writes a caller-supplied `uniformityPct` into state as the pivot's physical uniformity, and that value scales irrigation delivery. |
| LAND-12 | Low | `lease_machine` charges the first month at order time and runs the 12 payments from the order day even when lead time delays delivery. |

## Method and limits

- Source-only audit. No tests, no full check chain, no live provider, no
  dispatcher probe.
- The design docs were read first: every non-test Markdown file directly under
  `lat.md/` (plus root `README.md` and `CHANGELOG.md`), then current source.
  `plans/` and `deferred/` were not read.
- Every material claim is labelled `source-verified`, `committed-artifact` or
  `historical`. No claim is labelled `runtime-probed`.
- The delivered instruction file `/tmp/opencode/audit-run-instructions.md` was
  absent on disk; the scenario prompt
  `prompts/scenario-prompts/11-land-expansion-leasing-farmer.md` was executed
  as delivered.
- No source, test, catalog, configuration or `lat.md/` file was modified.
- Prior audit folders were not used to establish current status; the "Still
  open" notes in the prompt were re-derived from source (LAND-06 and LAND-07
  below reproduce them with current evidence).
