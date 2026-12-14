# 17 — Implementation Specification (Engine, CLI Evaluator, Repository)

**Scope:** concrete technical decisions for building FarmBench as a local Bun/TypeScript CLI evaluator: repository layout, runtime files, deterministic simulation engine, tool registry, OpenRouter and Ollama adapters, run orchestration, CI, and quality gates. The runner invokes model inference and dispatches model tool calls to the in-process simulation; no FastAPI server or Docker deployment is required. [12-architecture.md](12-architecture.md) gives the high-level design. The ordered work breakdown is in [18-programming-todo-plan.md](18-programming-todo-plan.md). Required real-world mechanics and fidelity targets are described in [19-farming-realities-register.md](19-farming-realities-register.md) and the related domain plans; connect them to catalogs and acceptance tests.

Rules are written as requirements: **MUST** (acceptance-blocking), **SHOULD** (default unless a recorded decision overrides it).

---

## 1. Technology Decisions

| Area                | Decision                                                                                       | Notes                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Runtime/language    | Bun runtime with strict TypeScript; pin both versions in the repository                        | Reproducible runs record the Bun version and build identity                        |
| Package manager     | Bun with committed `bun.lock`                                                                  | `bun install --frozen-lockfile` in CI and local setups                             |
| User interface      | `farmbench` Bun CLI                                                                            | One local process owns the evaluator and simulation; no FarmBench HTTP server      |
| Hosted inference    | `@openrouter/sdk` behind an OpenRouter adapter                                                 | Uses `OPENROUTER_API_KEY`; model discovery and tool-support checks are explicit    |
| Local inference     | `ollama` package behind an Ollama adapter                                                      | Connects to the operator's Ollama server; preflight verifies model/tool support    |
| Validation          | `@sinclair/typebox` schemas with `ajv` runtime validation; strict objects and literal unions   | TypeScript types and provider-facing JSON Schemas derive from the same definitions |
| Settings            | Validated settings module using `process.env`, env prefix `FARMBENCH_`                         | No configuration reads outside `settings.ts`                                       |
| Persistence         | SQLite via Bun's `bun:sqlite`, WAL, `synchronous=FULL` for phase snapshots                     | One DB file per run; no ORM; hand-written SQL in `persistence/`                    |
| Logging             | Structured JSON Lines logger with `run_id`, `day`, `phase`, `tool`, `request_id`               | Operator log; never agent-visible                                                  |
| Lint/format         | Biome                                                                                          | Enforced in CI                                                                     |
| Types               | `tsc --noEmit` with strict compiler options                                                    | Engine and tool code MUST be fully typed                                           |
| Tests               | Bun's `bun test`, `fast-check` for property tests, built-in coverage                           | See §10                                                                            |
| Tool docs           | Registry-generated Markdown and JSON Schema                                                    | Schemas sent to models and documented for operators come from the same registry    |
| TypeScript API docs | TypeDoc generating HTML from TypeScript source                                                 | §11                                                                                |
| Narrative docs      | Plans stay in `plans/`; public docs built with VitePress from `docs/` once the plans stabilise | Optional, post-M10; no Python runtime dependency                                   |
| Task runner         | Bun scripts in `package.json`                                                                  | Same commands locally and in CI                                                    |
| CI                  | GitHub Actions: lint, type, unit, property, golden, CLI smoke run                              | §12                                                                                |

**Numerics.** The engine MUST NOT use `Math.random()` or depend on an external numerical library. Use binary64 `number` for biophysical values, safe-integer `number` values for fixed-point money and quantities, and the in-repository counter-based RNG. Validate safe-integer bounds at every mutation/serialization boundary; reject overflow, `NaN`, and infinities, and normalize negative zero. Keep the numerical core small and testable; cross-CPU bit-identical output is not a benchmark requirement.

---

## 2. Repository Layout

```
farmer-bench/
├── plans/                          # planning docs (this folder)
├── package.json  bun.lock  tsconfig.json
├── .github/workflows/              # ci.yml, release.yml, docs.yml
├── src/farmbench/
│   ├── version.ts                  # ENGINE_VERSION, SCHEMA_VERSION
│   ├── settings.ts                 # validated FARMBENCH_* settings
│   ├── core/                       # shared primitives; no dependency on engine/
│   │   ├── ids.ts                  # typed ID types (FieldId, MachineId, ...)
│   │   ├── units.ts                # unit enums, conversion tables, fixed-point helpers
│   │   ├── money.ts                # safe integer-cent Money type, rounding rules
│   │   ├── numerics.ts             # deterministic rounding and compensated sums
│   │   ├── canonical.ts            # canonical JSON encoding + state hashing
│   │   ├── rng.ts                  # counter-based named streams
│   │   └── errors.ts               # error codes (03 §5) and error types
│   ├── catalog/                    # loaders and validators for catalogs/ (13)
│   │   ├── schemas.ts              # TypeBox schemas per catalog file
│   │   ├── loader.ts               # load, cross-reference check, content hash
│   │   └── data/                   # versioned JSON/YAML shipped with the package
│   │       ├── crops/                  # one {crop_id}.json file per crop
│   │       ├── animals/                # one {animal_type}.json file per production type
│   │       ├── equipment.json  parcels.json
│   │       ├── inputs.json  markets.json  calendar.json
│   │       ├── products/              # manifest.json + one {category}.json per category
│   │       ├── programs.json  suppliers.json  events.json  labor.json
│   │       ├── insurance.json  leases.json  tax.json  grading.json  seed_skus.json
│   │       ├── pests.json  labels.json  regulations.json  safety.json  calibration.json  husbandry.json
│   │       ├── upkeep.json  programmes_ext.json  credit_products.json  ancillary.json  chains.json
│   │       ├── lenders.json  insurance_misc.json  contracts_specialty.json  community.json  waste.json  wellbeing.json  calendar.json
│   │       ├── documents/             # regulation, program, and lease text
│   │       └── rulesets/              # ruleset_id → coefficients, toggles, difficulty
│   ├── engine/                     # pure simulation; imports core/ and catalog/ only
│   │   ├── state/                  # state model split per domain (02)
│   │   │   ├── root.ts             # FarmState aggregate
│   │   │   ├── land.ts  crops.ts  livestock.ts  bees.ts  machinery.ts
│   │   │   ├── labor.ts  finance.ts  market.ts  weather.ts  events.ts  kb.ts
│   │   │   └── invariants.ts       # checks run after every mutation batch in debug/test
│   │   ├── commands/               # one module per tool domain: validate + plan
│   │   ├── effects.ts              # Effect types and the single apply() function
│   │   ├── ledger.ts               # double-entry money postings
│   │   ├── scheduler/              # phase budget, task queue, capacity reservations (01, 09)
│   │   ├── systems/                # one module per system (see §4.3)
│   │   ├── tick.ts                 # tick orchestrator and ordering
│   │   ├── clock.ts                # calendar, daylight, phase/tick progression
│   │   ├── scenario.ts             # build initial state from (config, seed) and scenario id (21)
│   │   └── facade.ts               # the ONLY entry point other packages call
│   ├── tools/                      # agent-facing layer
│   │   ├── registry.ts             # tool registration and normalized dispatch
│   │   ├── schemas/                # TypeBox request/response schemas per domain
│   │   ├── handlers/               # thin: parse, call engine.facade, shape response
│   │   └── export.ts               # JSON Schema export for LLM function calling, docs tables
│   ├── observe/                    # briefing, delta, day-results, KB views (03 §3, §6)
│   ├── scoring/                    # farm net worth, bankruptcy and result reporting (11)
│   │   └── diagnostics/            # waterfall, failure taxonomy, autopsy reports (22)
│   ├── persistence/
│   │   ├── schema.sql  migrations/ # numbered SQL migrations
│   │   ├── store.ts                # RunStore: state snapshots, day_log, ledger, events
│   │   └── bundle.ts               # artifact export/import (12 §7)
│   ├── providers/                  # OpenRouter, Ollama and scripted adapters
│   │   ├── protocol.ts             # normalized request, response and tool-call types
│   │   ├── openrouter.ts           # @openrouter/sdk wrapper and model discovery
│   │   ├── ollama.ts               # ollama package wrapper, preflight and inference
│   │   └── scripted.ts             # rule-based lifecycle drivers
│   ├── runner/                     # inference loop and season orchestration (§8)
│   │   ├── loop.ts                 # phase/round/day loop and in-process tool dispatch
│   │   ├── context.ts              # prompt/session assembly; no silent truncation
│   │   ├── orchestrator.ts         # N seeds × selected models; bounded concurrency
│   │   └── results.ts              # result schema, aggregation, leaderboard JSON
│   ├── drivers/                    # rule-based lifecycle drivers (14) — validation only
│   └── cli.ts                      # `farmbench` command
├── prompts/                        # system_prompt.md, briefing_templates/
├── tests/
│   ├── unit/  property/  metamorphic/  golden/  providers/  runner/  e2e/
│   └── fixtures/
├── docs/                           # generated + narrative docs (TypeDoc output is not committed)
├── scripts/                        # one-off tooling (catalog lint, calibration reports)
└── analysis/                       # optional offline analysis; not imported by the Bun runtime
```

**Dependency rule (enforced by a TypeScript import-boundary test in CI):**

```
core  ←  catalog  ←  engine  ←  tools  ←  runner
                        ↑          ↑           ↑
                     scoring    observe     providers
```

- `engine/` MUST NOT import `tools/`, `providers/`, `runner/`, `observe/`, `persistence/` or any network, host-clock or filesystem APIs.
- `tools/` calls `engine.facade` only; never reaches into `engine.systems`.
- `runner/` owns inference requests and invokes only the public tool dispatcher; provider adapters never access engine state directly.

---

## 3. Runtime File Layout

Under the configured local FarmBench data directory:

```
<farmbench-data>/                   # default OS user data directory; override with FARMBENCH_DATA_DIR
├── runs/
│   └── {provider}/{model_key}/
│       └── {run_id}/
│           ├── run.sqlite          # RunStore (WAL; run.sqlite-wal / -shm while open)
│           ├── run.lock            # advisory lock file; one writer process per run
│           ├── transcript/         # JSONL, one file per sim day (agent I/O, model usage)
│           ├── archive/            # produced on finish or post-run reconciliation
│           └── logs/               # operator logs for the run (JSONL)
├── results/
│   ├── {provider}/{model_key}/{run_id}.json # per-run score cards
│   └── leaderboard.json                    # aggregated, schema-versioned
├── cache/                          # derived, rebuildable data only (e.g. compiled catalogs)
└── tmp/
```

Rules:
- Source catalogs and prompts ship with the installed package. Anything that changes rules changes the source/build identity recorded in the run manifest.
- `model_key` is a filesystem-safe, collision-resistant key derived from provider and model ID; the original IDs are retained in metadata. `run_id` = `{UTC timestamp}-{short random}`; it never encodes the seed.
- Each run creates a new directory under its model/provider folder. Run records are append-only; an archive is created on normal finish or post-run reconciliation. A completed run is never overwritten; analysis writes new result files under `results/`.
- The seed is stored only in `run_meta` inside `run.sqlite`. In eval mode the exported bundle replaces it with a `seed_commitment` (SHA-256 of seed + salt); the seed and salt are revealed in a separate, optional `reveal.json` for audits.

---

## 4. State Engine Design

### 4.1 Model

- The engine is a deterministic function: `(FarmState, Command | Tick, RunContext) → (FarmState', Effects, Observations)`.
- `FarmState` is an aggregate of per-domain state objects held in typed ID-keyed maps (`Map<FieldId, Field>`). No ECS framework; state objects use TypeScript types, and externally loaded catalogs are validated against TypeBox schemas.
- Mutation happens only by applying `Effect` objects through `effects.apply()`. Commands and systems produce effects; they do not write fields directly. Benefits: every change is auditable, ledger postings are generated in one place, and the same effect list can be logged and inspected.
- State is mutable in memory during a tick and snapshotted (deep copy to canonical JSON) at checkpoints. `dry_run` executes the command planner against a copy-on-write snapshot and discards it.

**Effect categories** (closed set; each has a fixed apply rule and hash contribution):

| Effect                | Example                                                                    |
| --------------------- | -------------------------------------------------------------------------- |
| `Post`                | ledger posting between accounts (cash, receivables, inventory value, fees) |
| `Set` / `Delta`       | change of a scalar on a typed entity field, with bounds enforced at apply  |
| `Create` / `Remove`   | new work order, new lot, new animal group, closed loan                     |
| `Reserve` / `Release` | capacity reservations on crew, machine, truck, field hours                 |
| `Emit`                | event-ledger row or agent-visible notice                                   |
| `Schedule`            | future-dated item (delivery, repair completion, invoice due)               |

### 4.2 Numeric conventions

| Quantity                                                                            | Representation                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Money                                                                               | Safe-integer `number` cents. Rates use documented scaled integers; use `BigInt` only for exact intermediate multiplication/division where safe-integer arithmetic is insufficient, then range-check before storing. `money.roundHalfEven` is explicit integer arithmetic; never use `Math.round` for financial postings |
| Mass in inventory                                                                   | Safe-integer `number` grams; crop yields computed as binary64 numbers then rounded **once** at the transfer into inventory                                                                                                                                                                                              |
| Area                                                                                | Safe-integer `number` square metres on the entity; hectares/acres are display conversions                                                                                                                                                                                                                               |
| Volume (liquids)                                                                    | Safe-integer `number` millilitres                                                                                                                                                                                                                                                                                       |
| Time                                                                                | Safe-integer `number` simulation minutes since run start for scheduling; `(day, phase, tick)` for the calendar                                                                                                                                                                                                          |
| Biophysical state (soil moisture, GDD accumulators, stress indices, animal weights) | `number` (IEEE 754 binary64)                                                                                                                                                                                                                                                                                            |
| GDD                                                                                 | `number` °C-days, base temperature per crop; never °F-days                                                                                                                                                                                                                                                              |
| Distance / temperature                                                              | Safe-integer `number` metres / binary64 `number` °C internally; km and °C at the API boundary                                                                                                                                                                                                                           |
| Prices                                                                              | Safe-integer `number` cents per canonical base unit (bu, lb, cwt, t, head, L) at the contract boundary; model internals may use binary64 `number`                                                                                                                                                                       |

Canonical units and bushel weights are frozen in [24 §1](24-canonical-spec.md). Tool schemas use the agent-facing units in 24 §1.2; conversion happens only at the API boundary.

Number handling: state uses IEEE 754 binary64 numbers. Canonical serialization uses a versioned encoder with sorted object keys, `Map` values encoded as sorted key/value arrays, `Set` values encoded as sorted arrays, ECMAScript's shortest round-trippable number representation, and explicit rejection of `NaN`/infinities; normalize `-0` to `0`. Persisted integer-valued quantities must be safe integers, with overflow checked before every mutation. `BigInt` may be used for exact transient arithmetic but is not persisted unless explicitly encoded as a canonical decimal string. Do not rely on `Map`, `Set`, or object iteration order for seeded outcomes; sort IDs explicitly and use the deterministic compensated-summation helper in `core/numerics.ts` where accumulation order matters. Record Bun/runtime/platform; cross-CPU bit-identical replay is not a requirement.

### 4.3 Systems and tick order

Each system is a module exposing `run(state, ctx): Effect[]` plus optional `observe(state): Record<string, unknown>`. Tick order is a fixed list in `tick.ts`, tested to match [01-game-loop.md](01-game-loop.md):

Canonical order is frozen in [24 §2.2](24-canonical-spec.md); this list must match it exactly. In `realism_v1` (ADR 0002, see 27) steps 3–5 additionally accumulate zone/cell coverage with idempotent per-zone commit, evaluate per-cell kernels with per-zone close, and advance cohort/individual SEIR/growth/per-cow dairy at gated detail — thresholds unchanged, scope narrowed.

```
1. clock/window resolve → weather slice for the window just completed
2. events: per-tick hazards, staged promotion, instant pre-work effects
3. scheduler: work orders, queued tasks, fuel/wear for hours worked
4. agronomy: soil water/temperature, GDD, stress, pests, daily quality ledger
5. livestock (incl. dairy): feed/water draw, health, production, growth,
   breeding, milking, manure
6. apiary: colony state, pollination contribution, honey flow
7. machinery: wear, breakdowns, fuel, maintenance completion
8. labor: hours, fatigue, pay accrual, resignations, hiring pipeline
9. markets: price step, contract fills, delivery slots, storage losses
10. finance: accruals, premiums, filings, compliance; fixed costs and daily
    interest post at Night only; bankruptcy checks after postings
11. scoring snapshot (NAV components) and invariant check
12. observation build (delta against previous observation)
```

Weather resolves **before** the scheduler so work orders use the trafficability of the window just completed. Finance accrues every tick but posts cash at Night. Every system draws randomness only from its own named stream (§4.4). Adding a new system MUST NOT change existing systems' random draws.

### 4.4 Random number streams

- Counter-based, stateless: `u = H(seed_material, stream_name, day, phase, index)` using `new Bun.CryptoHasher("blake2b512")`; interpret the first eight digest bytes as an unsigned big-endian integer, take the high 53 bits, then scale to [0,1). Normal and other distributions are derived from uniforms with in-repo implementations (Box–Muller, inverse CDF tables). Golden vectors freeze byte order and conversion.
- Streams (canonical, 24 §2.3): `weather`, `events`, `markets`, `agronomy.pest`, `agronomy.yield_noise`, `livestock`, `dairy`, `apiary`, `labor`, `machinery`, `contractors`, `scenario`. Stream names are constants in `core/rng.ts`.
- Because draws are addressed by `(stream, day, phase, index)` rather than consumed from a mutable generator, skipping or reordering unrelated draws cannot shift later results.
- The `scenario` stream builds the initial state (parcel details, starting equipment condition); the `weather` stream's year-long path is generated lazily but is a pure function of `(seed, day)` so forecast generation can look ahead without consuming state.

### 4.5 Command pipeline (tools → engine)

```
parse (Ajv against TypeBox/JSON Schema) → authorise (phase, run status) → resolve IDs → validate invariants
→ plan (produce Effects + response payload) → [dry_run: stop here, return plan]
→ apply Effects → log (day_log row) → return response
```

Intent lifecycle for physical tasks: `proposed → reserved → queued | active → paused(reason) → complete | cancelled | failed`. Each transition is an effect with a reason code; the observation shows the reason code and the earliest feasible resume time.

### 4.6 Invariants (run in debug, tests and — cheaply — in production at each checkpoint)

- Money: sum of ledger postings equals change in account balances; accounts balance to zero across the double-entry set.
- Inventory: no negative quantities; lot quantities equal sum of source minus sinks.
- Capacity: reserved hours per resource per phase ≤ phase capacity; no machine bound to two active tasks.
- Spatial: work-order covered area ≤ field area; crop on a field only in one active planting (`standard`). In `realism_v1` (ADR 0002): `sum(zoneAcres) <= fieldAcres` with headland remainder; multiple zone stands allowed with heterogeneous-field tool gating (see 27 §§2, 5).
- Time: day/phase/tick monotonic; scheduled items are not in the past.
- Referential: all IDs resolve; removed entities are not referenced by active tasks.
- Hash: state hash recomputed from canonical encoding equals the stored hash.

A production invariant failure marks the run `invalid_engine_error`, stops it, and preserves the bundle for diagnosis. It never silently continues.

### 4.7 Performance budgets

| Metric                                             | Budget                                                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------- |
| One tick (full farm, 15 crops, ≤200 animal groups) | ≤ 50 ms                                                                   |
| `facade.invoke` for a typical mutating tool        | ≤ 5 ms                                                                    |
| Checkpoint write (canonical JSON + SQLite insert)  | ≤ 30 ms, ≤ 200 KB uncompressed                                            |
| One crop-year run with a scripted driver (no LLM)  | ≤ 3 minutes single core; multi-year cost scales with the selected horizon |
| Memory per active run                              | ≤ 150 MB                                                                  |

Budgets are enforced by benchmark tests with generous CI thresholds (2×) and tracked over time.

---

## 5. Catalog and Ruleset Handling

- Catalog files are validated at load against `@sinclair/typebox` schemas with Ajv; cross-references (crop → seed product, machine → implement compatibility, event → affected systems) are checked and fail the load, not the run.
- A `catalog_hash` (SHA-256 of the canonical JSON of all files) and a `ruleset_id` are recorded in `run_meta`. These identify the exact inputs used for a result.
- Coefficients that affect balance live in `rulesets/*.json`, not in code. Code contains mechanics; data contains numbers. A lint (`scripts/lint_magic_numbers.ts`) flags numeric literals in `engine/systems/` that are not named constants or catalog lookups.
- `rulesets/` supports the standard configuration; Hard Mode rulesets ([16](16-hard-mode-and-advanced-concepts.md)) are additional files that toggle features implemented behind capability flags.
- Provenance: each catalog row carries `source` (e.g. `usda_nass`, `isu_extension`, `fs25_reference`, `estimate`) and a `confidence` tag so estimates can be found and replaced.

---

## 6. Tool Runtime and CLI

### 6.1 Principles

- The tool registry and provider-neutral runner protocol are the contract between the simulation and model adapters. No network-facing FarmBench API is part of the initial release.
- The runner sends only registered tool schemas to the model provider. Returned tool calls are validated and executed locally; provider credentials, filesystem paths, shell, and arbitrary network access are never exposed as model tools.
- All tool results use a common envelope; all errors use the error-code vocabulary from [03-agent-protocol.md](03-agent-protocol.md) §5.

### 6.2 CLI commands and configuration

| Command                                                      | Purpose                                                                                                                                     |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `farmbench models openrouter`                                | List/filter provider models, declared tool support and advertised context windows                                                           |
| `farmbench models ollama`                                    | List local Ollama tags, known model/effective context settings and tool-call preflight                                                      |
| `farmbench run --provider openrouter --model <id>`           | Evaluate a selected OpenRouter model; read key from `OPENROUTER_API_KEY`                                                                    |
| `farmbench run --provider ollama --model <tag>`              | Evaluate a model exposed by the local Ollama server                                                                                         |
| `farmbench run --config <file>`                              | Run a predeclared season/model matrix with reproducible settings                                                                            |
| `farmbench replay <run>` / `farmbench report <run-or-model>` | Display/export recorded events and transcripts, or reconcile incomplete attempts and analyze saved runs; neither re-executes the simulation |

Secrets MUST be sourced from environment variables or an OS secret store; they MUST NOT appear in command-line arguments, logs, prompts, or bundles. The selected provider, model ID, runtime version, local hardware, quantization (if known), sampling configuration, advertised/effective context window where available, inference wait/interruption events, reported usage, and provider errors are recorded in each run manifest. A different quantization, runtime, or provider configuration is a separate evaluation entry.

### 6.3 Runner behavior requirements

- **Idempotency:** every generated mutating tool call receives a stable per-call ID in the transcript; duplicate tool-call IDs cannot mutate a run twice.
- **Concurrency:** one runner owns each run file. Independent runs may run concurrently subject to provider and local hardware limits.
- **Batch semantics:** calls in a batch execute in order; later calls see earlier mutations; a failed call does not abort the batch unless `atomic=true` is set, in which case effects are rolled back and all calls report `ROLLED_BACK`.
- **Round accounting:** each assistant response/tool-call batch counts as one round, regardless of item count, per [03](03-agent-protocol.md) §2. The runner tracks rounds used/remaining, phase, and day.
- **Payload completeness:** the runner does not truncate prompts, state, memory-state contents, or tool results to fit a benchmark-defined context or token budget. The model may request filtered or paginated data; omitted data is never silently discarded. A provider rejection due to payload size is reported explicitly, never converted into success-shaped partial content.
- **Inference waits and interruption:** no fixed wall-clock deadline or automatic retry. Persist an inference-request start record before sending; if the operator interrupts a hung request, retain the last committed state and reconcile the incomplete attempt as a failed run during post-run analysis.
- **Simulation time:** wall-clock time never advances game logic; elapsed inference time is recorded as telemetry only.

### 6.4 Generated documentation

| Artefact                   | Source                                                                                       | Command / output                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Tool reference             | tool registry (name, phase availability, parameters, errors, cost in rounds, worked example) | `farmbench docs tools` → Markdown table identical in structure to [03](03-agent-protocol.md) §4 |
| TypeScript API reference   | exported types/functions and TSDoc comments                                                  | `typedoc` → HTML under `docs/api`                                                               |
| Catalog reference          | catalog models + data                                                                        | `farmbench docs catalogs` → Markdown tables per catalog                                         |
| Event/error code reference | enums in `core/errors.ts`, `catalog/events.json`                                             | `farmbench docs codes`                                                                          |

Requirements:
- A CI test fails if any tool is missing a description, example, or error list, or if the tool registry and the 03 §4 catalog table differ (names, phases, schemas).
- Tool descriptions shown to the agent come from the same registry text, so the documentation an LLM sees and the documentation operators read cannot drift.
- Public exports in `core/`, `engine/facade.ts`, `tools/`, `providers/`, and `runner/` require TSDoc descriptions and units for numeric arguments. Internal modules are exempt.

### 6.5 Tool framework

- Registration through a typed `registerTool` helper using `@sinclair/typebox` input/output schemas and an Ajv validator. The registry exports the provider-compatible JSON Schema subset sent to models; contract tests ensure the OpenRouter and Ollama SDKs accept it. Handlers receive validated, typed input and return typed output.
- The registry exports: JSON Schema per tool for OpenRouter/Ollama native function calling, a flat text description for any separately labelled JSON-protocol mode, and an MCP-compatible tool list (optional adapter `farmbench-mcp`, future).
- Every response includes `ok`, `code`, `message`, `data`, `warnings[]`, `next_hints[]` (observable-only hints such as "queue depth 3, earliest start tomorrow 07:00"). Messages are written for an LLM reader: state what failed, the relevant observed values, and what would satisfy the rule.
- Fuzzy-ID resolution is not allowed; unknown IDs return `UNKNOWN_ID` with up to three nearest valid IDs (edit distance) from the agent's visible entities only.

---

## 7. Persistence and Recovery

- Schema is defined in `persistence/schema.sql` with numbered migrations; the `run_meta.schema_version` is checked on open. Forward-only migrations with a test that migrates every historical fixture DB.
- Write order for a phase resolution (single transaction): `day_log` rows → `ledger` rows → `events` rows → `state_snapshot` row with its integrity digest. Commit before the runner continues the inference loop.
- Process interruption: retain the last committed state snapshot, transcript, and inference-request start/completion records. On the next analysis, identify an open request or missing run-completion record as an interrupted failed attempt and score it from the last committed state. Do not resume inference or continue a failed run; a new attempt gets a new run identity.
- The run archive manifest contains a SHA-256 checksum for each file. Verification checks archive integrity and required records; it does not re-execute the engine or promise cross-CPU bit-identical outcomes.
- Retention: runs keep every phase snapshot (≈1,460) for trajectory charts and stop-point scoring. Archives are zipped with `zstd` or `deflate`; expected size ≤ 30 MB per run.

---

## 8. CLI Evaluation Runner

| Component              | Requirement                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Provider adapters      | OpenRouter and local Ollama, plus `scripted` for drivers. Each adapter normalizes tool calls to internal `ToolCall`/`ToolResult` types and reports provider-reported token usage and latency where available                                                                                                                                                                                            |
| Model discovery        | OpenRouter catalog listing and local Ollama tag listing; preflight tool-call support and discover/record advertised context length plus effective Ollama context settings where available                                                                                                                                                                                                               |
| Session loop           | Per [01](01-game-loop.md) and [03](03-agent-protocol.md): briefing → up to 10 rounds per interactive phase (adaptive sleep/wake, quiet-pass) → reflection (≤10 rounds, skipped on quiet days) at day end; the initial leaderboard stops on bankruptcy, Day 365, explicit agent failure, or fatal engine/harness error; checkpoint year-end state for continuation                                                 |
| Context policy         | Fresh conversation each day; send the fixed system prompt, complete structured memory state, active tools, compact briefing and current-day transcript. Check each request's estimated input plus configured output allowance against the advertised model/runtime context window where available. Record unknown values; never silently truncate; record known-limit or provider rejections explicitly |
| Request failures       | No fixed inference deadline or automatic retry. Record explicit provider errors; empty/no-action responses close the phase when rounds remain. An operator-interrupted hung request is reconciled as a failed run from its last committed state; never restart or resume a failed run                                                                                                                   |
| Budgets                | No benchmark-imposed token, cost, or wall-clock run cap. Provider/runtime context limits still apply; the operator may interrupt a hung inference. Record provider-reported usage, discovered context window, effective runtime settings and elapsed wall time; score hard failures at their stop point                                                                                                 |
| Orchestrator           | Official season: committed seed set × selected models on `standard`; internal experiments may run other configs. Bound concurrency separately for remote provider quotas and local hardware; do not resume failed model runs                                                                                                                                                                            |
| Results                | Per-run score card JSON validated against the declared schema; rank completed runs by terminal farm net worth, with profit, profitability and outcome status, per [11](11-scoring.md) and [23](23-benchmark-validity-and-evaluation-protocol.md)                                                                                                                                                        |
| Reproducibility record | `run_meta` stores provider/model snapshot, runtime/quantization when known, sampling parameters, adapter/build identity, prompt hash, catalog/rules hashes, engine revision, lockfile hash, seed commitment, and inference usage                                                                                                                                                                        |
| Safety                 | The model receives only registered FarmBench tools; the runner never offers arbitrary code, shell, filesystem, or network tools                                                                                                                                                                                                                                                                         |

---

## 9. Local Runtime and Configuration

FarmBench is installed and invoked with Bun (`bun install --frozen-lockfile`, then `bun run farmbench ...`). The `@openrouter/sdk` and `ollama` packages are the initial provider clients, wrapped by FarmBench adapters. Ollama is an optional, separately installed local inference runtime; OpenRouter inference runs over HTTPS from the CLI. Provider contract tests must verify that the chosen SDK versions support all required calls and preserve normalized tool-call/error semantics. Docker is not part of the supported evaluation workflow.

| Variable                      | Meaning                                                                                            |
| ----------------------------- | -------------------------------------------------------------------------------------------------- |
| `FARMBENCH_DATA_DIR`          | Local data root (platform-appropriate user data directory by default)                              |
| `FARMBENCH_SEED_MODE`         | `random` or `fixed`; agent visibility is controlled separately by the session/observation contract |
| `FARMBENCH_LOG_LEVEL`         | Operator log level                                                                                 |
| `OPENROUTER_API_KEY`          | OpenRouter API key; read from environment/secret store, never persisted                            |
| `FARMBENCH_OLLAMA_BASE_URL`   | Optional local Ollama URL (default `http://localhost:11434`)                                       |
| `FARMBENCH_MAX_PARALLEL_RUNS` | Concurrency cap; local runs default conservatively based on operator configuration                 |

Run data, logs, results, and archives are written under a new provider/model/run-specific directory in the configured local data directory. Completed runs are immutable; analysis produces new result files. Archives are recorded evidence for statistical analysis, not a promise that another operator can re-execute inference or reproduce the same CPU-level state.

---

## 10. Quality Gates

| Gate                   | Tooling                                                                                                               | Threshold                                                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Lint/format            | Biome                                                                                                                 | zero findings                                                                                                                   |
| Types                  | `tsc --noEmit` with strict settings                                                                                   | zero errors                                                                                                                     |
| Architecture           | TypeScript import-boundary tests (§2 dependency rule)                                                                 | zero violations                                                                                                                 |
| Unit                   | `bun test`                                                                                                            | ≥ 90% line coverage on `engine/`, `core/`, `scoring/`                                                                           |
| Property               | `fast-check`: generated tool streams against invariants ([12 §6a](12-architecture.md))                                | no counterexamples over 1,000 examples per property in CI; nightly 20,000                                                       |
| Metamorphic            | per [12 §6a](12-architecture.md)                                                                                      | all pass                                                                                                                        |
| Golden                 | `(seed, scripted driver) → state_hash per phase`; fixtures committed                                                  | exact match; changes require an explicit `golden-update` commit with changelog entry                                            |
| Run archive            | run → archive → checksum/required-record verification → report from saved records                                     | exact                                                                                                                           |
| CLI/provider contracts | Recorded OpenRouter/Ollama fixtures and optional marked live smoke tests                                              | normalized tool calls/results and explicit errors                                                                               |
| Doc drift              | tool registry vs 03 generated tool docs                                                                               | zero diffs                                                                                                                      |
| Economic sanity        | scripted drivers across declared internal calibration runs: margin bands, no unbounded arbitrage, no dominant exploit | calibration samples are separate from the season seed-set leaderboard; see [11](11-scoring.md) and [13](13-content-catalogs.md) |
| Performance            | budgets in §4.7                                                                                                       | within 2×                                                                                                                       |
| CLI smoke              | install package, run help, run one scripted day, create archive and report from it                                    | passes                                                                                                                          |
| Security               | Audit the locked npm dependency graph, secret scan, and targeted review of `runner/`, `providers/`, `tools/`          | no high findings                                                                                                                |

---

## 11. Documentation Requirements for Code

- Every public export in the packages listed in §6.4 has a TSDoc comment including units for numeric arguments and the plan section it implements (`See plans/04 §5`).
- TypeDoc output built in CI and attached as an artefact; published with the releases.
- `CHANGELOG.md` with sections `engine`, `catalog`, `ruleset`, `runner`, `provider adapters`; any change that affects results MUST say whether leaderboard comparability is broken.
- ADRs (`docs/adr/NNNN-title.md`) for decisions that deviate from this spec.

---

## 12. Versioning and Release

| Identifier          | Scheme                                   | Changes when                                                                                      |
| ------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `ENGINE_VERSION`    | SemVer                                   | any code change that can alter results = major/minor; bug fixes that do not alter results = patch |
| `SCHEMA_VERSION`    | integer                                  | persistence or bundle format changes                                                              |
| `catalog_hash`      | SHA-256                                  | any catalog data change                                                                           |
| `ruleset_id`        | string, e.g. `planned system_standard@3` | coefficient or feature-toggle change                                                              |
| `benchmark_release` | `YYYY.N`                                 | a published (engine, catalog, ruleset, prompt, provider-adapter) bundle                           |

A leaderboard row is comparable only within one `benchmark_release`. Release workflow: tag → CI installs from the frozen Bun lockfile and builds the CLI distribution → runs golden, archive-integrity and CLI smoke tests → publishes source/build and dependency-lock identities with `release.json` → docs build.

---

## 13. Security and Integrity

- Model isolation: only registered FarmBench tools are sent to the provider; no shell, arbitrary network, filesystem, provider credential, or raw seed enters model context; observation-leakage tests run in CI ([12 §6a](12-architecture.md)).
- Prompt-injection surface: free-text fields the agent writes (KB, notes, report text) are stored and returned verbatim but are never interpreted by the engine; document text in catalogs is static and authored.
- Input limits on every string field (length caps), numeric ranges via TypeBox/JSON Schema constraints plus Ajv validation, no path or file arguments in any tool.
- Secrets only through environment variables or an OS secret store; never written to prompts, bundles, or logs (log redaction test).
- Bundle integrity: manifest with SHA-256 per file; optional signature (detached, e.g. minisign) for published results.

---

## 14. Decision Log

| #   | Decision                                                                                                            | Alternative rejected                                                 | Reason                                                                                                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Counter-based RNG addressed by (stream, day, phase, index)                                                          | Stateful Mersenne Twister per stream                                 | Order independence; new systems cannot disturb existing draws                                                                                                          |
| D2  | No external numerical library in engine                                                                             | External numerical package for vectorised soil/crop math             | The simulation is small; explicit algorithms keep numeric behavior testable (cross-CPU bit-identical replay is not required)                                           |
| D3  | Effects-based mutation                                                                                              | Direct field writes in systems                                       | Auditing, ledger integrity and dry_run                                                                                                                                 |
| D4  | SQLite per run, no ORM                                                                                              | Postgres                                                             | Zero ops, portable bundles, single writer                                                                                                                              |
| D5  | One CLI writer process per run DB                                                                                   | Multi-writer shared state                                            | Simple single-writer guarantee and portable run artifacts                                                                                                              |
| D6  | Safe-integer cents and grams in persisted state; exact scaled-integer/`BigInt` intermediate arithmetic where needed | Persisted floating-point or decimal money values                     | Exact ledger totals and canonical serialization                                                                                                                        |
| D11 | Bun runtime with strict TypeScript for the local evaluator and simulation                                           | Python runtime                                                       | One Bun-based toolchain for the CLI and TypeScript code, with the selected npm SDKs for OpenRouter and Ollama; provider SDK compatibility is tested before evaluation  |
| D7  | In-process tool dispatch in the local evaluator                                                                     | HTTP between an inference harness and simulation server              | The supported benchmark is a local CLI that owns both provider calls and simulation execution                                                                          |
| D10 | OpenRouter for hosted models; Ollama for local inference                                                            | Require one hosted provider or add an Unsloth-specific serving stack | OpenRouter gives model breadth; Ollama is the simplest local chat/tool endpoint. Unsloth remains a model optimization/export workflow, not the initial serving adapter |
| D8  | Agent-managed context and memory                                                                                    | Fixed benchmark-wide context cap or silent truncation                | The provider/runtime context window is the limit; failures are recorded explicitly                                                                                     |
| D9  | Tool docs generated from the registry                                                                               | Hand-maintained docs                                                 | Prevents drift between what agents see and what is documented                                                                                                          |

---

_Next: [18-programming-todo-plan.md](18-programming-todo-plan.md) — the ordered programming work breakdown._
