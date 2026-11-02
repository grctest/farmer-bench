# 17 — Implementation Specification (Engine, API, Container, Repository)

**Scope:** concrete technical decisions for building FarmBench: repository layout, runtime file layout, the state engine's internal design, numeric conventions, the tool/API layer and its generated documentation, the evaluation harness, Docker packaging, CI and quality gates. [12-architecture.md](12-architecture.md) gives the high-level stack and flow; keep its architecture aligned with these implementation details. The ordered work breakdown is in [18-programming-todo-plan.md](18-programming-todo-plan.md). Required real-world mechanics and fidelity targets are described in [19-farming-realities-register.md](19-farming-realities-register.md) and the related domain plans; connect them to catalogs and acceptance tests.

Rules are written as requirements: **MUST** (acceptance-blocking), **SHOULD** (default unless a recorded decision overrides it).

---

## 1. Technology Decisions

| Area | Decision | Notes |
|---|---|---|
| Python | Latest stable version available when implementation begins; pin the selected runtime in the build environment | Reproducible hashes require the same recorded runtime/build |
| Dependency/env manager | `uv` with a committed lockfile (`uv.lock`) | Reproducible installs; `uv sync --frozen` in CI and Docker |
| Build backend | `hatchling`, `src/` layout | Prevents importing from the working directory by accident |
| Web framework | FastAPI + Uvicorn (single worker per container) | One worker so the in-process run registry is the single writer |
| Models | Pydantic v2, `extra="forbid"`, `frozen=True` for catalog and tool-input models | Strict enums for IDs; unknown fields are validation errors |
| Settings | `pydantic-settings`, env prefix `FARMBENCH_` | No config read outside `settings.py` |
| Persistence | SQLite via stdlib `sqlite3`, WAL, `synchronous=FULL` for checkpoints | One DB file per run; no ORM; hand-written SQL in `persistence/` |
| Logging | `structlog`, JSON lines, fields `run_id`, `day`, `phase`, `tool`, `request_id` | Operator log; never agent-visible |
| Lint/format | `ruff` (lint + format) | Enforced in CI |
| Types | `mypy --strict` on `engine/`, `tools/`, `persistence/`; `pyright` optional | Engine code MUST be fully typed |
| Tests | `pytest`, `hypothesis`, `pytest-xdist`, `pytest-cov`, `syrupy` for snapshot tests | See §10 |
| API docs | FastAPI OpenAPI (Swagger UI at `/docs`, ReDoc at `/redoc`, schema at `/openapi.json`) | §6.4 |
| Python API docs | `pdoc` generating HTML from docstrings (`farmbench` package) | §11 |
| Narrative docs | Plans stay in `plans/`; public docs built with MkDocs Material from `docs/` once the plans stabilise | Optional, post-M10 |
| Task runner | `just` (or `make` on systems without it); recipes in `justfile` | Same commands locally and in CI |
| Container | Multi-stage Docker build, non-root user, read-only root filesystem, `/data` volume | §9 |
| CI | GitHub Actions: lint, type, unit, property, golden, container build + smoke run | §12 |

**Numerics.** The engine MUST NOT depend on NumPy. Required maths is `math`, integer arithmetic and small hand-written helpers. Reason: NumPy transcendental functions and BLAS paths vary across CPUs and builds, which breaks hash equality. NumPy MAY be used in `harness/` and analysis code only.

---

## 2. Repository Layout

```
farmer-bench/
├── plans/                          # planning docs (this folder)
├── pyproject.toml  uv.lock  .python-version  justfile
├── .github/workflows/              # ci.yml, release.yml, docs.yml
├── docker/
│   ├── Dockerfile                  # multi-stage; target "runtime" and "dev"
│   ├── compose.yaml                # sim service + optional harness service
│   └── entrypoint.sh
├── src/farmbench/
│   ├── __init__.py  version.py     # ENGINE_VERSION, SCHEMA_VERSION
│   ├── settings.py                 # pydantic-settings
│   ├── core/                       # shared primitives; no dependency on engine/
│   │   ├── ids.py                  # typed ID newtypes (FieldId, MachineId, ...)
│   │   ├── units.py                # unit enums, conversion tables, fixed-point helpers
│   │   ├── money.py                # integer-cent Money type, rounding rules
│   │   ├── canonical.py            # canonical JSON encoding + state hashing
│   │   ├── rng.py                  # counter-based named streams
│   │   └── errors.py               # error codes (03 §5) as an enum + exception types
│   ├── catalog/                    # loaders and validators for catalogs/ (13)
│   │   ├── models.py               # Pydantic models per catalog file
│   │   ├── loader.py               # load, cross-reference check, content hash
│   │   └── data/                   # versioned JSON/YAML shipped in the wheel
│   │       ├── crops.json  livestock.json  equipment.json  parcels.json
│   │       ├── inputs.json  products.json  markets.json  calendar.json
│   │       ├── programs.json  suppliers.json  events.json  labor.json
│   │       ├── insurance.json  leases.json  tax.json  grading.json  seed_skus.json
│   │       ├── pests.json  labels.json  regulations.json  safety.json  calibration.json  husbandry.json
│   │       ├── upkeep.json  programmes_ext.json  credit_products.json  ancillary.json  chains.json
│   │       ├── lenders.json  insurance_misc.json  contracts_specialty.json  community.json  waste.json  wellbeing.json  calendar.json
│   │       ├── documents/             # regulation, program, and lease text
│   │       └── rulesets/              # ruleset_id → coefficients, toggles, difficulty
│   ├── engine/                     # pure simulation; imports core/ and catalog/ only
│   │   ├── state/                  # state model split per domain (02)
│   │   │   ├── root.py             # FarmState aggregate
│   │   │   ├── land.py  crops.py  livestock.py  bees.py  machinery.py
│   │   │   ├── labor.py  finance.py  market.py  weather.py  events.py  kb.py
│   │   │   └── invariants.py       # checks run after every mutation batch in debug/test
│   │   ├── commands/               # one module per tool domain: validate + plan
│   │   ├── effects.py              # Effect types and the single apply() function
│   │   ├── ledger.py               # double-entry money postings
│   │   ├── scheduler/              # phase budget, task queue, capacity reservations (01, 09)
│   │   ├── systems/                # one module per system (see §4.3)
│   │   ├── tick.py                 # tick orchestrator and ordering
│   │   ├── clock.py                # calendar, daylight, phase/tick progression
│   │   ├── scenario.py             # build initial state from (config, seed) and scenario id (21)
│   │   └── facade.py               # the ONLY entry point other packages call
│   ├── tools/                      # agent-facing layer
│   │   ├── registry.py             # decorator-based tool registration
│   │   ├── schemas/                # request/response Pydantic models per domain
│   │   ├── handlers/               # thin: parse, call engine.facade, shape response
│   │   └── export.py               # JSON-schema export for LLM function calling, docs tables
│   ├── observe/                    # briefing, delta, day-results, KB views (03 §3, §6)
│   ├── scoring/                    # farm net worth, bankruptcy and result reporting (11)
│   │   └── diagnostics/            # waterfall, failure taxonomy, autopsy reports (22)
│   ├── persistence/
│   │   ├── schema.sql  migrations/ # numbered SQL migrations
│   │   ├── store.py                # RunStore: checkpoints, day_log, ledger, events
│   │   └── bundle.py               # artifact export/import (12 §7)
│   ├── api/
│   │   ├── app.py                  # create_app(), lifespan, middleware
│   │   ├── deps.py                 # auth, run lookup, run lock
│   │   ├── routes/                 # runs.py, tools.py, phase.py, admin.py, health.py
│   │   ├── errors.py               # exception handlers → error envelope
│   │   └── models.py               # request/response models not owned by tools/
│   ├── runs/                       # run lifecycle manager (registry, locks, resume)
│   ├── harness/                    # evaluation runner (§8)
│   │   ├── adapters/               # anthropic.py  openai_compat.py  scripted.py
│   │   ├── loop.py                 # session loop (rounds, phases, days)
│   │   ├── context.py              # prompt/session assembly; no backend truncation or summarisation
│   │   ├── orchestrator.py         # one season seed × M models, concurrency, resume
│   │   └── results.py              # result schema, aggregation, leaderboard JSON
│   ├── drivers/                    # rule-based lifecycle drivers (14) — validation only
│   └── cli.py                      # `farmbench` command (typer)
├── prompts/                        # system_prompt.md, briefing_templates/
├── tests/
│   ├── unit/  property/  metamorphic/  golden/  api/  harness/  e2e/
│   └── fixtures/
├── docs/                           # generated + narrative docs (pdoc output is not committed)
├── scripts/                        # one-off tooling (catalog lint, calibration reports)
└── analysis/                       # notebooks and calibration scripts (may use NumPy)
```

**Dependency rule (enforced by `import-linter` in CI):**

```
core  ←  catalog  ←  engine  ←  tools  ←  api
                        ↑          ↑
                     scoring    observe        harness → (api client only, via HTTP or facade)
```

- `engine/` MUST NOT import `tools/`, `api/`, `observe/`, `harness/`, `persistence/` or any network/clock/filesystem library.
- `tools/` calls `engine.facade` only; never reaches into `engine.systems`.
- `harness/` talks to the simulation through the HTTP API in eval mode (so it exercises the same path as external users) and may use the facade directly in `drivers/` and tests.

---

## 3. Runtime File Layout

Inside the container and on the evaluation host:

```
/data/                              # single mounted volume; the only writable path
├── runs/
│   └── {run_id}/
│       ├── run.sqlite              # RunStore (WAL; run.sqlite-wal / -shm while open)
│       ├── run.lock                # advisory lock file; one writer process per run
│       ├── transcript/             # JSONL, one file per sim day (agent I/O, model usage)
│       ├── bundle/                 # produced on finish: run-{id}.zip + manifest.json
│       └── logs/                   # operator logs for the run (JSONL)
├── results/
│   ├── {model_id}/{config_id}/{seed_label}.json     # per-run score cards
│   └── leaderboard.json                              # aggregated, schema-versioned
├── cache/                          # derived, rebuildable data only (e.g. compiled catalogs)
└── tmp/
```

Rules:
- `catalogs`, `prompts` and the Python package are inside the image and read-only at runtime. Anything that changes the rules changes the image (and therefore the image digest recorded in `run_meta`).
- `run_id` = `{UTC timestamp}-{short random}`; it never encodes the seed.
- Run directories are append-only after completion; `bundle/` is written once. A completed run is never modified; re-scoring writes a new file under `results/`.
- The seed is stored only in `run_meta` inside `run.sqlite`. In eval mode the exported bundle replaces it with a `seed_commitment` (SHA-256 of seed + salt); the seed and salt are revealed in a separate, optional `reveal.json` for audits.

---

## 4. State Engine Design

### 4.1 Model

- The engine is a deterministic function: `(FarmState, Command | Tick, RunContext) → (FarmState', Effects, Observations)`.
- `FarmState` is an aggregate of per-domain state objects held in typed ID-keyed tables (`dict[FieldId, Field]`). No ECS framework; tables are plain Pydantic models with a `to_canonical()` method.
- Mutation happens only by applying `Effect` objects through `effects.apply()`. Commands and systems produce effects; they do not write fields directly. Benefits: every change is auditable, ledger postings are generated in one place, and the same effect list can be logged, replayed, and diffed.
- State is mutable in memory during a tick and snapshotted (deep copy to canonical JSON) at checkpoints. `dry_run` executes the command planner against a copy-on-write snapshot and discards it.

**Effect categories** (closed set; each has a fixed apply rule and hash contribution):

| Effect | Example |
|---|---|
| `Post` | ledger posting between accounts (cash, receivables, inventory value, fees) |
| `Set` / `Delta` | change of a scalar on a typed entity field, with bounds enforced at apply |
| `Create` / `Remove` | new work order, new lot, new animal group, closed loan |
| `Reserve` / `Release` | capacity reservations on crew, machine, truck, field hours |
| `Emit` | event-ledger row or agent-visible notice |
| `Schedule` | future-dated item (delivery, repair completion, invoice due) |

### 4.2 Numeric conventions

| Quantity | Representation |
|---|---|
| Money | `int` cents. All rounding via `money.round_half_even` at the posting boundary; no floats in the ledger |
| Mass in inventory | `int` grams; crop yields computed as floats then rounded **once** at the transfer into inventory |
| Area | `int` square metres on the entity; hectares/acres are display conversions |
| Volume (liquids) | `int` millilitres |
| Time | `int` sim minutes since run start for scheduling; `(day, phase, tick)` for the calendar |
| Biophysical state (soil moisture, GDD accumulators, stress indices, animal weights) | `float` (IEEE 754 double) |
| GDD | `float` °C-days, base temperature per crop; never °F-days |
| Distance / temperature | `int` metres / `float` °C internally; km and °C at the API boundary |
| Prices | `int` cents per canonical base unit (bu, lb, cwt, t, head, L) at the contract boundary; model internals may be float |

Canonical units and bushel weights are frozen in [24 §1](24-canonical-spec.md). Tool schemas use the agent-facing units in 24 §1.2; conversion happens only at the API boundary.

Float handling: float state is hashed via its exact `repr` (Python's round-trip repr). The pinned image guarantees identical results; tests run inside the image. `math.fsum` is used for any summation whose order may change. No `set` iteration or `dict` ordering dependence in tick code: iteration is always over `sorted(ids)`.

### 4.3 Systems and tick order

Each system is a module exposing `run(state, ctx) -> list[Effect]` plus optional `observe(state) -> dict`. Tick order is a fixed list in `tick.py`, tested to match [01-game-loop.md](01-game-loop.md):

Canonical order is frozen in [24 §2.2](24-canonical-spec.md); this list must match it exactly.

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

- Counter-based, stateless: `u = H(seed_material, stream_name, day, phase, index)` using `hashlib.blake2b(digest_size=8)` → 53-bit float in [0,1). Normal and other distributions are derived from uniforms with in-repo implementations (Box–Muller, inverse CDF tables).
- Streams (canonical, 24 §2.3): `weather`, `events`, `markets`, `agronomy.pest`, `agronomy.yield_noise`, `livestock`, `dairy`, `apiary`, `labor`, `machinery`, `contractors`, `scenario`. Stream names are constants in `core/rng.py`.
- Because draws are addressed by `(stream, day, phase, index)` rather than consumed from a mutable generator, skipping or reordering unrelated draws cannot shift later results.
- The `scenario` stream builds the initial state (parcel details, starting equipment condition); the `weather` stream's year-long path is generated lazily but is a pure function of `(seed, day)` so forecast generation can look ahead without consuming state.

### 4.5 Command pipeline (tools → engine)

```
parse (Pydantic) → authorise (phase, run status) → resolve IDs → validate invariants
→ plan (produce Effects + response payload) → [dry_run: stop here, return plan]
→ apply Effects → log (day_log row) → return response
```

Intent lifecycle for physical tasks: `proposed → reserved → queued | active → paused(reason) → complete | cancelled | failed`. Each transition is an effect with a reason code; the observation shows the reason code and the earliest feasible resume time.

### 4.6 Invariants (run in debug, tests and — cheaply — in production at each checkpoint)

- Money: sum of ledger postings equals change in account balances; accounts balance to zero across the double-entry set.
- Inventory: no negative quantities; lot quantities equal sum of source minus sinks.
- Capacity: reserved hours per resource per phase ≤ phase capacity; no machine bound to two active tasks.
- Spatial: work-order covered area ≤ field area; crop on a field only in one active planting.
- Time: day/phase/tick monotonic; scheduled items are not in the past.
- Referential: all IDs resolve; removed entities are not referenced by active tasks.
- Hash: state hash recomputed from canonical encoding equals the stored hash.

A production invariant failure marks the run `invalid_engine_error`, stops it, and preserves the bundle for diagnosis. It never silently continues.

### 4.7 Performance budgets

| Metric | Budget |
|---|---|
| One tick (full farm, 15 crops, ≤200 animal groups) | ≤ 50 ms |
| `facade.invoke` for a typical mutating tool | ≤ 5 ms |
| Checkpoint write (canonical JSON + SQLite insert) | ≤ 30 ms, ≤ 200 KB uncompressed |
| One crop-year run with a scripted driver (no LLM) | ≤ 3 minutes single core; multi-year cost scales with the selected horizon |
| Memory per active run | ≤ 150 MB |

Budgets are enforced by benchmark tests with generous CI thresholds (2×) and tracked over time.

---

## 5. Catalog and Ruleset Handling

- Catalog files are validated at load against Pydantic models; cross-references (crop → seed product, machine → implement compatibility, event → affected systems) are checked and fail the load, not the run.
- A `catalog_hash` (SHA-256 of the canonical JSON of all files) and a `ruleset_id` are recorded in `run_meta`. These identify the exact inputs used for a result.
- Coefficients that affect balance live in `rulesets/*.json`, not in code. Code contains mechanics; data contains numbers. A lint (`scripts/lint_magic_numbers.py`) flags numeric literals in `engine/systems/` that are not named constants or catalog lookups.
- `rulesets/` supports the standard configuration; Hard Mode rulesets ([16](16-hard-mode-and-advanced-concepts.md)) are additional files that toggle features implemented behind capability flags.
- Provenance: each catalog row carries `source` (e.g. `usda_nass`, `isu_extension`, `fs25_reference`, `estimate`) and a `confidence` tag so estimates can be found and replaced.

---

## 6. API and Tool Layer

### 6.1 Principles

- The API is the contract between the engine and any agent harness. It MUST be fully described by the generated OpenAPI document.
- Agent-visible endpoints are a strict subset (`/runs/{id}/session`, `/tools`, `/phase`). Operator endpoints (`/state`, `/artifacts`, `/admin/*`) require a different credential and are refused for agent tokens.
- All responses use a common envelope; all errors use the error-code vocabulary from [03-agent-protocol.md](03-agent-protocol.md) §5.

### 6.2 Route table

| Method & path | Audience | Purpose |
|---|---|---|
| `GET /healthz`, `GET /readyz` | infra | Liveness; readiness (catalogs loaded, data dir writable) |
| `GET /meta` | any | Engine build, catalog hash, ruleset list, schema descriptions |
| `POST /runs` | operator | Create run `{config_id, ruleset_id, seed?, mode, harness_id, model_label}` → `{run_id, agent_token}` |
| `GET /runs/{id}` | operator | Status, crop year/day/phase, summary counters |
| `GET /runs/{id}/session` | agent | System prompt reference, Knowledge Base, current briefing |
| `GET /runs/{id}/tools` | agent | Tool catalog or explicitly requested domain schemas |
| `POST /runs/{id}/tools/invoke` | agent | Batch of tool calls → ordered responses (sequence-numbered) |
| `POST /runs/{id}/phase/end` | agent | `end_phase` / `end_day`; returns next observation |
| `GET /runs/{id}/state` | operator | Full state (debug and audit) |
| `GET /runs/{id}/events` | operator | Event ledger |
| `GET /runs/{id}/score` | operator | Current/final score card |
| `GET /runs/{id}/bundle` | operator | Artifact zip (after finish) |
| `POST /runs/{id}/abort` | operator | Mark aborted; preserve artifacts |
| `POST /replay` | operator | Upload bundle, verify hash chain, return report |
| `POST /runs/{id}/resume` | operator | Reload run from last checkpoint after a crash |

Mode values: `eval` (no operator-only state for the agent), `play` (human UI), `debug` (operator diagnostics enabled). Seed visibility is an open evaluation-policy decision.

### 6.3 Behaviour requirements

- **Idempotency:** `tools/invoke` carries `request_id` (UUID) and `expected_seq` (the last acknowledged sequence number). A repeat of a previously processed `request_id` returns the stored response without re-executing. A wrong `expected_seq` returns `409` with the current sequence. This makes harness retries after timeouts safe.
- **Concurrency:** one active request per run (async lock per `run_id`); a second concurrent call returns `409 run_busy`. Different runs are independent.
- **Batch semantics:** calls in a batch execute in order; later calls see earlier mutations; a failed call does not abort the batch unless `atomic=true` is set, in which case effects are rolled back and all calls report `ROLLED_BACK`.
- **Round accounting:** each `tools/invoke` request counts as one round regardless of batch size, per [03](03-agent-protocol.md) §2; the response includes `rounds_used`, `rounds_remaining`, `phase`, `day`.
- **Payload completeness:** the application does not truncate prompts, state, Knowledge Base contents, or tool results to fit a benchmark-defined context or token budget. The agent may request filtered or paginated data; omitted data is never silently discarded. Transport protections may reject a request explicitly, but must not return success-shaped partial content.
- **Auth:** bearer tokens; the agent token is scoped to one run; the operator token is a deployment secret. Tokens never appear in bundles.
- **Time:** the API never uses wall-clock time for game logic. Wall time appears only in `run_meta`, logs and rate limiting.

### 6.4 Generated documentation ("pydoc")

| Artefact | Source | Command / output |
|---|---|---|
| OpenAPI schema | FastAPI app; every route has `summary`, `description`, `tags`, examples; every Pydantic field has `Field(description=…)` | `/openapi.json`; exported to `docs/openapi.json` by `farmbench docs openapi` |
| Swagger UI / ReDoc | FastAPI | `/docs`, `/redoc` (enabled in `debug`/`play`; disabled in `eval` unless `FARMBENCH_DOCS=1`) |
| Tool reference | tool registry (name, phase availability, parameters, errors, cost in rounds, worked example) | `farmbench docs tools` → Markdown table identical in structure to [03](03-agent-protocol.md) §4 |
| Python API reference | module/class/function docstrings (Google style) | `pdoc farmbench -o docs/api` (HTML) |
| Catalog reference | catalog models + data | `farmbench docs catalogs` → Markdown tables per catalog |
| Event/error code reference | enums in `core/errors.py`, `catalog/events.json` | `farmbench docs codes` |

Requirements:
- A CI test fails if any tool is missing a description, example, or error list; if the tool registry and the 03 §4 catalog table differ (names, phases); or if the committed `docs/openapi.json` differs from the generated one.
- Tool descriptions shown to the agent come from the same registry text, so the documentation an LLM sees and the documentation operators read cannot drift.
- Public-API docstrings are required in `core/`, `engine/facade.py`, `tools/`, `api/` (enforced by `ruff` rules `D100–D107`, Google convention). Internal modules are exempt.

### 6.5 Tool framework

- Registration by decorator: `@tool(name, domain, phases, cost, mutating, supports_dry_run)` on a handler taking a Pydantic request model and returning a Pydantic response model.
- The registry exports: JSON Schema per tool (for native function calling in Anthropic/OpenAI-style APIs), a flat text description (for JSON-protocol agents), and an MCP-compatible tool list (optional adapter `farmbench-mcp`, future).
- Every response includes `ok`, `code`, `message`, `data`, `warnings[]`, `next_hints[]` (observable-only hints such as "queue depth 3, earliest start tomorrow 07:00"). Messages are written for an LLM reader: state what failed, the relevant observed values, and what would satisfy the rule.
- Fuzzy-ID resolution is not allowed; unknown IDs return `UNKNOWN_ID` with up to three nearest valid IDs (edit distance) from the agent's visible entities only.

---

## 7. Persistence and Recovery

- Schema is defined in `persistence/schema.sql` with numbered migrations; the `run_meta.schema_version` is checked on open. Forward-only migrations with a test that migrates every historical fixture DB.
- Write order for a phase resolution (single transaction): `day_log` rows → `ledger` rows → `events` rows → `checkpoint` row with `state_hash` and `prev_hash` (hash chain). Commit; then and only then return the response to the client.
- Crash recovery: `resume` loads the latest committed checkpoint and the day-log rows after it; because tool calls inside a phase are logged before the response, the engine re-applies them deterministically to reach the pre-crash state. If the log and checkpoint disagree, the run is marked `invalid_engine_error`.
- The hash chain: `hash_n = H(hash_{n-1} ‖ canonical_state_n ‖ canonical_effects_n)`. Replay verifies it at every phase.
- Retention: runs keep every checkpoint (≈1,460). Bundles are zipped with `zstd` or `deflate`; expected size ≤ 30 MB per run.

---

## 8. Evaluation Harness

| Component | Requirement |
|---|---|
| Provider adapters | Anthropic, OpenAI-compatible (covers OpenRouter and local servers), and a `scripted` adapter for drivers. Each adapter normalises tool-calling to the internal `ToolCall`/`ToolResult` types and reports token usage and latency |
| Session loop | Per [01](01-game-loop.md) and [03](03-agent-protocol.md): briefing → up to 6 rounds per phase → reflection rounds at day end; the initial leaderboard stops on bankruptcy, Day 365, explicit agent failure, or fatal engine/harness error; checkpoint year-end state for continuation |
| Context policy | Identical session structure for all models: fresh conversation each day, containing the system prompt, complete Knowledge Base, current briefing, and the current day's transcript. The backend imposes no token/context budget and performs no truncation or summarisation. The agent is responsible for managing context; provider context overflow or inability to complete is recorded as an agent failure |
| Retries | Documented API/rate-limit/infrastructure faults invalidate an attempt and restart the full run on the same seed; agent stalls are explicit failures, not empty phases. Idempotent request retries must not repeat mutations |
| Budgets | No overall run-level token, context, wall-time, or cost cap. The fixed ten-minute per-response deadline is an operational stall rule, not a thinking budget. Record provider-reported usage and wall time in `run_meta`; an agent inability to continue is an explicit failure |
| Orchestrator | Official season: one seed × M models on `standard`; internal experiments may run other configs. Bounded concurrency; resume only after documented infrastructure faults; per-provider rate limits |
| Results | Per-run score card JSON validated against the declared schema; rank completed runs by terminal farm net worth, with profit, profitability and outcome status, per [11](11-scoring.md) and [23](23-benchmark-validity-and-evaluation-protocol.md) |
| Reproducibility record | `run_meta` stores provider/model snapshot, sampling parameters, adapter/build identity, prompt hash, catalog/rules hashes, engine build hash, and image digest |
| Leakage guard | Harness refuses to start if the agent token can reach operator routes (startup self-test) |
| Safety | The agent has no tool for arbitrary code, network, or filesystem; the only channel is the tool API |

---

## 9. Docker and Deployment

### 9.1 Image

- Multi-stage: `builder` (uv sync into a venv, build wheel) → `runtime` (slim Debian or Alpine-free image for the selected Python runtime, venv copied, no build tools).
- Runs as non-root UID; root filesystem read-only; writable only `/data` and `/tmp` (tmpfs).
- `ENTRYPOINT ["farmbench"]`, default `CMD ["serve", "--host", "0.0.0.0", "--port", "8000"]`; single Uvicorn worker.
- `HEALTHCHECK` calls `/healthz`. Labels: engine version, git SHA, catalog hash, ruleset list (OCI annotations).
- The built image digest is the canonical identity of a benchmark release; pushing a leaderboard result requires the digest.
- Build is reproducible: pinned base-image digest, `uv sync --frozen`, `SOURCE_DATE_EPOCH` set, no network at runtime.

### 9.2 Compose profiles

| Service | Profile | Purpose |
|---|---|---|
| `sim` | default | The API container with `/data` volume |
| `harness` | `eval` | Runs the orchestrator; reaches `sim` over an internal network; has the model-provider API keys (secrets, not in image) |
| `docs` | `docs` | Serves pdoc/MkDocs output |
| `dev` | `dev` | Bind-mount source, `--reload`, debug mode |

The `sim` container has no outbound network access in eval deployments (`internal: true` network); only the `harness` container talks to model providers.

### 9.3 Configuration (environment)

| Variable | Meaning |
|---|---|
| `FARMBENCH_DATA_DIR` | Data root (default `/data`) |
| `FARMBENCH_MODE_DEFAULT` | `eval`, `play`, `debug` |
| `FARMBENCH_OPERATOR_TOKEN_FILE` | Path to operator secret (Docker secret) |
| `FARMBENCH_SEED_MODE` | `random` or `fixed`; agent visibility is controlled separately by the session/observation contract |
| `FARMBENCH_DOCS` | `1` to expose `/docs` in eval mode |
| `FARMBENCH_LOG_LEVEL` | Operator log level |
| `FARMBENCH_MAX_ACTIVE_RUNS` | Concurrency cap per container |

### 9.4 Operations

- Data volume backup = copy `runs/` and `results/`; runs are self-contained.
- Scaling = more containers, each with its own volume; no shared database.
- Upgrade rule: a run started on engine version X is resumed only by version X (checked at `resume`); cross-version resume is refused.

---

## 10. Quality Gates

| Gate | Tooling | Threshold |
|---|---|---|
| Lint/format | ruff | zero findings |
| Types | mypy strict on `core`, `engine`, `tools`, `persistence` | zero errors |
| Architecture | import-linter contracts (§2 dependency rule) | zero violations |
| Unit | pytest | ≥ 90% line coverage on `engine/`, `core/`, `scoring/` |
| Property | hypothesis: random tool streams against invariants ([12 §6a](12-architecture.md)) | no counterexamples over 1,000 examples per property in CI; nightly 20,000 |
| Metamorphic | per [12 §6a](12-architecture.md) | all pass |
| Golden | `(seed, scripted driver) → state_hash per phase`; fixtures committed | exact match; changes require an explicit `golden-update` commit with changelog entry |
| Replay | run → bundle → replay → identical hash chain | exact |
| API contract | schemathesis against `/openapi.json` | no 5xx, schema conformance |
| Doc drift | tool registry vs 03; openapi export vs committed | zero diffs |
| Economic sanity | scripted drivers across declared internal calibration runs: margin bands, no unbounded arbitrage, no dominant exploit | calibration samples are separate from the single-seed leaderboard; see [11](11-scoring.md) and [13](13-content-catalogs.md) |
| Performance | budgets in §4.7 | within 2× |
| Container | build, run read-only, run one scripted day via HTTP | passes |
| Security | `pip-audit`, `bandit` on `api/` and `harness/`, secret scan | no high findings |

---

## 11. Documentation Requirements for Code

- Every public function/class/module in the packages listed in §6.4 has a Google-style docstring including units for numeric arguments and the plan section it implements (`See plans/04 §5`).
- `pdoc` output built in CI and attached as an artefact; published with the releases.
- `CHANGELOG.md` with sections `engine`, `catalog`, `ruleset`, `api`, `harness`; any change that affects results MUST say whether leaderboard comparability is broken.
- ADRs (`docs/adr/NNNN-title.md`) for decisions that deviate from this spec.

---

## 12. Versioning and Release

| Identifier | Scheme | Changes when |
|---|---|---|
| `ENGINE_VERSION` | SemVer | any code change that can alter results = major/minor; bug fixes that do not alter results = patch |
| `SCHEMA_VERSION` | integer | persistence or bundle format changes |
| `catalog_hash` | SHA-256 | any catalog data change |
| `ruleset_id` | string, e.g. `planned system_standard@3` | coefficient or feature-toggle change |
| `API_VERSION` | `planned system` in path | breaking API change |
| `benchmark_release` | `YYYY.N` | a published (engine, catalog, ruleset, prompt, image) bundle |

A leaderboard row is comparable only within one `benchmark_release`. Release workflow: tag → CI builds image → runs golden, replay and container smoke tests → publishes image digest and `release.json` (all identifiers) → docs build.

---

## 13. Security and Integrity

- Agent isolation: agent token scope, no operator routes, no seed in any agent payload, observation leakage test in CI ([12 §6a](12-architecture.md)).
- Prompt-injection surface: free-text fields the agent writes (KB, notes, report text) are stored and returned verbatim but are never interpreted by the engine; document text in catalogs is static and authored.
- Input limits on every string field (length caps), numeric ranges via Pydantic constraints, no path or file arguments in any tool.
- Secrets only through Docker secrets or env in the harness container; never written to bundles or logs (log redaction filter test).
- Bundle integrity: manifest with SHA-256 per file; optional signature (detached, e.g. minisign) for published results.

---

## 14. Decision Log

| # | Decision | Alternative rejected | Reason |
|---|---|---|---|
| D1 | Counter-based RNG addressed by (stream, day, phase, index) | Stateful Mersenne Twister per stream | Order independence; new systems cannot disturb existing draws |
| D2 | No NumPy in engine | NumPy for vectorised soil/crop math | Cross-platform float determinism; farm size is small |
| D3 | Effects-based mutation | Direct field writes in systems | Auditing, ledger integrity, dry_run, replay diffing |
| D4 | SQLite per run, no ORM | Postgres | Zero ops, portable bundles, single writer |
| D5 | One Uvicorn worker, in-process run registry | Multi-worker with shared store | Single-writer guarantee; scaling via more containers |
| D6 | Integer cents and grams | Decimal | Speed and exact hashing |
| D7 | HTTP between harness and sim in eval mode | In-process calls | Exercises the real contract; mirrors external users |
| D8 | Agent-managed context and memory | No backend context caps or truncation | Context management is part of the challenge; failures are recorded explicitly |
| D9 | Tool docs generated from the registry | Hand-maintained docs | Prevents drift between what agents see and what is documented |

---

*Next: [18-programming-todo-plan.md](18-programming-todo-plan.md) — the ordered programming work breakdown.*
