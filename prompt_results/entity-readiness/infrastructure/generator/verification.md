# Verification — generator

**Method / labels.** Direct reads of current `src/farmbench/` and designated `lat.md/` on 2026-11-28. Prior packs are **historical/committed-artifact**. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Registry/tools | `TOOL_REGISTRY` -> `infrastructureToolEntries`; `refuel_generator` | source-verified |
| Schema/availability | fallback schema + `availableToolsForState` | source-verified |
| Handler | register/inspect/repair/status/protect/refuel tools | source-verified |
| Engine | `addInfrastructureAsset`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyInfrastructureServiceDerates` | source-verified |
| Night | `automation.ts#runNightAutomations` -> `advanceInfrastructureNight`; `power-system.ts#advancePowerNight` | source-verified |
| Observation | `projectInfrastructureView`, `noticeEnablingTool`, status tools (`get_power_status`) | source-verified |
| Ledger/NAV | `postLedgerEntry`, `infrastructureAssetNavValueCents`, `computeNav` | source-verified |
| Invariants | `assertInfrastructureState`, `assertStateInvariants` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| 01 Identity | Functional (drift) | F-06, F-07 |
| 02 Inspection | Functional (direct) | F-01 (work-order) |
| 03 Night failure | Functional, notice gap | F-04 |
| 04 Field blocking | Functional, generic reason | F-03 |
| 05 Repair | Partial | F-01 |
| 06 Power interaction | Bridge live, capacity gap | F-G1 |
| 07 Storm/flood | Partial | F-02, F-05 |
| 08 Observation | Partial | F-04 |
| 09 NAV | Functional + asymmetry | F-06, F-07 |
| 10 Failure modes | Partial | F-03/F-04/F-05/F-G1 |
| 11 Profit/invariants | Not verifiable | F-07, F-G1 |

**Power-seam checks (source-verified):** `generatorInfrastructureFactor` -> `generatorUsable` -> `powerAvailable`; `generatorNightFuelLitres` uses 0.05 L/kW-night with a 1 L floor; `advancePowerNight` posts fuel to the `utilities` ledger once per night; `lowGeneratorReserveAlert` offers `refuel_generator` below 2 nights. **Guard checks:** caller `dueDay`/`conditionPct` ignored; duplicate/unknown kind rejected; rejected repair no cash; failed construct no condition. **Limitation:** source proves defects, not dispatcher success or profitability; an outage scenario was not runtime-probed.
