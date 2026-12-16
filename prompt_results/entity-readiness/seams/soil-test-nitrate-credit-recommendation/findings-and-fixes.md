# Findings and fixes: soil test → nitrate credit → recommendation

Evidence: source-verified. No runtime probe was run.

## F-01 (High) Settlement tops the soil pool up to the measurement it came from

- Where: `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits` (`:528-578`, gap at `:552-556`).
- Why it matters: the measured nitrate is already part of `soil.nitrateNitrogenKgHa`; applying `measured − pool` adds the same nitrate again whenever the pool fell below the measurement for unrelated reasons (uptake, leaching), and never discounts for the portion already present.
- Fix: settle a bounded credit that treats the measurement as a *read* of the pool, e.g. apply only `creditedKgHa` when the test is fresher than the last pool update, or reconcile the pool against the measurement once and record the delta rather than a top-up.
- Positive regression: a test whose pool equals the measurement applies zero.
- Negative regression: a stale test cannot lift the pool above its measured value.

## F-02 (High) The same test is credited into the pool and into the recommendation

- Where: `soil-test.ts:485-526` (no settlement check) vs `:540-545` (settlement stamp); consumers `src/farmbench/tools/registry/observe.ts:771`, `:953`, `src/farmbench/tools/registry-work-orders.ts:1452`.
- Why it matters: after settlement, recommendations still subtract the test's nitrate, so the nitrogen is counted twice.
- Fix: make `soilTestNitrateCredit` return null (or a zero credit) once `nitrateCreditSettlement` is stamped, and have the recommendation read the settled credit from the soil pool instead.
- Positive regression: the MRTN credit after settlement reflects only unsettled tests.
- Negative regression: a second settlement adds nothing and the recommendation is unchanged.

## F-03 (Medium) Freshness differs by caller

- Where: `soil-test.ts:549` (`cropStand !== undefined`) vs `registry-work-orders.ts:1452` (`false`) vs `observe.ts:771`, `:953`.
- Why it matters: one test yields different credits on the advice, order and settlement paths.
- Fix: derive `activeGrowingConditions` in one helper (from the field stand and stage) and pass it everywhere.
- Positive regression: all three paths return the same `creditedKgHa` for one test and clock.
- Negative regression: a non-growing field is not decayed.

## F-04 (Medium) Sampling labour is optional

- Where: `src/farmbench/tools/registry/field-work.ts:1167-1192`.
- Why it matters: with no `workerId` the sampling costs no owner or worker hours, so the labour cost of a test is skippable.
- Fix: default the sampling to owner hours (like scouting) when no worker is bound, or require a worker.
- Positive regression: a test without a worker charges owner hours.
- Negative regression: a bound worker charges only that worker's hours.

## F-05 (Low) Stale quality-consumer citation

- Where: prompt's `src/farmbench/engine/yield.ts#biologicalYield`; actual effect `src/farmbench/engine/crop-nutrients.ts#nitrogenFruitSetFactor`, `#barleyProteinPctFromNitrogen`.
- Fix: correct the citation in the prompt/design text.
- Positive regression: the cited symbol exists and is the consumer.
- Negative regression: a doc link check fails on the old path.
