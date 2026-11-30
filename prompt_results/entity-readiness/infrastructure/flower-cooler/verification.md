# Verification — flower cooler

**Method / labels.** Direct reads of current `src/farmbench/` and the designated `lat.md/` docs on 2026-11-28. Prior packs are **historical/committed-artifact**, not current evidence. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All active findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Kind/spec | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS / #FLOWER_COOLER_BUILD_SPEC` | source-verified |
| Builder | `infrastructure-assets.ts#buildFlowerCoolerStructure 423-487` | source-verified |
| Build tool enum | `tools/registry/structures.ts 315-323` | source-verified |
| Gates | `infrastructure-assets.ts#flowerCoolingGate / #flowerCoolerCapacityGate` | source-verified |
| Hold caller | `tools/registry/storage.ts#holdFlowers 1073-1088` | source-verified |
| Night decay | `crop-quality.ts 1028-1049 / flower-quality.ts#advanceFlowerQuality` | source-verified |
| Sale spoilage | `market-system.ts 388 / infrastructure-assets.ts#failedStorageSpoilageFactor` | source-verified |
| Observation | `observe-views.ts#projectInfrastructureView` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| stage-1-identity-catalog-discovery | Partial (engine-ready, unreachable) | ['F-C1'] |
| stage-2-construction-cash-lead-placement | Partial (unreachable) | ['F-C1', 'F-C4'] |
| stage-3-bunch-capacity-entry-gate | Functional | none |
| stage-4-holding-temperature-humidity | Functional | ['F-C5'] |
| stage-5-nightly-decay-grade-spoilage | Partial | ['F-C5'] |
| stage-6-decay-to-price | Functional | none |
| stage-7-inspection-failure-repair-weather | Partial | ['F-C1', 'F-C4', 'F-C5'] |
| stage-8-enabling-tool | Partial (hold gate only) | ['F-C1', 'F-C3'] |
| stage-9-operating-cost-labour | Not wired | ['F-C4'] |
| stage-10-observation-recovery | Partial | ['F-C4'] |
| stage-11-resale-nav | Partial | ['F-C1', 'F-C6'] |
| stage-12-failure-recovery | Partial | ['F-C1', 'F-C4'] |
| stage-13-profit-invariants-repeatability | Not verifiable | ['F-C6'] |

**Guard checks.** Caller temp/RH/grade/price keys ignored on hold (`holdingSource:'cooler'`); only integer positive bunch lots accepted; over-capacity refuses non-destructively; no cooler build tool exists; no recurring energy posting exists.

**Limitation.** Source reads prove defects, reachability gaps and arithmetic impossibilities; they cannot prove a `invokeTool` path succeeds, that a 365-day run reaches terminal state without harness faults, or that the entity is profitable. Those claims stay **Not verifiable** until an authorized fixed-seed dispatcher probe is run.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `FLOWER_COOLER_CAPITAL_CENTS`, `scoring.ts#computeNav`, `infrastructureDueDay`, `COLD_STORE_FLOOD_DAMAGE_FACTOR / COLD_STORE_FLOOD_PROTECTION_FACTOR`, `computeNav`, `infrastructure-assets.ts#buildFlowerCoolerStructure (no tool caller)`, `infrastructure-assets.ts#flowerCoolerCapacityGate`, `tools/registry/storage.ts#holdFlowers`, `flowerCoolingGate`, `flower-quality.ts#advanceFlowerQuality (stamped values)`, `infrastructure-assets.ts#failedStorageSpoilageFactor`, `flowerCoolingGate at hold only`, `sale path ungated (F-C3)`, `flower-enterprise.ts#coolerCostCents (no recurring poster)`.
