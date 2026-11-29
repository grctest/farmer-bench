# Verification — `field_entrance` re-run

Direct reads of current `src/farmbench/**` and permitted `lat.md/**` docs on 2026-11-28. No `bun test`, check chain, provider or dispatcher probe (no operator authorization). Persona: seed from `context.seed`/`automation.ts`, ruleset `standard`, canonical opening with registered field entrance (due 180, 100,000c), horizon 365 days. All claims **source-verified**; prior packs **historical/committed-artifact**; runtime **not re-probed**.

| Check | Result | Source |
|---|---|---|
| Kind, due 180, cost, bounds | Pass | `infrastructure-service.ts#infrastructureDueDay/infrastructureRegistrationCostCents`, `infrastructure-assets.ts#assertInfrastructureState` |
| Inspection + seed stream | Pass | `infrastructure-assets.ts#inspectInfrastructureAsset` |
| Night risk/15-point loss | Pass | `infrastructure-assets.ts#advanceInfrastructureNight:1644-1746`, `automation.ts:385` |
| Field/work-order block + structured gate | Pass | `infrastructureBlocksField`, `infrastructureFieldGate`, `scheduler/index.ts:826-862`, `housing.ts:431`, `field-work-irrigation-gates.ts:46` |
| Direct repair + NAV restore | Pass | `repairInfrastructureAsset`, `scoring-nav-helpers.ts` |
| Construct work order | Fail | FENT-02 |
| Storm damage to asset | Fail | FENT-01 |
| Flood protection tool | Fail | FENT-03 |
| Observation disclosure | Partial | FENT-04/05 |
| Single NAV pricer | Fail (low) | FENT-08 |

**Resolved since prior packs**: structured scheduler block names the failed asset (prior F-03); fallback schema no longer over-advertises ignored keys (prior F-06 schema leg). Source arithmetic establishes defects but cannot prove dispatcher success; economics remain not verifiable.
