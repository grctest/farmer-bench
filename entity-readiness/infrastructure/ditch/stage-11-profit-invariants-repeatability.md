# Stage 11 — Profit, invariants and repeatability — ditch

Gate classification: **Partially functional (state persists and invariants hold; economics not verifiable)**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: asset state lives in `extendedSystems.infrastructure.assets` | `src/farmbench/engine/infrastructure-assets.ts:15-23,281-287` |
| source-verified: `assertInfrastructureState` wired to hub and every tick | `src/farmbench/engine/state/invariants.ts:26,165; tick.ts:99-104` |
| source-verified: registration/repair costs are engine-derived and cash-settled | `src/farmbench/engine/infrastructure-assets.ts#infrastructureRegistrationCostCents:238-246; tools/registry/infrastructure.ts:118-158` |
| source-verified: no persisted benefit read for this kind outside generic gates | `grep of src/farmbench/engine and tools` |
| source-verified: night overdue clock disagrees across year boundary for never-inspected assets | `src/farmbench/engine/infrastructure-assets.ts:1214-1217 vs 429-436` |
| committed-artifact: published reference year is scripted-driver reproducibility, not entity profitability | `README.md; docs/reference/scripted-year-baseline.json` |

## Full implementation trace

Public tool/action: whole-season run/advance tools; no entity-specific profit tool.
Reachable/executed: a fixed seed, `standard` ruleset, an opening that must register `ditch` (no opening asset of this kind), and a 365-day horizon are required by the persona; this audit did not execute a run (no dispatcher probe, no bun test).
Persisted/durable: asset records persist through `extendedSystems.infrastructure` across ticks and phase/year boundaries; `assertStateInvariants` validates bounds, field references, id uniqueness, inspection and failure stamps on every tick and snapshot read (invariants.ts:98-169; tick.ts:99-104). The night overdue formula undercounts a never-inspected asset in year 2 (finding F-05).
Settled/economic: registration charges a published engine quote and repair charges the recorded cost; neither has an offsetting asset value or persisted service benefit in source, so a source-only audit cannot establish entity profitability. Technical support and economic viability are reported separately in README.md; neither generic reference profitability nor one seed establishes this entity's profitability.
Evidence class: source-verified for persistence and costs; committed-artifact for the reference baseline; no runtime-probed evidence; economic viability not verifiable.

## Entity-specific conclusion (ditch, due day 90)

NO live consumer of the ditch condition for drainage service. Tile drainage reads `state.fields[*].drainage.waterwayCondition` inside `effectiveDrainageCoefficientMmPerDay` (src/farmbench/engine/tile-drainage.ts), which is a separate field seam with no link to `extendedSystems.infrastructure.assets`. The only live consequences of a failed ditch are the generic work-order block (`infrastructureBlocksField`) and the generic pasture gate (`housing.ts#canAssignPasture`). `ditch_mowing` is an advisory chore (task-assignments.ts#TASK_KIND_SPECS) with no condition read.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
