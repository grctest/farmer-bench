# Verification — pump

**Method / labels.** Direct reads of current `src/farmbench/` and designated `lat.md/` on 2026-11-28. Prior packs are **historical/committed-artifact**, not evidence of current status. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Registry/tools | `TOOL_REGISTRY` -> `infrastructureToolEntries` | source-verified |
| Schema/availability | fallback schema + `availableToolsForState` | source-verified |
| Handler | register/inspect/repair/status/protect tools (infrastructure.ts) | source-verified |
| Engine | `addInfrastructureAsset`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyInfrastructureServiceDerates` | source-verified |
| Night | `automation.ts#runNightAutomations` -> `advanceInfrastructureNight` | source-verified |
| Observation | `observe-views.ts#projectInfrastructureView`, `observe-alerts.ts#noticeEnablingTool`, status tool (`waterServiceAvailable`) | source-verified |
| Ledger/NAV | `postLedgerEntry`, `infrastructureAssetNavValueCents`, `computeNav` | source-verified |
| Invariants | `assertInfrastructureState`, `assertStateInvariants` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| 01 Identity | Functional (drift) | F-06, F-07 |
| 02 Inspection | Functional (direct) | F-01 (work-order) |
| 03 Night failure | Functional, notice gap | F-04 |
| 04 Field blocking | Functional, generic reason | F-03 |
| 05 Repair | Partial | F-01 |
| 06 Service (stock water) | Functional | — |
| 07 Storm/flood | Partial | F-02, F-05 |
| 08 Observation | Partial | F-04 |
| 09 NAV | Functional + asymmetry | F-06, F-07 |
| 10 Failure modes | Partial | F-03/F-04/F-05 |
| 11 Profit/invariants | Not verifiable | F-07 |

**Guard checks:** caller `dueDay`/`conditionPct`/`repairCostCents` ignored; duplicate/unknown kind rejected; rejected repair no cash; failed construct no condition; `waterServiceAvailable` derived from state factor 0 for pump. **Limitation:** source proves defects, not dispatcher success or profitability; no runtime claim.
