# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed `--seed 1` probe show domain growth, a fixed system
set and a clean re-baseline at settlement, or is the pivot cosmetic?

## Static three-property audit (runtime not re-probed)

Per operator constraint, **no** tests, harnesses, CI checks, or fixed-seed
dispatcher probe were executed. The three properties were instead traced to live
callers in current source:

1. **Domain growth — live, not cosmetic.**
   - `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
     (`...:1812+`) appends `state.livestock`;
     `src/farmbench/tools/livestock/registry-livestock-bees.ts:303-354` appends
     `state.apiary`; `src/farmbench/tools/registry/machinery.ts:1165+` appends
     `state.machinery.machines`.
   - `src/farmbench/engine/active-domains.ts#activeDomains:11-35` reads those exact
     arrays; `src/farmbench/engine/observe.ts#buildObservation:4367-4368` publishes
     `domains`/`capabilities`; `src/farmbench/runner/dispatcher.ts:1266,1274` and
     `src/farmbench/tools/registry.ts:1065-1074` consume them for tool gating.
   - Land is the exception: `buy_land` mutates `state.land.parcels`
     (`leases.ts:935-969`) but no `land` domain/capability row exists (F2).
2. **Fixed system set — enforced.**
   - `src/farmbench/runner/phase-advance.ts:116` →
     `src/farmbench/engine/facade.ts#endPhase:326-344` →
     `src/farmbench/engine/tick.ts#runTick:90-92` →
     `src/farmbench/engine/tick.ts#assertSameSystemSet:127-141`, with
     `expectedSystems` built from catalog options at
     `src/farmbench/runner/dispatcher.ts:466-467` and
     `src/farmbench/engine/systems.ts#standardSystemNames:131-149`. A pivot cannot
     alter those options, so the compared name set is unchanged.
3. **Clean re-baseline — works with `amend: true`.**
   - `src/farmbench/engine/farm-plan.ts#recordFarmPlan:112-143` sets
     `revision`/`supersedes`; `#latestFarmPlan:203-224` resolves the current
     baseline; `src/farmbench/tools/registry/farm-plan.ts#get_farm_plan_status:110-118`
     and `src/farmbench/engine/observe.ts:4021,4373` expose it. Without `amend`,
     the call fails opaquely (F1).

## Settlement cadence

- `src/farmbench/engine/facade.ts#endPhase:329-335` runs the full invariant hub and
  domain-capability gate on the night close; `src/farmbench/engine/tick.ts:109-118`
  runs the summary tier every tick. Nothing about the pivot bypasses these gates.
- NAV/settlement follows `src/farmbench/engine/state/nav.ts#navFor` with the
  holding/forced basis rule (`lat.md/state-model.md#NAV views:47-53`); the pivot
  changes the farm's assets, which is the intended economic effect.

## What works

- Static evidence supports all three properties for the livestock/bees/machinery
  legs; the land leg is live economically but unobservable as a domain.
- Snapshot commits hash state, ledger and events
  (`lat.md/state-model.md#Canonical envelopes:15-21`), so a recorded pivot and
  re-baseline would be replay-identical under `--seed 1`.

## What is broken or missing for an agent

- **F7 (Low): no committed pivot-evidence artifact.** No driver or reference
  artifact in the checkout asserts the three properties together. The reference
  year is NAV-only (`docs/reference/scripted-year-baseline.json`), and the prior
  report in this folder already noted the absence. A future regression in domain
  growth or re-baseline would not be caught by a committed fixture.
- **F1/F2/F3/F4** (see [findings-and-fixes.md](findings-and-fixes.md)) mean that even
  though the pivot is physically live, an agent's *evidence* for it is incomplete:
  no land domain, no farm/bees capability rows, an opaque re-baseline failure, and
  a divergent `systems` view for non-dispatcher callers.

**Suggested probe (NOT executed here):** a `--seed 1` dispatcher script that (a)
files a plan, (b) calls the four purchases, (c) asserts `activeDomains` gains
`livestock, apiary, bees, machinery`, (d) asserts `session.expectedSystems` is
byte-identical before/after, and (e) asserts `latestFarmPlan(...).supersedes` is
the first plan id. This is left as the fix for F7.

**Evidence:** source-verified; **runtime-probed: NONE** (operator constraint).
