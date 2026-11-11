# 12 — Technical Architecture

**Scope of this doc:** how the system is built and run locally — module structure, data flow, persistence, CLI, provider adapters, simulation testing, run archives, and benchmark orchestration. FarmBench is a Bun/TypeScript CLI application: it runs the simulation in-process and calls model providers itself. It is not a Docker-hosted FastAPI service. **Structure only; implementation proceeds incrementally against this design.**

**Companion docs:** [17-implementation-spec.md](17-implementation-spec.md) develops implementation details (repository and runtime file layout, effects-based state engine, numeric conventions, counter-based RNG, CLI/provider contract, generated documentation, and CI gates). Keep the architecture and implementation specs aligned when either changes. [18-programming-todo-plan.md](18-programming-todo-plan.md) is the ordered work breakdown; update it alongside requirements it implements.

---

## 1. Stack (locked)

| Layer              | Choice                                                                                                                      | Why                                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Runtime/language   | Bun runtime with strict TypeScript; pin Bun and TypeScript versions (17 §1)                                                 | One runtime for the CLI and simulation; static types plus runtime validation                                 |
| User interface     | Bun CLI (`farmbench`)                                                                                                       | Runs scenarios, calls models, dispatches tools in-process, and exports results; no FarmBench HTTP server     |
| Provider access    | `@openrouter/sdk` + `ollama` package                                                                                        | Provider-neutral tool-call loop; explicit adapters normalize provider differences                            |
| Validation         | `@sinclair/typebox` schemas with `ajv` runtime validation                                                                   | Types and JSON Schemas come from one definition; strict objects, enums and structured errors                 |
| Storage            | SQLite via Bun's `bun:sqlite` API                                                                                           | Per-run file DB; no database service or ORM; WAL mode                                                        |
| Numerics           | TypeScript `number` for binary64 state values, safe-integer/fixed-point conventions and in-repo counter-based RNG (17 §4.4) | Stable, testable simulation within the recorded runtime; cross-CPU bit-identical replay is not a requirement |
| Packaging          | Bun project with `package.json` and committed `bun.lock`                                                                    | Reproducible installs; Docker is not required for use or evaluation                                          |
| Local inference    | Ollama server on the operator's machine                                                                                     | Local models avoid hosted API cost; tool calling is preflight-checked and model/runtime metadata is recorded |
| Site (leaderboard) | Separate (Next.js/whatever — like FoodTruck's)                                                                              | Consumes JSON result artifacts; not part of the CLI                                                          |

---

## 2. Package Layout (proposed conceptual sketch; coordinate details with 17 §2)

> `realism_v1` additions (see 27): `engine/field-zones.ts`, `engine/crop-zones.ts`, `engine/spatial/{grid,layers,kernels,coverage,io,weather-field,parallel/*}`, `engine/spatial-nutrients-spray-health.ts`, `engine/livestock-cohorts.ts`, `engine/livestock-detail-tick.ts`, `engine/scheduler/zone-commit.ts`, `engine/state/realism-contracts.ts`, `engine/state/advanced-systems-state.ts` (run-config), `tools/registry-work-order-zones.ts`, bench harnesses under `scripts/bench/`.

```
farmbench/
├── package.json
├── bun.lock
├── tsconfig.json
├── src/farmbench/
│   ├── engine/                 # pure simulation core (no network, no LLM)
│   │   ├── clock.ts            # day/phase/tick progression, seasonal math
│   │   ├── state.ts            # FarmState model (02-world-state) + invariants
│   │   ├── rng.ts              # seeded stream manager (10 §1)
│   │   ├── systems/
│   │   │   ├── weather.ts      # generator + forecast (10)
│   │   │   ├── agronomy.ts     # GDD, soil, pests, daily quality integral, yield (04)
│   │   │   ├── workorders.ts   # pass-distance physics, trafficability, pausing (04 §5, 09 §2)
│   │   │   ├── livestock.ts    # herds, health, breeding, per-tick feed draw (05)
│   │   │   ├── apiary.ts       # bees, pollination contracts, honey (06)
│   │   │   ├── markets.ts      # prices, futures, storage, contractor scarcity (07, 09 §2)
│   │   │   ├── finance.ts      # cash, loans, insurance, grants, bankruptcy (08)
│   │   │   ├── labor.ts        # workers, dispatch, fatigue, hours/overtime (09)
│   │   │   ├── machinery.ts    # wear (distance-based), breakdowns, fuel, tanks/implements (09)
│   │   │   ├── actions.ts      # phase action budget, task queue, capacity reservations (01)
│   │   │   └── events.ts       # event rolls (any tick), staging, ledger, compounds (10)
│   │   └── resolver.ts         # tick orchestrator: runs after EVERY phase end (01)
│   ├── tools/                  # action layer
│   │   ├── schemas.ts          # TypeBox/JSON Schema definitions for all tools (03)
│   │   ├── registry.ts         # tool name → handler, phase availability, error codes
│   │   └── handlers/           # one module per domain (thin: validate → intent → engine)
│   ├── observe/                # briefing + delta + day-results builders (03 §3)
│   ├── memory/                 # memory state + archive, within-day scratchpad, 30d detail + monthly P&L (03 §6)
│   ├── scoring/                # farm net worth, bankruptcy and result reporting (11)
│   ├── persistence/            # SQLite schemas, state snapshots, day logs, run archives
│   ├── providers/              # OpenRouter, Ollama, scripted adapters and normalized tool calls
│   ├── runner/                 # inference loop, phase control, season orchestration and results
│   ├── lifecycletests/         # rule-based drivers for engine validation only — NOT leaderboard (14)
│   └── cli.ts                  # run, models, replay, score, golden-test commands
├── prompts/
│   ├── system_prompt.md        # template (published)
│   └── briefing_templates/     # per-phase JSON templates
├── catalogs/                   # data-driven content (13) as versioned JSON/YAML
│   ├── crops/                   # one {crop_id}.json file per crop
│   ├── animals/                 # one {animal_type}.json file per production type
│   ├── equipment.json  parcels.json
│   ├── inputs.json  markets.json  calendar.json (daylight/hours)
│   ├── products/                # manifest.json + one {category}.json per category
│   ├── programs.json  documents/  suppliers.json  events.json
├── tests/
│   ├── golden/                 # seed → expected checkpoint hashes
│   └── ...
└── docs/
```

**Key separation:** `engine/` is a **pure deterministic function** of `(state, intents, seed_streams)` — no I/O, no host clock (`clock.ts` reads simulation time only). This supports golden tests and property checks on the recorded Bun runtime. It does not imply cross-CPU replay equivalence; run archives are the analysis evidence.

---

## 3. Execution Flow (one phase)

```
CLI runner ──(prompt + tool schemas)──► OpenRouter or local Ollama
    ▲                                      │
    │                                      │ assistant text / tool calls
    │                                      ▼
    ├── tool results ◄── tool dispatcher ──┘
    │                      │ Ajv runtime validation
    │                      │ phase/ID/invariant checks
    │                      │ capacity + compatibility checks
    │                      ▼
    │             intent reserved (ok) or queued/rejected
    │
    ├── model calls `end_phase` ──► resolver.run_tick() (deterministic)
    │                                  │
    │                                  ▼
    └── next observation ◄── state snapshot + day log in SQLite
```

The tick runs after **every** phase end (Morning, Afternoon, Evening) and at Night (triggered by `end_day`) — same code path, no agent at Night. The resolver's step order is frozen in [24 §2.2](24-canonical-spec.md) and must match 01 §Resolution and 17 §4.3: clock/weather → events → scheduler → agronomy → livestock (incl. dairy) → apiary → machinery → labor → markets → finance → scoring → observation.

---

## 4. CLI and Provider Interface

The CLI is the operator interface and evaluator. It owns run creation, seed assignment, inference requests, tool dispatch, context-window preflight, persistence, interruption detection, and report generation. The simulation engine and registered tools run in the same process; a model cannot directly access files, shell commands, credentials, or arbitrary network calls.

| Command                                                        | Purpose                                                                                                                                                    |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `farmbench models openrouter`                                  | Query and filter OpenRouter's model catalog; show tool-calling availability, advertised context window and model/provider metadata                         |
| `farmbench models ollama`                                      | List locally available Ollama models, show known model/effective context settings and run a tool-calling compatibility preflight                           |
| `farmbench run --provider openrouter --model <provider/model>` | Run declared seeds using `OPENROUTER_API_KEY` from the environment                                                                                         |
| `farmbench run --provider ollama --model <local-tag>`          | Run against the local Ollama endpoint; no hosted inference credential                                                                                      |
| `farmbench replay <run>`                                       | Display/export the chronological recorded run transcript and state snapshots; does not call a model or re-execute the simulation                           |
| `farmbench report <run-or-model>`                              | Reconcile incomplete attempts from durable request records, then analyze saved run records and produce per-run scores or model-level statistical summaries |

OpenRouter and Ollama adapters normalize tool-call requests/results to the same internal types. OpenRouter model discovery uses its model catalog; only models supporting the required tool interface are eligible for the standard leaderboard. Ollama's OpenAI-compatible local chat endpoint is the initial local runtime. Since tool and context-window support depend on the selected model and runtime version, the CLI preflights both. It records advertised context size and the effective Ollama context setting when available; unavailable values are marked unknown rather than guessed. The runner sends the complete constructed context without silent truncation, and a known over-limit request or provider rejection is recorded as a context failure. Unsloth-exported models can be used when exported to a format supported by Ollama; a separate Unsloth serving adapter is out of the initial scope. Model IDs, provider, runtime/version, local hardware, quantization where known, sampling settings, context/output limits, usage, latency, and errors are recorded. Different model quantizations or provider configurations are distinct evaluation entries. Provider-specific JSON-only fallback, if offered, is a separately labelled evaluation mode and is not mixed into standard tool-calling rankings.

Credentials are read from environment variables or an OS-supported secret store, never from command-line arguments, prompts, source files, or run bundles. OpenRouter use requires an API key, not browser login credentials. Ollama uses the local server and does not require OpenRouter credentials.

Rule-based lifecycle drivers (14) call the same engine and tool dispatcher without a model provider; they are for validation only and never appear as leaderboard rows.

---

## 5. Storage Schema (SQLite per run)

**Tables (logical design):**

| Table            | Rows                                                                                                                                                                                                                                            |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `run_meta`       | run_id, config_id, engine_version, private season-seed reference/commitment, runner/provider/model id, discovered/effective context window, started/ended, status (completed/bankrupt/agent_failure/provider_failure/interrupted/harness_error) |
| `state_snapshot` | (year, day, phase) → full state JSON blob + integrity digest — written every phase resolution for scoring and analysis, not for resuming or re-executing the run                                                                                |
| `day_log`        | (day, phase, seq) → tool calls, responses, mutations summary (the chronological run record)                                                                                                                                                     |
| `ledger`         | (day, seq) → money movements (source of financial reports)                                                                                                                                                                                      |
| `events`         | Event ledger rows (onset, reveal and response timestamps for reporting)                                                                                                                                                                         |
| `tasks`          | Phase task queue, capacity reservations, queue/start/complete/cancel timestamps                                                                                                                                                                 |
| `lab_results`    | Soil/forage/grain samples awaiting or returning results                                                                                                                                                                                         |
| `agent_memory`   | Day-indexed snapshots of the memory state (+ archive), auto-records, and the day's scratchpad (diagnostics only)                                                                                                                                |
| `metrics_daily`  | NAV, cash, herd/field aggregates per day (charts) — plus `realism_v1` zone/lot/head detail lines (see 27 §10)                                                                                                                                     |

> `realism_v1` persists `Field.zones[]/gridRef/zoneSoils/zoneSpray`, `Herd.cohorts[]/individuals[]`, and `runConfig{rulesetId, spatial, livestock}` alongside the tables above; grid SoA rasters snapshot via chunk deltas.
| `transcript`     | Full LLM conversation archive (outside SQLite as JSONL — see §7)                                                                                                                                                                                |

Each run archive has a manifest with per-file checksums for integrity verification. These checksums verify the saved evidence; they do not promise bit-for-bit re-execution across CPUs.

---

## 6. Determinism Plumbing (checklist)

- [ ] Single source of time: `clock.ts`; **no** `Date.now()` or `new Date()` for simulation time in engine paths.
- [ ] Counter-based seeded RNG only through `rng.ts`; never use `Math.random()` or hidden runtime randomness in simulation paths.
- [ ] Numeric math: document stable operation order in tick resolvers (01 §Resolution); use safe integers for fixed-point quantities and reject overflow; reject non-finite values and normalize negative zero in canonical state. Sort IDs explicitly rather than relying on `Map`/`Set` or object iteration for seeded outcomes. Record Bun/runtime/platform; cross-CPU bit-identical replay is not a requirement.
- [ ] Serialization: canonical JSON (sorted keys) for hashing.
- [ ] Golden tests: fixed development seeds → expected hashes at selected checkpoints, including at least one multi-year boundary; any unexplained drift fails CI.
- [ ] Provider harness is _outside_ the determinism boundary: LLM nondeterminism affects _intents only_; the world's response to identical `(state, intent)` sequences is fixed.
- [ ] **Action queue ordering is deterministic:** priority, then submission sequence, then stable ID; never rely on `Map`, `Set`, or object iteration order.
- [ ] **Canonical units:** one internal unit per dimension; conversion at the observation/schema boundary; money rounded to cents; quantities rounded consistently.
- [ ] **Idempotency:** every mutating call carries a stable call ID; duplicate dispatch is a no-op, not a double order.
- [ ] **Schema/version:** catalog and state schemas carry versions and a `ruleset_id`; migrations are explicit and fixture-tested. Forward-compatibility fields from 16 §13 are present in the schema from day one.
- [ ] **Recurring calendar:** each crop year has 365 days with no Feb 29; year-indexed date ↔ weekday ↔ daylight tables are static data, not host `Date` arithmetic.
- [ ] **Money as integer cents** (or fixed-point decimal) everywhere in the ledger; no float accumulation across 1,460 ticks. Quantities use documented fixed precision.
- [ ] **Dry-run parity:** `dry_run` shares the validator and estimator code path with real calls (no divergent cost logic) and never touches RNG streams.
- [ ] **No hidden future leakage:** observation builders strip `seed`, future weather/price paths, event schedule and unrevealed state.

---

## 6a. Test Strategy (beyond golden hashes)

| Test class              | What it catches                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Metamorphic**         | More rain must not increase drought stress; later harvest must not raise yield; less feed must not raise milk; extra N must not make N stress negative |
| **Invariant fuzzing**   | Random tool streams must never produce negative inventory, double-bound machines, NaN/negative yield, capacity oversubscription or time reversal       |
| **Action completeness** | Every checklist operation in 14 §6 resolves to at least one tool and one mechanic                                                                      |
| **Economic sanity**     | Gross margins, return per machine-hour and input costs sit in plausible Iowa bands; no negative-cost inputs or unbounded arbitrage                     |
| **Capacity/queue**      | Over-budget tasks queue, never execute free; cancelled/reordered tasks release reservations exactly once                                               |
| **Observation leakage** | No seed, future weather/price path, hidden event schedule or unrevealed state appears in agent-visible payloads                                        |
| **Run archive**         | Every provider request, response, tool call/result, phase snapshot and score has a complete, ordered record; archive checksums detect altered files    |

**Telemetry (operator-side, never agent-visible):** tool usage and error codes, queue depth, capacity utilisation, work-order pause reasons, event response latency, token/context use, and per-subsystem contribution to NAV. This is the raw material for balance passes and case-study write-ups.

---

## 7. Run Archives (audit trail — methodology promise)

Per run, exported bundle (`run-{id}.tar.gz`):

```
meta.json            config_id, engine_version, provider/model, context window, token & cost usage
session/             system prompt, per-day briefings, provider requests/responses, tool calls & results (JSONL transcript)
state/               phase-granular snapshots for reporting and stop-point scoring
ledger.csv           full money log
events.csv           event ledger
metrics.json         final score card (11)
memory/              daily memory-state, archive and scratchpad snapshots
```

`farmbench replay` displays or exports the saved chronological records only. It never re-calls a model or re-runs the simulation. `farmbench report` derives scores and statistical summaries from the saved evidence; manifest checksums verify archive integrity.

---

## 8. Local CLI Runtime

```
Terminal: farmbench run --provider openrouter --model vendor/model-id
    ├── provider adapter ──HTTPS──► OpenRouter API
    ├── engine + tool dispatcher (in-process)
    ├── SQLite run DB + JSONL transcript + run archive (model-specific local data dir)
    └── optional local adapter ──HTTP──► Ollama at localhost:11434
```

- A `farmbench` process can run one run or a bounded season batch; each model/provider has a directory containing a separate, uniquely identified folder and SQLite file for every run.
- The engine never makes network calls. Only the provider adapter communicates with OpenRouter or the explicitly configured local Ollama endpoint.
- OpenRouter credentials are injected through `OPENROUTER_API_KEY`; secrets are excluded from logs and artifacts.
- A run records the source revision/build identity, dependency lock hash, provider/model/runtime identity, prompt/catalog/rules hashes, seed commitment, and sampling settings instead of a Docker image digest.

---

## 9. Engine Non-Goals

- No network-facing FarmBench API server or remote multi-user service in the initial release.
- No engine-initiated LLM calls; inference belongs exclusively to the runner/provider adapters.
- No multi-process writes to one run file (one writer process per run).
- No plugin marketplace (catalogs are data files, not runtime-loaded user code).
- No in-engine LLM calls (the _scoring_ uses only arithmetic; document "AI-generated custom recipes" analog is unnecessary here).

---

## 10. Implementation Order

Superseded by [18-programming-todo-plan.md](18-programming-todo-plan.md) (milestones M0–M13 with tasks, dependencies and acceptance tests). The sequencing principle is unchanged: scheduling substrate first, then weather → agronomy → markets (crops-only vertical slice), then tools/API, then machinery/labour/finance, then livestock/bees/events, then scoring/run archives/balance, then harness and UI.

1. `state` + `clock` + `rng` + persistence + golden seed harness (skeleton).
2. **Action budget + task queue + capacity reservations** (the scheduling substrate everything else uses).
3. Weather (incl. daylight/snow/frozen) → agronomy (daily quality integral) → markets (core loop usable: plant, grow, harvest, sell).
4. Work-order physics (pass-distance, trafficability, grain tank/unload) → tools + observe + in-process runner (a scripted agent can play a crops-only farm).
5. Labor/machinery (distance-based wear, hours/overtime, equipment acquisition, refuel, transport) + finance (full constraint set).
6. Livestock (per-tick feed/water/manure/marketing) → bees → events catalog fill-out.
7. Scoring + run archives + lifecycle-test drivers (14) → provider adapters and CLI evaluator → comparative evaluation.
8. Public methodology and leaderboard artifacts; a separate play UI is optional.

---

_Next: [13-content-catalogs.md](13-content-catalogs.md) — the provisional data catalogs._
