# Verification — `gate` re-run

Direct reads of current `src/farmbench/**` and permitted `lat.md/**` docs on 2026-11-28. No `bun test`, check chain, provider or dispatcher probe (no operator authorization). Persona: seed from `context.seed`/`automation.ts`, ruleset `standard`, canonical opening with registered gate (due 140, 100,000c), horizon 365 days. All claims **source-verified**; prior packs **historical/committed-artifact**; runtime **not re-probed**.

| Check | Result | Source |
|---|---|---|
| Kind, due 140, cost, bounds | Pass | `infrastructure-service.ts#infrastructureDueDay/infrastructureRegistrationCostCents`, `infrastructure-assets.ts#assertInfrastructureState` |
| Inspection + seed stream | Pass | `infrastructure-assets.ts#inspectInfrastructureAsset` |
| Night risk/15-point loss | Pass | `infrastructure-assets.ts#advanceInfrastructureNight:1644-1746`, `automation.ts:385` |
| Field/pasture block + structured gate | Pass | `infrastructureBlocksField`, `infrastructureFieldGate`, `scheduler/index.ts:826-862`, `housing.ts:431`, `field-work-irrigation-gates.ts:46` |
| Theft service consequence | Pass (live) | `farm-security.ts#theftExposureFactor:86-95`, `THEFT_UPLIFT_BY_ASSET.gate = 0.2` |
| Direct repair + NAV restore | Pass | `repairInfrastructureAsset`, `scoring-nav-helpers.ts` |
| Construct work order | Fail | GAT-02 |
| Storm damage to asset | Fail | GAT-01 |
| Flood protection tool | Fail | GAT-03 |
| Observation disclosure | Partial | GAT-04/05 |
| Single NAV pricer | Fail (low) | GAT-07 |

**Resolved since prior packs**: structured scheduler block names the failed asset (prior F-03); fallback schema no longer over-advertises ignored keys (prior F-06 schema leg); prior "no live service consumer" premise does not reproduce (theft is live). Source arithmetic establishes defects but cannot prove dispatcher success; economics remain not verifiable.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `THEFT_UPLIFT_BY_ASSET.gate`, `theftExposureFactor`, `infrastructureDueDay`, `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `scheduler/index.ts#infrastructureFieldGate`, `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `events.ts#createEventSystem (assetIds)`, `infrastructureAssetNavCents -> scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `computeNav`, `scoring.ts#computeNav`, `capped service factors`.
