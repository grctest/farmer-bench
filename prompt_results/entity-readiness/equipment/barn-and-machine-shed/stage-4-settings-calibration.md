# Stage 4 — Settings and calibration

**Entity:** `barn` / `machine_shed` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `place_livestock`, `lay_up_machine`, `protect_assets` | source-verified |
| Handler | `registry/housing.ts:326`; `registry/machinery-logistics.ts:1104`; `registry/infrastructure.ts:802` | source-verified |
| Engine mutation | `infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` (40% cap), flood exposure 15% (`:751+`); `lay_up_machine` records `layUpStructureId` | source-verified |
| Observation / ledger | `observe.ts:2377`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| 40% storm cap enforced in damage math | `infrastructure-assets.ts:751+` (capped severity) | source-verified | Effective | PASS |
| 15% flood exposure enforced | `infrastructure-assets.ts#protectAssetsFromFlood:1070` | source-verified | Effective | PASS |
| Lay-up records machines inside shed | `layUpMachine`/`layUpStructureId` (`registry/machinery-logistics.ts:1104`) | source-verified | Executed | PASS |
| Protection changes persisted exposure | `infrastructure-assets.ts:1070` + stamped asset state | source-verified | Effective | PASS |
| Unconfigured building not silently protected | `layUpCoverActive:1548` requires shed + condition | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
