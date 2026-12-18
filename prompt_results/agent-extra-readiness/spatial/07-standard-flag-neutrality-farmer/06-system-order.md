# Stage 6 — System order

Question: confirm `CANONICAL_SYSTEM_ORDER` is unchanged and no flag adds or drops a system.

## Verdict

**Works.** No spatial or opt-in config flag changes the tick system set.

## What works (source-verified)

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (lines 26–43) is a frozen 16-slot tuple:
  clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor,
  markets, supplyShocks, competitors, finance, scoring, observation. It matches
  `lat.md/simulation.md#Tick ordering` and `lat.md/design-decisions.md#Comparability contracts`.
- `src/farmbench/engine/tick.ts#runTick` (lines 83–120) calls `assertSameSystemSet` when the
  caller supplies `expected` (lines 90–92) and `validateSystemOrder` always (line 93).
  `assertSameSystemSet` (lines 127–141) throws on any missing or extra name;
  `validateSystemOrder` (lines 144–163) rejects unknown, duplicate and out-of-order names before
  a system runs. A silent physics change therefore breaks loudly.
- `src/farmbench/engine/facade.ts#endPhase` (lines 297–347) supplies `standardSystemNames(
  defaultOptions)` as `expected` when the caller did not pass systems, so every season phase
  asserts the exact set. `src/farmbench/engine/systems.ts#standardSystemNames` (lines 131–149)
  derives the set from *catalog option presence*, not from run-config flags.
- `src/farmbench/engine/systems.ts#createStandardSystems` (lines 152–220) is the only assembler;
  `catalogSystemOptions` (lines 75–114) feeds equipment, diesel, climate catalog, supply shocks,
  ecosystem programmes and certification definitions. Its ruleset-id parameter is unused
  (`_rulesetId` at line 77). No spatial flag reaches the assembly.
- Opt-in behavior changes (reserved raster kernels, strict LOD, shard parity, power bucket,
  variable regime) are read *inside* systems — e.g. `grid-tick.ts:1582–1588` — so they alter
  math/notices but never add or drop a `TickSystem`. The system-set cache key in
  `facade.ts#assemblyOptionsDigest` (lines 49–70) includes resources, hooks, catalog-backed
  systems and competitor presence, with no ruleset-id or spatial-flag input, matching
  `lat.md/architecture.md#Run lifecycle`.

## What is broken or missing

- None found for the system set itself. (The inert spatial flags are a hashing/physics problem,
  not a system-order problem — see Stage 5 / `findings-and-fixes.md#F1`.)

## Fix

None. Keep `assertSameSystemSet` as the fail-loud contract; if a future flag is tempted to add or
drop a system, route it through `catalogSystemOptions` and `standardSystemNames` so the assertion
tracks it.

## Evidence

**source-verified** — `tick.ts#CANONICAL_SYSTEM_ORDER`/`#runTick`/`#assertSameSystemSet`/
`#validateSystemOrder`, `systems.ts#standardSystemNames`/`#createStandardSystems`/
`#catalogSystemOptions`, `facade.ts#endPhase`/`#assemblyOptionsDigest`. No runtime probe was run.
