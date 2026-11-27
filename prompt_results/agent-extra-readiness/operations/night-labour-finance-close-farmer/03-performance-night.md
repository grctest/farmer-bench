# Stage 3 — Performance night

Question: does `advanceWorkerPerformanceNight` run in its fixed position after delegation?

## Source-verified order

`src/farmbench/engine/labor-system.ts#runNightDomainPasses:677-704` executes:

```
advanceOwnerIllnessNight
advanceDelegationNight            (unless already advanced)
rollWorkerReliabilityNight
advanceWorkerPerformanceNight
advanceIncidentsNight
… reproduction, processing, forage, hatchery, layer, predation, work windows,
  greenhouse, water ops, herd work, species chores, contractor bookings …
```

The dedicated labour path at `:790-792` runs `advanceDelegationNight` first and then the same domain-pass helper, so the order holds on both paths. `createLaborSystem` is the `labor` slot of `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`), which precedes `finance` (slot 14). `runTick` advances the clock first and rejects divergent system sets with `assertSameSystemSet` (`tick.ts:17-23`, `simulation.md#Tick ordering`).

`src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight:232-...` scores each terminal task once using `lastScoredTaskId`, and `delegationQuality` feeds `runner/conduct.ts#deriveConductProfile` as review discipline (`lat.md/machinery-labor.md#Worker performance and coaching`).

## Verdict

**Works [source-verified].** Delegation always precedes performance, and both precede finance. The "fixed position" guarantee rests on literal call order in `labor-system.ts` plus the canonical slot order; the latter is asserted for *sets* of systems, not internal call order, so a future edit could reorder the domain passes without tripping `assertSameSystemSet`. The golden/hash chain is the current backstop.

## Fix

Add an exported `LABOR_NIGHT_PASS_ORDER` array in `labor-system.ts` and assert it in `runNightDomainPasses` (or generate the sequence from it), so internal reordering fails a test rather than only a golden hash. Publish it through the `get_night_passes` tool from stage 1.
