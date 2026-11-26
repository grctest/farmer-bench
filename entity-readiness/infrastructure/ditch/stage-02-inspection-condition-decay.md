# Stage 02 — Inspection and condition decay — ditch

Gate classification: **Partially functional (formula and handler live; year-boundary night risk disagrees)**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: inspection risk `min(0.95, ((100-condition)/100)*0.3 + overdue*0.002)` | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset:429-448` |
| source-verified: seeded `machinery` stream key `infrastructure:<id>` | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset:441-447` |
| source-verified: failed draw stamps failed/failedYearIndex/failedDay, not a condition penalty | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset:449-460` |
| source-verified: passed or failed inspection updates lastInspectedDay/lastInspectedYearIndex | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset:449-453` |
| source-verified: -15 condition penalty is applied at Night, not by inspection | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight:1229-1237` |
| source-verified: handler requires `context.seed` | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries:190-218` |
| source-verified: overdue clock formula disagrees across year boundary | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset:429-436 vs #advanceInfrastructureNight:1214-1217` |

## Full implementation trace

Public tool/action: `inspect_infrastructure_asset` / `inspect_infrastructure`, phase `M/A/E`, domain `operations`.
Schema/registration: one entry (infrastructure.ts:184-219); fallback schema admits `assetId`; dispatcher `validateToolArgs` + `normalizeToolArgKeys` then `invokeTool` (runner/tool-validation.ts:39-71; registry-types.ts:311-328; dispatcher.ts:1191,1407-1411). The tool context supplies `seed: session.run.seed` (dispatcher.ts:1389-1396).
Handler -> engine mutation: rejects with `VALIDATION_ERROR` when no seed, `UNKNOWN_ID` for an unknown asset, otherwise returns code `INSPECTION_DEFECT` on a failed draw or `OK` on a pass (infrastructure.ts:190-218). `inspectInfrastructureAsset` returns a new state with updated asset and `{asset, failed}` (infrastructure-assets.ts:461-474); no ledger posting occurs on inspection.
Scheduler/Night caller: condition decay is delegated to `advanceInfrastructureNight` (see stage 03), invoked from `runNightAutomations` (automation.ts:326-329) with the run seed.
Persisted state/invariants: inspection stamps are validated as a pair by `assertInfrastructureState` (infrastructure-assets.ts:1143-1150); failure stamps require both year and day (:1151-1158).
Observation/ledger: inspection result is returned in the tool envelope; no notice is emitted for a passed inspection, and a failed inspection sets state only (no notice until the next Night pass) (source-verified).
Evidence class: source-verified; no runtime probe.

## Entity-specific conclusion (ditch, due day 90)

NO live consumer of the ditch condition for drainage service. Tile drainage reads `state.fields[*].drainage.waterwayCondition` inside `effectiveDrainageCoefficientMmPerDay` (src/farmbench/engine/tile-drainage.ts), which is a separate field seam with no link to `extendedSystems.infrastructure.assets`. The only live consequences of a failed ditch are the generic work-order block (`infrastructureBlocksField`) and the generic pasture gate (`housing.ts#canAssignPasture`). `ditch_mowing` is an advisory chore (task-assignments.ts#TASK_KIND_SPECS) with no condition read.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
