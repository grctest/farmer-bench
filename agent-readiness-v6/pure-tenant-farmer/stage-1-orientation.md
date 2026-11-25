# Stage 1 — Orientation

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`get_run_config`, `get_lease_status`, `get_land_auctions`, `get_upcoming_obligations`, and `get_nav_breakdown`: verify how to reach a zero-owned-acre state from the actual opening rather than assuming a built-in tenant opening.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries` | reads registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | no-arg reads admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | read path |
| Handler | lease/auction/finance invokes | return state-derived reads |
| Engine mutation | none (read-only) | — |
| Scheduler / Night caller | not applicable | — |
| Persisted state / invariants | `src/farmbench/engine/state/land-state.ts#LandParcelState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | tenure records validated |
| Observation | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | rent payable wall published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `src/farmbench/engine/state/nav.ts#assessNavAcrossStates` | tenant NAV excludes leased land value |

## Positive path

There is no dedicated tenant opening; the default opening has owned parcels. A zero-owned-acre state is constructible with `sell_land` (`src/farmbench/tools/registry/leases.ts`) followed by leasing. `get_run_config`/`get_nav_breakdown` show the path, and `get_upcoming_obligations` surfaces fixed-rent due dates.

## Negative / guard path

Reads are non-destructive; an absent lease or auction list yields empty data. `resolveRunConfig` only reprices owned parcels and preserves bit-identical standard runs.

## Findings

No stage-specific finding.
