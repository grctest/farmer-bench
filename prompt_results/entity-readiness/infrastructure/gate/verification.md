# Verification — gate

**Method / labels.** Rebuilt by direct reads of current `src/farmbench/` and the designated `lat.md/` map on 2026-11-28. No prior report establishes status (prior packs: **historical/committed-artifact**). No dispatcher probe, `bun test`, check chain or live provider was run (no operator authorization): no claim is **runtime-probed**; committed artifacts are dated evidence only. All current findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Registry -> tools | `tools/registry.ts#TOOL_REGISTRY` -> `infrastructureToolEntries` | source-verified |
| Schema / availability | `input-schema-fallbacks.json` + `availableToolsForState`; phases M/A/E and * | source-verified |
| Handler | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `protect_flood_assets` | source-verified |
| Engine mutation | `addInfrastructureAsset`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyInfrastructureServiceDerates` | source-verified |
| Night | `automation.ts#runNightAutomations` -> `advanceInfrastructureNight` | source-verified |
| Observation | `observe-views.ts#projectInfrastructureView`, `observe-alerts.ts#noticeEnablingTool`, status tool | source-verified |
| Ledger / NAV | `ledger.ts#postLedgerEntry`, `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `scoring.ts#computeNav` | source-verified |
| Invariants | `assertInfrastructureState`, `assertStateInvariants` | source-verified |

| Stage | Verdict | Finding(s) |
|---|---|---|
| 01 Identity | Functional (drift) | F-06, F-07 |
| 02 Inspection | Functional (direct) | F-01 (work-order path) |
| 03 Night failure | Functional, notice gap | F-04 |
| 04 Field blocking | Functional, generic reason | F-03 |
| 05 Repair | Partial | F-01 |
| 06 Service (theft) | Functional | — |
| 07 Storm/flood | Partial | F-02, F-05 |
| 08 Observation | Partial | F-04 |
| 09 NAV | Functional + asymmetry | F-06, F-07 |
| 10 Failure modes | Partial | F-03/F-04/F-05 |
| 11 Profit/invariants | Not verifiable (economics) | F-07 |

**Guard checks (source-verified):** caller `dueDay`/`conditionPct`/`repairCostCents` ignored and echoed in `ignoredArgs`; duplicate/unknown kinds rejected; rejected repair posts no cash; failed construct job grants no condition. `flower_cooler` is absent from `INFRASTRUCTURE_ASSET_KINDS` — no confusion with this asset. **Limitation:** source can prove defects, not dispatcher success or profitability; no runtime claim is made.
