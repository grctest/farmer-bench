# Stage 6 - Tick-set assertion

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/tick.ts#runTick` calls
  `assertSameSystemSet(systems, expected)` before anything runs when `expected`
  is supplied (tick.ts:90-92). The comparison is by name and rejects both
  missing and extra slots (tick.ts:127-141).
- `validateSystemOrder` independently rejects unknown, duplicate and
  out-of-order systems against `CANONICAL_SYSTEM_ORDER` (tick.ts:144-162), so a
  drifting set cannot pass by being internally consistent.
- The live caller is `src/farmbench/engine/facade.ts#endPhase` (facade.ts:340),
  which passes both the assembled systems and the expected names.

## What is broken or missing

- The assertion compares the run's set to a list derived from the same run's
  options. It proves "the assembler did what it said", not "the set is the same
  as a baseline run before activation". For the persona's before/after
  comparison the correct evidence is the catalog hash plus the system-name list,
  both of which are stable for one catalog; that equality is structural rather
  than asserted across runs.
- A caller that passes its own `systems` skips `resolvedExpected`
  (facade.ts:326-328), so custom runs lose the check unless they supply
  `expected` themselves.

## Fix

- In `endPhase`, always assert against `standardSystemNames(defaultOptions)`
  even when a caller supplies its own systems, or record on the run why the
  assertion was skipped.
