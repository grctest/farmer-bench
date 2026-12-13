# Stage 7 - Reorder probe

## Can the pass order be swapped at runtime?

- **Across tick systems:** no. `runTick` calls `validateSystemOrder` on every tick (`src/farmbench/engine/tick.ts:97`, `:144-165`), which throws on an out-of-canonical-order or duplicated system. `assertSameSystemSet` (`:127-141`) separately requires the exact expected set. So a swapped `labor`/`finance` assembly fails loudly; payroll and scoring cannot silently change.
- **Within labor:** the sequence in `runNightDomainPasses` (`labor-system.ts:533-572`) is hard-coded; there is no run config or tool that reorders it. The only order-sensitive coupling (delegation -> performance -> payroll -> finance) is therefore fixed by code.
- **No-labour branch (F2):** when `state.labour === undefined`, `advanceDelegationNight` runs on every non-Night phase (`:651`) and is skipped at Night (`runNightDomainPasses(..., isNight, ...)` at `:643-649`, where `delegationAdvanced=true` suppresses it at `:541`). That is the one place the documented Night-only order is not followed, and it is not agent-triggered.

## What a swapped order would change (source-reasoned)

If performance ran before delegation, an unreviewed overdue task would be skipped that night (status not yet terminal, `worker-performance.ts:276-284`) and scored on a later night; payroll withholding would still see the failed task in the same Night because payroll is in the labor system after the domain passes. So the SWAP would mostly delay the performance EWMA by a night, not change payroll. The order is nevertheless fixed and asserted.

## What is missing

- No test or runtime guard covers the internal `runNightDomainPasses` order - only the system-level order is asserted. A unit-level order contract would close that (F2).
