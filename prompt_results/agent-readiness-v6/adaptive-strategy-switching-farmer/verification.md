# Verification - adaptive strategy-switching farmer

## Recorded inputs

Seed `15`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `farmPlanToolEntries` | `src/farmbench/tools/registry/farm-plan.ts:22,64,103` |
| `recordFarmPlan`, `farmPlanVariance`, `latestFarmPlan` | `src/farmbench/engine/farm-plan.ts` |
| `activeDomains`, `domainCapabilityMap`, `assertDomainCapabilities` | `src/farmbench/engine/active-domains.ts` |
| `createStandardSystems`, system assertion | `src/farmbench/engine/systems.ts`; `src/farmbench/engine/tick.ts#assertSameSystemSet` |
| `setResumeConditions`, `autoResumeDecision` | `src/farmbench/engine/scheduler/carry-over.ts`; tool `src/farmbench/tools/registry/scheduler.ts:1243` |
| `retire_enterprise` | `src/farmbench/tools/registry/diversification.ts:644` (livestock branch wipes `state.livestock`) |

## What the source establishes

- Pivots are additive: new domains activate from state presence while the canonical system set stays fixed.
- The livestock exit is not settled, unlike the apiary exit.

## What the source cannot establish

- That any pivot sequence yields a positive year after switch costs on a fixed seed.
- Runtime success of the full dispatcher loop (no probe run).
