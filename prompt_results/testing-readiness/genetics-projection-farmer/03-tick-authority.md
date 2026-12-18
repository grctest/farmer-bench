# Tick authority: who may change herd head counts

Design reading: `lat.md/livestock-systems.md#Genetics and breeding` and
`lat.md/livestock-systems.md#Advanced reproduction` put real herd-composition changes in the
Night systems and recorded reproduction interventions (`advanceHerdGestation`,
`advanceReproductionNight`, embryo transfer), never in planning helpers.
`lat.md/design-decisions.md#Immutable state` and `#Determinism first` explain the single choke
point.

## Source map (source-verified)

- `runTick` — `src/farmbench/engine/tick.ts:83-120`. It advances the clock, runs the registered
  systems in `CANONICAL_SYSTEM_ORDER` (`:26-43`, including `livestock`), then runs
  `assertSummaryInvariants` and (by default) `assertStateInvariants` (`:117`). There is no
  projection system and no projection hook.
- The livestock system is assembled in `src/farmbench/engine/livestock.ts`; the per-herd call
  is `advanceHerdForTick(herd, tickContext)` at `:579`, followed by `settleHerdBookValue`.
- `advanceHerdForTick` — `src/farmbench/engine/livestock-tick.ts:727`. Head-changing paths
  inside it are canonical: fox raid (`:775-782`), gestation/calving (`advanceHerdGestation`
  at `:783`, birth head applied at `:1829`, `recordHerdBirth` at `:1867`), and mortality
  (`settleMortality` at `:1560`), plus the per-head detail driver
  (`advanceHerdDetail`, `:1914`).
- Genetics ledger writes: `appendGeneticsRecord` is called from the per-head detail driver
  (`src/farmbench/engine/livestock-detail-tick.ts:179`, `:191`, `:524`) and from the cohort
  helper (`src/farmbench/engine/livestock-cohorts.ts:1462`). No tool calls it.

## The one persisted projection, and why it is not authority

Calving writes `sireGrowthProjection` (`livestock-tick.ts:1794`) onto the herd. That record is
read in only two places:

- `assertStateInvariants`'s herd-seam check (`src/farmbench/engine/state/invariants-livestock.ts:225-236`),
  which validates it as bounded numbers; and
- the herd observation (`src/farmbench/engine/observe-alerts.ts:4320-4338`), which publishes it
  as `growthBasis: 'advisory-projection'` with `growthSettlementInput: false`.

It never prices a sale, settles mortality or adds head. Head itself is bounded by the
invariant hub rather than by the projection: the summary labels include
`livestock.<id>.head` and `livestock.<id>.valueCents`
(`src/farmbench/engine/state/invariants.ts:1582-1589`), and the livestock invariant asserts
bounded scalar seams and bounded movement arrays (`invariants-livestock.ts:339-381`).

## Multi-year continuity

The clock is the only driver of the four-phase/365-day cycle inside `runTick`; a projection call
does not advance the clock and therefore cannot mature an animal, trigger a breeding window or
reach a calving date. Any head change observed after a projection call must come from a tick or
a recorded intervention.

## Runtime

Runtime-probed indirectly: after `get_genetics` (which internally may call `selectMatings`),
`H-001` was still 60 head and NAV was unchanged (see [01-genetics-projections.md](01-genetics-projections.md)).
A full multi-phase tick comparison was not re-probed in this session (environment limits);
`runtime not re-probed` for the multi-year claim, which is source-verified.

## Conclusion

Only the canonical livestock system changes head counts. No projection is wired into it.
