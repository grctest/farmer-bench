# 20.1 Orientation — reach zero owned acres
Header: seed `1` (label only, not run) · single ruleset · canonical standard opening · 365d · runtime NOT re-probed.

| Tool | Registration/availability | Handler | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| `get_run_config` | foundation group | reader | `tools/registry/foundation.ts:175,1155` | source-verified | Exposed ✓ |
| `get_lease_status` | leases group phase `*` order 29.6 | agreements+next due | `tools/registry/leases.ts:1679-1689` | source-verified | ✓ discloses installments/notice/renewal days |
| `get_land_auctions` | `tools/registry/land-auctions.ts#landAuctionsToolEntries:117` | catalog windows | `:121` | source-verified | ✓ |
| `get_upcoming_obligations` | finance group | `engine/finance/obligations-night.ts#upcomingObligationItems:61` | `tools/registry/finance.ts:940` | source-verified | ✓ (amount defect F20-01) |
| `get_nav_breakdown` | observability | `computeDetailedNav` | `tools/registry/observability.ts:1341`; `engine/scoring.ts#computeDetailedNav:1652`; `engine/state/nav.ts#assessNavAcrossStates:48` | source-verified | ✓ (flex exclusion F20-04) |

Zero-owned reachability (key question): `buildOpeningState` (`engine/state/opening-scenarios.ts:71`) has only `standard` + seed-varied soil/machine variants — no tenant id — but canonical `buildStartingState` parcels = `[one leased parcel]` (scenario.ts:581-589) and leases = `[startingLease]` (:778). So the shipped opening already satisfies “owns no land” for parcels; the agent need not sell land. Tenure type `owned|leased` is `engine/state/land-state.ts#LandParcelState:17` (re-exported types.ts:178). Chain proof as in prompt19 §01 (registry.ts:584/745/771/837; dispatcher.ts:967/1051). **Verdict: Pass.**
