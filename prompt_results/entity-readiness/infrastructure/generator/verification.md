# Verification — generator

**Method / labels.** Direct reads of current `src/farmbench/` and the designated `lat.md/` docs on 2026-11-28. Prior packs are **historical/committed-artifact**, not current evidence. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All active findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Registry/tools | `tools/registry.ts#TOOL_REGISTRY → infrastructureToolEntries` | source-verified |
| Power bridge | `power-system.ts#generatorInfrastructureFactor / #generatorUsable / #powerAvailable` | source-verified |
| Fuel burn | `power-system.ts#advancePowerNight` | source-verified |
| Install caller | `automation-assets.ts 213` | source-verified |
| Night failures | `infrastructure-assets.ts#advanceInfrastructureNight` | source-verified |
| Storm caller | `events.ts 818-832` | source-verified |
| Observation | `observe-views.ts#projectInfrastructureView + observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| NAV/invariants | `scoring.ts#collectRawSums + infrastructure-assets.ts#assertInfrastructureState` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| stage-01-identity-registration-discovery | Functional (drift) | ['F-06', 'F-07', 'F-G1'] |
| stage-02-inspection-condition-decay | Functional (direct); work-order gap | ['F-01'] |
| stage-03-night-failure-notices | Functional; notice-map gap | ['F-04'] |
| stage-04-field-blocking-work-gating | Functional (scheduler fixed) | none |
| stage-05-build-repair-condition-restoration | Partial | ['F-01'] |
| stage-06-enterprise-service-interaction | Partial (registration seam) | ['F-G1'] |
| stage-07-storm-flood-weather-damage | Partial | ['F-02', 'F-05'] |
| stage-08-observation-alerts | Partial | ['F-04'] |
| stage-09-nav-write-down-scoring | Functional + asymmetry | ['F-06', 'F-07'] |
| stage-10-failure-modes-recovery | Partial | ['F-02', 'F-04', 'F-G1'] |
| stage-11-profit-invariants-repeatability | Not verifiable | ['F-07'] |

**Guard checks.** Caller due/condition/cost keys ignored; generator registration does not install power capacity; failed asset derates `generatorUsable`; storm caller omits asset ids; flood tool omits infrastructure ids; power continuity NAV bucket has no producer.

**Limitation.** Source reads prove defects, reachability gaps and arithmetic impossibilities; they cannot prove a `invokeTool` path succeeds, that a 365-day run reaches terminal state without harness faults, or that the entity is profitable. Those claims stay **Not verifiable** until an authorized fixed-seed dispatcher probe is run.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `power-system.ts#GENERATOR_REGISTRATION_KW / #GENERATOR_REGISTRATION_FUEL_L`, `generatorInfrastructureFactor`, `advancePowerNight`, `infrastructureDueDay`, `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `scheduler/index.ts#infrastructureFieldGate`, `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `events.ts#createEventSystem (assetIds)`, `infrastructureAssetNavCents -> scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `computeNav`, `scoring.ts#computeNav`, `capped service factors`.
