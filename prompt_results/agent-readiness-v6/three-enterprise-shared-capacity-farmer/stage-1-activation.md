# Stage 1 — Activation

**Verdict:** Fully functional. Three activated enterprises contribute their own work-order sets from one opening state, and each domain's tools are gated by the same derived state.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Domains derived from state | `src/farmbench/engine/active-domains.ts#activeDomains:11` | source-verified | pass |
| Domain prerequisite filter | `src/farmbench/tools/registry.ts#availableToolsForState:715` (`hasDomain`) | source-verified | pass |
| Greenhouse tools on field-work seam | `src/farmbench/tools/registry/greenhouse.ts:43` (`domain: 'field_work'`) | source-verified | pass |
| Work orders per field/enterprise | `src/farmbench/engine/scheduler/index.ts#runScheduler:600` | source-verified | pass |

## Complete trace

- **Exposed:** one registry entry per tool; `TOOL_BY_NAME` asserts uniqueness (`registry.ts:636-645`); greenhouse tools live on `field_work`, apiary on `apiary`/`bees`, dairy on `livestock`.
- **Reachable:** `availableToolsForState` filters by tool `available`, `prerequisite` → `hasDomain`, phase and `externalLaborAllowed`. Dairy/apiary/machinery domains activate from persisted herd/apiary/fleet state.
- **Executed:** each enterprise creates work orders through the scheduler; `runScheduler` resumes weather-paused orders and indexes all fields together.
- **Effective:** all three enterprise work orders are advanced in the same pass against one `effectiveResources` budget.
- **Observable/recoverable:** `observe`/`observe-views` disclose domain capability via `domainCapabilityMap`; enabling tools named on gates.
- **Settled/durable:** per-enterprise lots settle into inventory; NAV buckets persist.
- **Repeatable/economical:** idempotent across ticks; economic payback not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `capacityResourcesForState`, `generatorBurnForNight`, `ancillaryIncomeCents`, `computeNav`. Historical stage analysis above is retained.
