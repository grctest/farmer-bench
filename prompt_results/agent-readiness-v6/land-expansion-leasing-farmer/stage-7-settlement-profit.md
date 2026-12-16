# Stage 7 - Settlement and profit

Goal: rent/installments, term-loan service, property tax, upkeep, insurance, MMP fees; reconcile a fixed-seed 365-day expansion to cash, debt, receivables, land/machinery/water/automation value and NAV; test bankruptcy/covenant/recovery; repeat a cycle; no double-counted land-enterprise payment.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Effective | **not established** | no fixed-seed expansion margin; capital payback inside one season unproven. The mixed reference is unprofitable on seeds 1-3 | committed-artifact |
| Observable / recoverable | pass | obligations wall, NAV breakdown, lender status | committed-artifact |
| Settled / durable | not verified | `LandParcelState` carries tenure/rent/mortgage; NAV reads one authority per bucket; no replay run | not re-probed |
| Repeatable / economical | **not verifiable** | second acquisition cycle plausible but unmeasured | - |

## Trace

- Reads: `get_upcoming_obligations`, `get_nav_breakdown`, `get_lender_status`.
- Engine: `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/land-state.ts#LandParcelState`.
- Night: `leaseRentNight`, `propertyTaxNight`, `machineryLeaseNight`, `covenantsNight`.
- Committed artifact: `docs/reference/scripted-year-baseline.json`.

## Findings

- **EXP-01 (High)** no fixed-seed land-expansion margin; capital payback unproven.
