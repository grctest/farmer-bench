# Design decisions

Cross-cutting choices explain why the code looks the way it does: determinism, comparability, immutability, and evidence.

These decisions repeat across modules, so they are recorded once here and linked from the domain docs. See [[architecture]] for the module map.

## Determinism first

Every stochastic path is seed-addressed, and wall-clock time is excluded from state and hashing.

[[src/farmbench/core/rng.ts#RNG_STREAMS]] isolates domains, and [[src/farmbench/core/rng.ts#uniform]] draws by seed, stream, day, phase, and index. Canonical serialization in [[src/farmbench/core/canonical.ts#canonicalHash]] excludes object-key order, so replays are bit-identical.

## Comparability contracts

Runs that claim the same benchmark must run the exact same systems, in the same order.

[[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]] fixes order and [[src/farmbench/engine/tick.ts#assertSameSystemSet]] rejects missing or extra systems. [[src/farmbench/engine/systems.ts#standardSystemNames]] is the single expected-set contract, so silent physics drift fails loudly instead of skewing scores.

## Immutable state

Engine state is treated as immutable, which makes caching by identity safe.

[[src/farmbench/engine/facade.ts#snapshot]] caches by state identity, and [[src/farmbench/engine/state/types.ts#FarmState]] spreads into new objects instead of mutating. [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] validates every new state at the tick boundary. The lighter [[src/farmbench/engine/facade.ts#navSnapshot]] shares that identity cache for NAV-only reads: it returns `navCents` and `navBasis` (`forced` when bankrupt, otherwise `holding`) without computing a state hash, so prompt and scoring callers avoid a full serialization.

## Hash order

Anything that can reach a hash has a fixed, explicit order.

Night finance order, canonical system order, and evidence sorting are all frozen. [[src/farmbench/engine/finance-system.ts#createFinanceSystem]] documents that subsystem order is hash order, and [[src/farmbench/engine/observe.ts#buildObservation]] sorts by code units via [[src/farmbench/core/canonical.ts#compareCodeUnits]] rather than locale.

## Realism behind data presence

Standard runs never allocate realism structures, so standard hashes stay legacy-identical.

[[src/farmbench/engine/run-config.ts#parseRulesetId]] gates the ruleset, and [[src/farmbench/engine/run-config.ts#STANDARD_SPATIAL]] disables zones and grids. [[src/farmbench/engine/state/types.ts#FarmState]] omits absent extended keys canonically, so merely shipping realism code cannot change a standard run.

## Evidence over claims

Publication requires collected artifacts, not prose assertions.

[[src/farmbench/validity/gates.ts#evaluateValidityGates]] consumes [[src/farmbench/validity/gates.ts#ValidityEvidence]], and [[src/farmbench/validity/methodology.ts#METHODOLOGY_CHECKS]] ties claims to executable checks. [[src/farmbench/validity/exploits.ts#runExploitBotSuite]] proves simple strategies cannot beat scoring.

## Gameability resistance

Anti-exploit probes, forced-liquidation haircuts, and dual-basis scoring remove free wins.

[[src/farmbench/engine/scoring.ts#scoreFarmRun]] always carries both bases, and [[src/farmbench/engine/scoring.ts#terminalLiquidationBeatsHolding]] proves terminal liquidation cannot beat holding. [[src/farmbench/validity/exploits.ts#EXPLOIT_BOT_IDS]] covers flip and spread bots.

## Resource discipline

Caches are bounded, grids have LOD, and run evidence has retention limits.

[[src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB]] caps grid memory and [[src/farmbench/persistence/run-store.ts#PROVIDER_TURN_RETENTION]] bounds provider evidence. [[src/farmbench/core/rng.ts#uniform]] reuses a bounded prefix cache, and [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache]] scopes memo state per world.

## Cycle-free module graph

The runtime import graph in `src/` is acyclic; type-only imports are excluded.

Shared primitives live in leaf modules such as [[src/farmbench/engine/lease-shared.ts]], [[src/farmbench/engine/livestock-constants.ts]], [[src/farmbench/engine/labour-ramp.ts]], [[src/farmbench/engine/compliance-constants.ts]], [[src/farmbench/engine/system-seed.ts#systemSeed]], and [[src/farmbench/tools/registry/info-common.ts]]. Where a tick module needs an owner-module function, it is supplied through the context (for example `updateLivestock` on [[src/farmbench/engine/livestock-tick.ts#LivestockHerdTickContext]]) rather than imported back. `systemSeed` lives in a dependency-free leaf instead of [[src/farmbench/engine/tick.ts]], so tick systems (including [[src/farmbench/engine/weather.ts]]) can resolve the run seed without importing the tick module back into their dependency chain. [[scripts/check-import-cycles.ts]] enforces this on every `check`.

## Compile-time strictness

Strict flags make dynamic access and silent fall-through visible at compile time.

`tsconfig.json` enables `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, and `noPropertyAccessFromIndexSignature` alongside the pre-existing strictness flags. Open bags such as tool `input` use bracket access with the existing `typeof` and `??` guards — never a non-null assertion — while closed key sets are named fields on interfaces such as [[src/farmbench/engine/tick.ts#TickSystemContext]] and [[src/farmbench/engine/finance/night-context.ts#FinanceNightContext]]. [[src/farmbench/core/errors.ts#errorMessage]] replaces caught-value casts so a thrown non-`Error` is normalized instead of yielding `undefined`.
