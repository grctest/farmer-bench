# Navigation guide

Start here when changing a subsystem: this maps common tasks to the docs and source entry points to read first.

Follow the linked docs before editing; they name the invariants and sync obligations that tests enforce. See [[architecture#Module layers]] for the dependency rules. For the current state of the error, boundary, gate, and API hardening work, start with [[code-quality-improvements]].

Each section below names the first files to open for a task and the invariant or sync obligation each one enforces; read the linked domain doc before changing the symbol it points at.

Treat each link as a hop, not a reading list: the source symbol is the exact function or constant to inspect first, and the doc link is where its invariants are described. When a change crosses two sections, update both docs in the same pass so the graph stays a snapshot of the implementation rather than a record of intent.

## Simulation and state

Changing ticks, clocks, or state shapes starts in the engine facade and tick ordering.

Read [[simulation]] and [[state-model]] first, then open [[src/farmbench/engine/facade.ts#endPhase]] and [[src/farmbench/engine/tick.ts#runTick]]. Any state seam change also requires [[invariants]] and [[state-seams]] updates.

[[simulation]] documents the phase clock and the fixed system order; [[state-model]] documents the canonical state envelope and its extension seams. `endPhase` is the public single-phase advance: it assembles the standard system set, caches it by catalog hash and competitor-presence flag (see [[architecture#Run lifecycle]] for the authoritative key), and validates invariants on Night close (or whenever `FARMBENCH_VALIDATE=always`). `runTick` advances the clock, runs systems in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]], and throws when an expected system set is missing, subsetted or has extras — silent physics divergence would break golden comparability. [[invariants]] lists the checks that must still hold afterwards, and [[state-seams]] maps the fields those checks read.

`runTick` compares systems by name rather than instance, so a climate override still satisfies the expected set; duplicates and out-of-order slots throw. `endPhase` short-circuits on bankruptcy or owner death before running any system, which is why a terminal state cannot accrue extra work after the run is over.

## Tools and agent behavior

Changing tools or dispatch starts in the registry and dispatcher.

Read [[tools]], [[tool-domains]], and [[runner-internals]], then open [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]] and [[src/farmbench/runner/dispatcher.ts#invokeTool]]. Tool groups are listed in [[tool-catalog]] and [[tool-plumbing]].

[[tools]] covers the registry and tool envelope; [[tool-domains]] groups tools by domain; [[runner-internals]] covers dispatch rounds, guards and failure classification. `TOOL_REGISTRY` is the order-sorted, dry-run-wrapped catalogue whose declared input schemas are what agents see. `invokeTool` is the single dispatch choke point: it derives an idempotency key from session, name, arguments and call id, and closes the phase at the round limit after a fresh call. [[tool-catalog]] lists tool names and payload shapes; [[tool-plumbing]] explains schema and envelope wiring. Registry and schema parity tests must stay green when either changes.

`invokeTool` charges a round through `closePhaseAtRoundLimit` and caches the closed envelope against its idempotency key, so a replayed call cannot double-charge or repeat a side effect. The registry's declared schemas are the validation contract; adding a required argument means updating both the tool definition and the matching tool-domain doc.

## Scoring, seasons, and validity

Changing scores, manifests, or publication rules touches several layers.

Read [[scoring]], [[season-workflows]], and [[validity]], then open [[src/farmbench/engine/scoring.ts#scoreFarmRun]] and [[src/farmbench/season/orchestration.ts#orchestrateSeason]]. Sealing and integrity rules live in [[provenance-integrity]] and [[validity-evidence]].

[[scoring]] explains NAV bases and outcome resolution; [[season-workflows]] covers planning, manifests and report generation; [[validity]] states the publication gate contract. `scoreFarmRun` computes both holding and forced-liquidation NAV at opening and terminal so no snapshot or leaderboard can mix bases, and treats detected bankruptcy as authoritative over a caller-supplied outcome. `orchestrateSeason` sorts attempts by runId, executes each once with bounded parallelism and resume support, then keeps results in that order so medians stay deterministic. [[provenance-integrity]] covers hash sealing, and [[validity-evidence]] the assembled counterfactual evidence.

`scoreFarmRun` carries both `openingBases` and `terminalBases` and reuses one fold when opening and terminal are the same state, so snapshot scoring is cheap and cannot disagree with terminal NAV. Bankruptcy is detected from the terminal state rather than trusted from the caller, and a soil-service credit is added only when positive.

## Domain systems

Changing agronomy, animals, finance, or markets starts with the domain doc.

Read [[crops]] and [[crop-operations]] for plants, [[livestock]] and [[livestock-systems]] for animals, [[finance]] and [[finance-night]] for money, and [[events-markets]] plus [[marketing-channels]] for prices. [[scheduler]] explains how field work is executed.

[[crops]] covers field biology and soil; [[crop-operations]] covers the interventions that act on it. [[livestock]] owns herd and apiary state while [[livestock-systems]] owns breeding, disease and welfare rules. [[finance]] covers the ledger and lender terms; [[finance-night]] covers the nightly settlement passes that post into it. [[events-markets]] covers spot price formation and risk events; [[marketing-channels]] covers contracts, direct sales and ecosystem credits that constrain a sale. [[scheduler]] turns work orders into day/phase slots with capacity checks and zone commits, so a new operation usually needs a scheduler entry as well as an engine helper.

Domains share bridges: [[crop-operations#Nutrient uptake and settlement]] is called by field work, [[livestock-systems#Nutrition and growth]] feeds ration tools, and [[events-markets#Supply shocks and competitors]] feeds input quotes. A change in one domain often needs a matching read-tool update so the observation an agent sees agrees with settlement.

## Persistence and providers

Changing storage, replay, or model I/O starts in these boundary modules.

Read [[persistence]], [[persistence-formats]], and [[provenance-integrity]] for storage, then open [[src/farmbench/persistence/run-store.ts#openRunStore]]. For model I/O read [[providers]] and open [[src/farmbench/providers/session.ts#runProviderDay]].

[[persistence]] is the store facade; [[persistence-formats]] documents atomic writes, locks, JSON validation and archives; [[provenance-integrity]] documents hash and manifest sealing. `openRunStore` applies forward migrations, enables WAL for writers and offers a read-only handle that asserts the current schema; ledger/event and snapshot rows are hash-verified on read. [[providers]] covers adapter contracts and the session loop; `runProviderDay` drives morning-to-night prompts, records transcript windows and token usage, and ends the day on a provider failure instead of throwing. Replay and golden tests bind both sides together.

The three docs split by layer: facade methods in [[persistence]], wire formats and locks in [[persistence-formats]], hashes and manifests in [[provenance-integrity]]. A new persisted field needs a migration version, a parser check in `parsePersistedState` and a hash recomputation — all three layers move together or verification rejects the run.

## Data and configuration

Changing catalogs or run configuration starts in the loaders and run config.

Read [[catalog]], [[catalog-domains]], and [[catalog-loaders]], then open [[src/farmbench/catalog/loader.ts#loadCatalogBundle]] and [[src/farmbench/engine/run-config.ts#resolveRunConfig]]. Ruleset and comparability rules are in [[architecture#Rulesets and comparability]].

[[catalog]] explains the bundle and its process cache; [[catalog-domains]] and [[catalog-loaders]] split domain modules from the code that reads their JSON. `loadCatalogBundle` fingerprints file paths, mtimes and sizes, so a changed catalog file invalidates the cache even within one process, then loads every domain in parallel. `resolveRunConfig` maps a selection to ruleset, spatial mode, livestock detail, difficulty and observability, failing closed on unknown labels instead of silently using `standard`; [[architecture#Rulesets and comparability]] explains why an unnoticed divergence breaks golden replays.

`resolveRunConfig` also fills profile ids from difficulty and observability, bounds the stored shock-frequency multiplier to `[0, 1]`, and defaults forecast skill to 65. Unknown difficulty tiers or observability levels throw once a run-modes catalog is loaded, rather than silently degrading to `standard` and making two runs incomparable.
