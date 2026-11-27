# Capacity-rebind farmer — readiness audit index

Scope: one narrow systems lens — **buying machines or hiring crew actually rebinds dispatch slots.**

## Evidence convention

All claims are **source-verified** with exact file/symbol and live-caller chains. **No runtime probe was run** (`bun` unavailable), so no `--seed 1` before/after dispatch count is claimed.

## Stage documents

1. [Orientation](01-orientation.md) — capacity, slots and idle resources visible to the agent.
2. [Baseline capacity](02-baseline-capacity.md) — `capacityResourcesForState` derivations.
3. [Phase capacity](03-phase-capacity.md) — `phaseCapacity` slot math and live callers.
4. [Capacity purchase](04-capacity-purchase.md) — `buy_machine`/`hire_worker` state mutations.
5. [Rebinding](05-rebinding.md) — same-phase recomputation after purchase.
6. [Default fallback](06-default-fallback.md) — `DEFAULT_CAPACITY_RESOURCES` role.
7. [Throughput check](07-throughput-check.md) — dispatch settlement, not just display.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.

## Verdict

**The suspected frozen-default seam is absent.** Capacity is recomputed from live state on every phase and on each read; purchases and hires genuinely change crew/machine/truck counts. The remaining issues are configuration overrides: a raised `base.machines` floors the derived count, and explicit `ownerCapacityMultiplier`/`effectiveCrewHoursFactor` in the session base suppress live injury/onboarding state.

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 Medium (machine floor masks purchases), F2 Medium (session base can suppress live owner/onboarding multipliers), F3 Low (`base.crew` ignored by derivation).

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/scheduler.md#Capacity`, `lat.md/machinery-labor.md#Contractor capacity`, `lat.md/scheduler.md#Carry-over and resume`, `#Scheduling loop`.
