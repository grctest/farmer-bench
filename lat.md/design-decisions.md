# Design decisions

Cross-cutting choices explain why the code looks the way it does: determinism, comparability, immutability, and evidence.

These decisions repeat across modules, so they are recorded once here and linked from the domain docs. See [[architecture]] for the module map.

Each choice is enforced by a specific choke point rather than by convention: a seed-addressed draw, a system-order assertion, an identity-keyed snapshot cache, or a validity gate. This page records the cross-cutting rules that live code enforces at deterministic choke points.

[[design-decisions#Determinism first]] and [[design-decisions#Hash order]] protect replay identity; [[design-decisions#Comparability contracts]] and [[design-decisions#Realism behind data presence]] protect cross-run fairness; [[design-decisions#Immutable state]] protects caches; [[design-decisions#Evidence over claims]] and [[design-decisions#Gameability resistance]] protect the published rank; [[design-decisions#Resource discipline]], [[design-decisions#Cycle-free module graph]] and [[design-decisions#Compile-time strictness]] protect the build. Together these rules explain why the engine prefers data-shaped effects, identity-keyed caches and fail-closed gates over convenience.

Single-mode comparability rests on the unchanged seed-addressed design: [[src/farmbench/core/rng.ts#RNG_STREAMS]] and the `farmbench-rng-v2-blake2b-64` domain tag are unchanged, and [[src/farmbench/core/rng.ts#uniform]] still keys every draw by `(seed, stream, day, phase, index)`. [[tests/unit/consequence-single-mode-determinism.test.ts]] asserts that replaying a seed yields an identical [[src/farmbench/engine/facade.ts#stateHash]] chain, that distinct seeds diverge, and that grid and herd draws do not perturb weather or livestock streams.

## Determinism first

Every stochastic path is seed-addressed, and wall-clock time is excluded from state and hashing.

[[src/farmbench/core/rng.ts#RNG_STREAMS]] isolates domains, and [[src/farmbench/core/rng.ts#uniform]] draws by seed, stream, day, phase, and index. Canonical serialization in [[src/farmbench/core/canonical.ts#canonicalHash]] excludes object-key order, so replays are bit-identical.

[[src/farmbench/core/rng.ts#RNG_STREAMS]] publishes roughly eighty fixed names (weather, markets, every livestock and crop subsystem, the grid, spray hygiene and forage), so adding a draw cannot silently consume another domain's sequence. `uniform` frames the domain prefix `farmbench-rng-v2-blake2b-64`, seed and stream, then hashes the day/phase/index suffix with BLAKE2b at 8 bytes and converts the high 53 bits to `[0,1)`; there is no mutable generator state. `bernoulli`, `normal`, `poisson` and `gamma` derive separate sub-streams per distribution, with Poisson means bounded at 700 and gamma rejection capped at 10,000 attempts so a pathological parameter cannot hang a tick. [[src/farmbench/core/canonical.ts#canonicalHash]] prefixes SHA-256 input with `farmbench-canonical-json-v1`, rejects non-finite and unsafe-integer numbers, cycles, accessors, symbol keys and non-plain prototypes, and sorts object keys, Map keys and Set values by UTF-16 code units. [[src/farmbench/core/canonical.ts#canonicalStringifyCached]] uses a WeakMap to skip unchanged subtrees; [[src/farmbench/core/canonical.ts#canonicalHashCached]] builds its digest through that same cached serializer, so its speed-up relies on the engine never mutating a shared subtree in place — an in-place edit of a cached object would leave a stale digest, a caller contract rather than a hash-level guarantee.

## Comparability contracts

Runs that claim the same benchmark must run the exact same systems, in the same order.

[[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]] fixes order and [[src/farmbench/engine/tick.ts#assertSameSystemSet]] rejects missing or extra systems. [[src/farmbench/engine/systems.ts#standardSystemNames]] is the single expected-set contract, so silent physics drift fails loudly instead of skewing scores.

[[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]] names sixteen slots: `clock` is advanced by [[src/farmbench/engine/tick.ts#runTick]] itself, `scoring` and `observation` are reporting passes with no registered factory, and the twelve physics systems run in that order every phase. `assertSameSystemSet` compares names only, so a custom climate or supply-shock instance still satisfies the same slot; a missing or extra name throws before any state changes, and a second order check enforces the sequence. [[src/farmbench/engine/systems.ts#createStandardSystems]] is the only assembler, and [[src/farmbench/engine/systems.ts#catalogSystemOptions]] funnels equipment, climate catalog, supply shocks, ecosystem programmes and certification definitions through one path so the facade and dispatcher cannot silently omit scored physics. `runTick` re-runs the invariants after the systems by default; validation may be skipped only on a cadence that already covers every subsystem, which is why the facade ties the default to the night-close phase.

## Immutable state

Engine state is treated as immutable, which makes caching by identity safe.

[[src/farmbench/engine/facade.ts#snapshot]] caches by state identity, and [[src/farmbench/engine/state/types.ts#FarmState]] spreads into new objects instead of mutating. [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] validates every new state at the tick boundary. The lighter [[src/farmbench/engine/facade.ts#navSnapshot]] keeps its own identity-keyed `NAV_CACHE` for NAV-only reads: it returns `navCents` and `navBasis` (`forced` when bankrupt, otherwise `holding`) without computing a state hash, so prompt and scoring callers avoid a full serialization.

The snapshot's `stateHash` comes from [[src/farmbench/engine/facade.ts#stateHash]], which uses uncached [[src/farmbench/core/canonical.ts#canonicalHash]] so an in-place mutation is always detected; the identity-keyed subtree cache in [[src/farmbench/core/canonical.ts#canonicalHashCached]] remains for immutable read paths only. `navSnapshot` avoids hashing entirely and caches NAV by state identity because NAV is recomputed from the same immutable object graph. The facade also caches assembled system sets keyed by catalog hash and competitor-presence flag, bounded to sixteen entries and cleared wholesale when full; [[architecture#Run lifecycle]] is the authoritative statement of that key, which does not include ruleset id. A restored run is deep-isolated with `structuredClone` in [[src/farmbench/engine/facade.ts#restoreRun]], so mutating the returned run can never alias the caller's snapshot. Advisory seam: [[src/farmbench/runner/dispatcher.ts#createSession]] adds `marketRhythm: { appliedReports: [] }` to a fresh copy of the opening state when absent, so the session-backed standard state hashes differently from a raw `createRun` state; that is an immutable copy, not an in-place mutation, so identity caches stay correct. Together these mean identity is a cache key, never an authority: any writer that mutates in place is a bug by construction.

## Hash order

Anything that can reach a hash has a fixed, explicit order, from night-finance subsystems to observation codes and committed seed sets.

Night finance order, canonical system order, and evidence sorting are all frozen. [[src/farmbench/engine/finance-system.ts#createFinanceSystem]] documents that subsystem order is hash order, and [[src/farmbench/engine/observe.ts#buildObservation]] sorts by code units via [[src/farmbench/core/canonical.ts#compareCodeUnits]] rather than locale.

[[src/farmbench/core/canonical.ts#compareCodeUnits]] compares raw UTF-16 code units because `localeCompare` varies with the host ICU configuration, so the same state could hash differently on two machines; it is reserved for anything that reaches a hash, prompt, transcript, bundle or leaderboard, while human-facing display may still use locale sorting. Canonical serialization applies it to object keys, Map keys and Set values; observation codes and seed-set commitments are sorted the same way before hashing. [[src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH]] binds the scoring version, both haircut tables and the outcome-basis rule into one digest, so a policy edit invalidates provenance even when the farm state is unchanged.

## Realism behind data presence

The engine runs one realism mode: 1 m zones and grid with individual livestock, and every run carries the same config stamp.

[[src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS]] is `cellM: 1, zonesEnabled: true, gridEnabled: true`; [[src/farmbench/engine/run-config.ts#resolveRunConfig]] stamps the same ruleset, spatial and livestock fields on every opening, and [[src/farmbench/engine/facade.ts#createRun]] always applies them through [[src/farmbench/engine/run-config.ts#applyRunConfigToState]]. Canonical serialization still omits absent extended keys, so an unallocated realism field is indistinguishable in the hash from the legacy shape; difficulty tiers only move starting capital, parcel quality and event frequency.

[[src/farmbench/engine/run-config.ts#resolveRunConfig]] forces one ruleset and config stamp on every run; [[src/farmbench/engine/state/types.ts#FarmState]] still omits absent extended keys canonically, so an unallocated realism field is indistinguishable in the hash from the legacy shape.

[[src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS]] is `cellM: 1, zonesEnabled: true, gridEnabled: true`. `parseSpatialCellM` admitted 1, 5 or 10 metres at the removed CLI boundary; `resolveSpatialConfig` still clamps to those values, and `resolveLivestockDetail` defaults to `individual`.

## Evidence over claims

Publication requires collected artifacts, not prose assertions.

[[src/farmbench/validity/gates.ts#evaluateValidityGates]] consumes [[src/farmbench/validity/gates.ts#ValidityEvidence]], and [[src/farmbench/validity/methodology.ts#METHODOLOGY_CHECKS]] ties claims to executable checks. [[src/farmbench/validity/exploits.ts#runExploitBotSuite]] proves simple strategies cannot beat scoring.

Every V1–V9 evidence section is optional and a missing one fails closed with `pass: false`, so a release cannot pass by omitting proof. `evaluateValidityGates` always returns V1–V9 and appends V10, V11 and V12 only when their evidence sections are supplied, and [[src/farmbench/validity/gates.ts#validityReleaseReport]] publishes only when every returned gate passes; omitting a conditional section removes that check rather than failing it. V1 fairness pins the seed-set commitment and every knob the model can see (start state, prompt, rules, tools, settings, inspection, stance, difficulty, observability, perturbation) and requires an independent verifier to recompute the commitment; V3 likewise requires an independent archive verifier to match the recorded root hash. V5 derives the reference horizon from the clock contract — 365 days × four phases = 1,460 ticks — instead of trusting a literal. V6 needs all exploit probes to pass with zero confirmed score-breaking bots, V7 needs at least four strategies and four seeds, V8 permits an out-of-band calibration metric only with an explicit accept waiver, and V10, when supplied, blocks a small ranked sample. `METHODOLOGY_CHECKS` are runnable invariants — balance-sheet identity, no-arbitrage round trip, zero-profit margin, monotone thermal time, monotone feed response and withdrawal-blocked sales — so a claim that cannot be executed is not evidence.

[[src/farmbench/validity/architecture-evidence.ts#architectureLayerEvidence]] contributes an optional `ValidityEvidence.architecture` section reporting a checked edge count and forbidden `from`/`to` pairs to callers. [[src/farmbench/validity/gates.ts#architectureEvidenceValid]] validates the shape and [[src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence]] attaches it; the section has no V-gate and does not change the publication decision.

## Gameability resistance

Anti-exploit probes, forced-liquidation haircuts, and dual-basis scoring remove free wins.

[[src/farmbench/engine/scoring.ts#scoreFarmRun]] always carries both bases, and [[src/farmbench/engine/scoring.ts#terminalLiquidationBeatsHolding]] proves terminal liquidation cannot beat holding. [[src/farmbench/validity/exploits.ts#EXPLOIT_BOT_IDS]] covers flip and spread bots.

[[src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS]] owns the liquidation basis: inventory, livestock, apiary, growing and perennial stand at 0.85, land 0.9, machinery 0.75, automation 0.6, structures/sensors/ecosystem credits 0.5, water rights 0.7, and receivables/prepaid/coop/margin/rent at par. A one factor is an auditable no-haircut decision, not a missing entry. [[src/farmbench/engine/scoring.ts#terminalLiquidationBeatsHolding]] compares forced-liquidation NAV minus deferred-sale clawback and accrued liabilities against the holding mark, so a final-window liquidation cannot bank a gain the holding basis would not see. `scoreFarmRun` keeps both bases on the breakdown as an audit trail. [[src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS]] is zero, and risk-carrying bots hold the same zero margin after an earlier +10% allowance was removed; `EXPLOIT_BOT_IDS` enumerates eighteen named strategies, `searchExploitBots` sweeps 200 hashed sample surfaces, and the dominance collector refuses to rank on fewer than four seeds.

## Resource discipline

Caches are bounded, grids have LOD, and run evidence has retention limits.

[[src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB]] caps grid memory and [[src/farmbench/persistence/run-store.ts#PROVIDER_TURN_RETENTION]] bounds provider evidence. [[src/farmbench/core/rng.ts#uniform]] reuses a bounded prefix cache, and [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache]] scopes memo state per world.

[[src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB]] computes `cells × layers × 4 / 1,048,576` MB ([[src/farmbench/engine/spatial/parallel/lod.ts#LAYER_BYTES]] is 4), against a [[src/farmbench/engine/spatial/parallel/lod.ts#DEFAULT_MAX_GRID_MB]] of 256; [[src/farmbench/engine/spatial/parallel/lod.ts#decideLOD]] walks the 1 → 5 → 10 m ladder downgrading only as far as needed and always emits a briefing warning when degraded, never silently. `uniform` caches at most 1,024 framed prefixes, evicting oldest first. [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache]] assigns a `world-N` scope so two sessions cannot share stale zone means; [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits]] bumps the dirty version on committed zones, which drops entries without touching engine math or hashes. Provider turns are pruned at [[src/farmbench/persistence/run-store.ts#PROVIDER_TURN_RETENTION]] (5,000) so evidence collection cannot grow without bound. All of these caches are memo-only: a hit returns exactly what a fresh computation would, and a bump only forces recompute, so bounded memory never becomes a source of hash divergence across runs.

## Cycle-free module graph

The checker builds a value-import graph with type-only imports excluded, and the `check` script runs it ahead of the size gates. The runtime import graph in `src/` currently contains engine strongly connected components.

Shared primitives live in leaf modules such as [[src/farmbench/engine/lease-shared.ts]], [[src/farmbench/engine/livestock-constants.ts]], [[src/farmbench/engine/labour-ramp.ts]], [[src/farmbench/engine/compliance-constants.ts]], [[src/farmbench/engine/system-seed.ts#systemSeed]], and [[src/farmbench/tools/registry/info-common.ts]]. Where a tick module needs an owner-module function, it is supplied through the context (for example `updateLivestock` on [[src/farmbench/engine/livestock-tick.ts#LivestockHerdTickContext]]) rather than imported back. `systemSeed` lives in a dependency-free leaf instead of [[src/farmbench/engine/tick.ts]], so tick systems (including [[src/farmbench/engine/weather.ts]]) can resolve the run seed without importing the tick module back into their dependency chain. [[scripts/check-import-cycles.ts]] is wired into `check` ahead of the size gates, and the aggregate stops at that gate while the runtime import graph still contains engine strongly connected components; the leaf placements below describe the intended module shape.

The checker builds a graph of value (runtime) imports, excludes type-position imports, and fails on any strongly connected component larger than one module, printing the offending cycle. That is why shared rules live in leaves and a tick system receives an owner function through its context object rather than importing the owner: a back-import would turn the layering into a cycle and break the gate. [[src/farmbench/engine/system-seed.ts#systemSeed]] is the smallest example — it returns `context.seed ?? 'farmbench'` with no imports at all, so weather, machinery, finance and health ticks can all seed their draws without depending on the tick assembler.

[[src/farmbench/core/layer-table.ts#LAYER_ORDER]] is the canonical in-code layer order with immutable ranks, and [[src/farmbench/core/layer-table.ts#forbiddenSegmentsFor]] applies the engine denylist to `engine` and the rank comparison to the other eight layers. [[src/farmbench/core/layer-table.ts#isForbiddenImport]] lets `node:` and `bun:` builtins through before matching forbidden segments in an import path. The same order and ranks appear in [[scripts/check-architecture.ts#LAYER_ORDER]], which is the gate script's copy.

## Compile-time strictness

Strict flags make dynamic access and silent fall-through visible at compile time.

`tsconfig.json` enables `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, and `noPropertyAccessFromIndexSignature` alongside the pre-existing strictness flags. Open bags such as tool `input` use bracket access with the existing `typeof` and `??` guards — never a non-null assertion — while closed key sets are named fields on interfaces such as [[src/farmbench/engine/tick.ts#TickSystemContext]] and [[src/farmbench/engine/finance/night-context.ts#FinanceNightContext]]. [[src/farmbench/core/errors.ts#errorMessage]] replaces caught-value casts so a thrown non-`Error` is normalized instead of yielding `undefined`.

The distinction is deliberate: bracket access on an open record is a visible `unknown` that must be narrowed, whereas a dot access would silently accept a misspelled key. `FinanceNightContext` is night-local scratch, never farm state, and [[src/farmbench/engine/finance/night-context.ts#resolveInspectionProbability]] clamps the experiment knob to `[0,1]` with a default of [[src/farmbench/engine/finance/night-context.ts#DEFAULT_INSPECTION_PROBABILITY]] (0.1) so it cannot leak into a hashed run. `noImplicitReturns` matters in the many effect and gate switches where a missing branch would otherwise return `undefined` and corrupt state.
