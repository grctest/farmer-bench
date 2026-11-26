# Stage 2 — What the hire actually does versus what it records

Verdict: **Not functional for drainage; functional for plain tillage.** Evidence class: **source-verified** (complete call graph read; no runtime probe).

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| Immediate `tiling` hire completes a real `till` work-order effect | `machinery.ts#hire_contractor` `opMap` 1228 → synthetic order 1287–1307 → `applyFieldOperationCompletion` 1308 | source-verified | pass |
| Booked future `tiling` completes a real `till` effect at Night | `coop-system.ts#contractorBookingFieldEffect` 389–397 → `applyFieldOperationCompletion`; `settleDueContractorBookings` 479; caller `labor-system.ts:606–611` | source-verified | pass |
| The till completion installs tile / changes soil-water or drainage state | `crop-operations.ts#applyFieldOperationCompletion` till branch 1091–1180 writes residue, organic matter, compaction, lime, weed seedbank, P stratification, plough flag, `lastTillageDay`; **no** `drainage`, `tileInstalled`, `waterMm`, `wetSpotFraction` write | source-verified | **fail (`TDI-C1`)** |
| All drainage benefits require `drainage.tileInstalled === true` | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` 119–135 (`123`), `drainedWaterloggingFactor` 195–232, `drainageTrafficabilityGain` 269–282 (`272`), `tileReopensField` 289–316 (`309`) | source-verified | pass (precondition) |
| Only `install_tile` sets `tileInstalled = true` | `field-work.ts#install_tile` ~825–975, `installTile(...)` at 948 (`tile-drainage.ts#installTile` 95–102); no other writer of `drainage` in `src/farmbench` | source-verified | pass |
| Live drainage/blowout passes read the installed tile | `agronomy-field-weather.ts:127–199` (blowout, gated `tileInstalled === true` at 128), `:250–265` (`tileDrainageForSoilWater`) | source-verified | pass |
| `tiling` cost posts to `contractor_expense`, not `structures` | `machinery.ts:1317–1329` and `coop-system.ts:480–492` | source-verified | pass |
| `install_tile` cost posts to `structures` (NAV-bearing) | `field-work.ts:923–935` (`structures` debit) | source-verified | pass |

## Full trace

- **Public tool/action + exact schema:** `hire_contractor` with `{service:'tiling', fieldId, acres, startDay?/bookOnly?}`; closed generated schema from `input-schema-fallbacks.json#tools.hire_contractor` (see stage 1). No `tileInstalled`, `tile`, or drainage-design argument exists on `hire_contractor`.
- **Registration / availability predicate:** `machinery.ts#machineryToolEntries` order 72, phase `M/A/E`; `registry.ts:498–517` external-labour gate; `dispatcher.ts:966–979`.
- **Handler:** `machinery.ts:894–1425`. Immediate path `1192–1424`; future-booking path `1016–1191`.
- **Engine mutation:** `applyFieldOperationCompletion` (`crop-operations.ts:1000–1180`) for `till`; mutation is residue/compaction/lime/plough/stand-clearing only. No call to `installTile` (`tile-drainage.ts:95`) anywhere in the contractor or Night-settlement code.
- **Scheduler/Night caller:** immediate path is synchronous in the tool; booked path settles through `labor-system.ts#runNightDomainPasses` → `settleDueContractorBookings` (`coop-system.ts:402–515`) → `contractorBookingFieldEffect` 321–399 → same `applyFieldOperationCompletion`.
- **Persisted state + invariants:** `state.fields[i]` receives tillage fields; `state.workOrders` appends a `CONTRACTOR` order (`machinery.ts:1369–1390`, `coop-system.ts#contractorBookingWorkOrder` 280–318); `state.scheduled` booking removed at settlement (`coop-system.ts:500`). `assertStateInvariants` (`state/invariants.ts`) has no tile-specific field invariant for the hire path (tile fields are optional seams).
- **Observation / alert:** field view publishes `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct` (`observe.ts:535–540`). After a `tiling` hire these remain at their prior values (false/absent), so an agent that reads them sees no drainage.
- **Ledger / NAV settlement:** immediate `machinery.ts:1317–1329`; deferred `coop-system.ts:480–492`. Debit `contractor_expense` / credit `cash` exactly once per execution. No `structures` asset is created, so NAV (`scoring.ts#defaultPricers.accountBalance` 148–156, structures bucket 163) loses cash without gaining a drainage asset.
- **Exact source symbols:** `machinery.ts:1228, 1287–1308`; `crop-operations.ts:1000, 1091–1180`; `coop-system.ts:321–399, 402–515`; `tile-drainage.ts:95–102, 119–135`; `field-work.ts:948`; `agronomy-field-weather.ts:127–199, 250–265`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** (till) · **Effective fail for drainage (`TDI-C1`)** · Observable+recoverable **pass** (state honestly shows no tile) · Settled+durable **pass for cash, fail for field value** · Repeatable+economical **partial** (`TDI-H3`).

Finding: `TDI-C1` (Critical), `TDI-H3` (High).
