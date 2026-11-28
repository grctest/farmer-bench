# Verification — fence

## Method and evidence labels

This pack was rebuilt by **direct reads of current `src/farmbench/`** (and the designated `lat.md/` map) on 2026-11-28. No prior report was used to establish status; prior packs are labelled **historical**. No runtime dispatcher probe, `bun test`, full check chain or live provider was executed (no explicit operator authorization), so no claim is **runtime-probed** and no runtime success is asserted. No committed artifact (golden/reference output) is treated as proof of today's source behavior; such artifacts are **committed-artifact** evidence only. All findings are **source-verified**.

## Traced authority chain

| Step | Current symbol | Evidence |
|---|---|---|
| Tool registry | `tools/registry.ts#TOOL_REGISTRY` -> `tools/registry/infrastructure.ts#infrastructureToolEntries` | source-verified |
| Schema / exposure | `tools/input-schema-fallbacks.json#tools.register_infrastructure_asset`; handlers derive due day/cost/condition | source-verified |
| Availability | `tools/registry.ts#availableToolsForState`; phases `M/A/E` and `*`; operations domain | source-verified |
| Validation / normalization | `tools/registry-types.ts#stringArg/stringArgAny/numberArg/asRecord`; `invokeTool` | source-verified |
| Handler | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `protect_flood_assets` | source-verified |
| Engine mutation | `engine/infrastructure-assets.ts#addInfrastructureAsset`, `#inspectInfrastructureAsset`, `#repairInfrastructureAsset`, `#applyInfrastructureConstruction`, `#applyInfrastructureServiceDerates`, `#protectAssetsFromFlood` | source-verified |
| Night caller | `engine/automation.ts#runNightAutomations` -> `#advanceInfrastructureNight` (engine/infrastructure-assets.ts) | source-verified |
| Observation | `engine/observe-views.ts#projectInfrastructureView`, `engine/observe-alerts.ts#noticeEnablingTool`, `get_infrastructure_status` | source-verified |
| Ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `engine/scoring.ts#computeNav` | source-verified |
| Invariants | `engine/infrastructure-assets.ts#assertInfrastructureState`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Stage-by-stage verification result

| Stage | Verdict | Evidence | Finding(s) |
|---|---|---|---|
| 01 Identity/registration/discovery | Functional (with drift) | source-verified | F-06, F-07 |
| 02 Inspection/condition decay | Functional for direct path | source-verified | F-01 (work-order path) |
| 03 Night failure/notices | Functional, notice gap | source-verified | F-04 |
| 04 Field blocking/work gating | Functional, generic reason | source-verified | F-03 |
| 05 Build/repair/restoration | Partial | source-verified | F-01 |
| 06 Enterprise service interaction | Functional (theft) | source-verified | — |
| 07 Storm/flood/weather | Partial (flood live, storm dead) | source-verified | F-02, F-05 |
| 08 Observation/alerts | Partial | source-verified | F-04 |
| 09 NAV/write-down/scoring | Functional with asymmetry | source-verified | F-06, F-07 |
| 10 Failure modes/recovery | Partial | source-verified | F-03, F-04, F-05 |
| 11 Profit/invariants/repeatability | Not verifiable (economics) | source-verified for invariants | F-07 |

## Guard-path checks (source-derived)

- `assertInfrastructureState` bounds condition 0-100, due day 1-365, count <= 100, unique ids, known fields; a caller-forged `dueDay`/`conditionPct` is ignored by the handler and echoed in `ignoredArgs`.
- Rejected repair (`NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED`) mutates no state and posts no cash (verified in `repair_infrastructure_asset` and the tool).
- Direct cash repair posts one `repairs`/`cash` pair at the stored `repairCostCents`; a construct-work-order repair posts `costCents: 0` and stamps one work-order id (idempotent).
- No `flower_cooler` confusion: `INFRASTRUCTURE_ASSET_KINDS` is a closed 12-kind list; `fence` is present, `flower_cooler` is absent.

## Limitations

- A source-only audit can establish a defect (e.g., missing `assetIds` at the storm caller) but cannot assert that a dispatcher path succeeds, that a seeded 365-day run reaches terminal state, or that the entity is profitable. Those remain **Not verifiable**.
- Every file in this pack was rewritten from current source; no golden/reference artifact was modified.
