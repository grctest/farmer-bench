# Capacity-rebind — readiness audit index

Scope: **buying machines or hiring crew actually rebinds dispatch slots**, through public tools in a fixed-seed `--seed 1` season.

## Evidence convention (re-audit 2026-11-28)

- **[source-verified]** — direct read of current `src/`, live-caller chain named.
- **[runtime-probed]** — Node 26 `--experimental-strip-types` helper probe at seed 1; commands + outputs in stage docs.
- **[committed-artifact]** — `git blame`/commit id for the gap that was closed.
- No full 365-day dispatcher run (`bun` unavailable); no dispatch-count transcript claimed.

## Stage documents

1. [Orientation](01-orientation.md) — capacity and idle slots in observation.
2. [Baseline capacity](02-baseline-capacity.md) — `capacityResourcesForState` derivations.
3. [Phase capacity](03-phase-capacity.md) — `phaseCapacity` slot math.
4. [Capacity purchase](04-capacity-purchase.md) — `buy_machine`/`hire_worker` mutations.
5. [Rebinding](05-rebinding.md) — same-phase recomputation after purchase.
6. [Default fallback](06-default-fallback.md) — `DEFAULT_CAPACITY_RESOURCES` role.
7. [Throughput check](07-throughput-check.md) — dispatch settlement, not just display.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.
9. [Findings and fixes](findings-and-fixes.md) — severity-ranked, with now-fixed item.

## Verdict

**The suspected frozen-default seam is fixed.** Commit `d65e9624` changed `machines: Math.max(base.machines, serviceable.length)` to a state-derived count with `base.machines` used only when the farm owns no machines; a seed-1 probe with `base.machines:4` and one owned tractor now yields `machines:1`. Capacity is recomputed from live state on every phase and read, and purchases/hires change bindings. Two configuration gaps remain: session-base multipliers can override live injury/onboarding state, and `base.crew` is silently discarded while the published default still says `crew:2`.

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/scheduler.md#Capacity`, `#Scheduling loop`, `lat.md/machinery-labor.md#Contractor capacity`, `lat.md/scheduler.md#Carry-over and resume`.
