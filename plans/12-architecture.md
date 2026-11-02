# 12 — Technical Architecture

**Scope of this doc:** how the system is built and deployed — module structure, data flow, storage, API surface, determinism plumbing, checkpoint/replay, and the evaluation harness. Python-first (decision from prior discussion: FastAPI + Pydantic + SQLite + Docker). **Structure only — no code in the plans stage.**

**Companion docs:** [17-implementation-spec.md](17-implementation-spec.md) develops implementation details (repository and runtime file layout, effects-based state engine, numeric conventions, counter-based RNG, API contract, generated documentation, Docker, and CI gates). Keep the architecture and implementation specs aligned when either changes. [18-programming-todo-plan.md](18-programming-todo-plan.md) is the ordered work breakdown; update it alongside requirements it implements.

---

## 1. Stack (locked)

| Layer | Choice | Why |
|---|---|---|
| Language | Latest stable Python when implementation begins (see 17 §1) | AI-eval ecosystem (Inspect, promptfoo, agent harnesses are Python-first) |
| API | FastAPI + Uvicorn | Async endpoints, OpenAPI schema export for free (auto-generates client docs) |
| Validation | Pydantic v2 | Tool request/response schemas; strict enums for IDs; error objects |
| Storage | SQLite (stdlib `sqlite3`) | Per-run file DB; zero ops; easy export/analysis; WAL mode |
| Numerics | stdlib `math` + in-repo counter-based RNG (17 §4.4); no NumPy in `engine/` | Cross-platform float determinism; NumPy allowed in harness/analysis only |
| Packaging | Docker (single image) | Identical env for every evaluation run anywhere |
| Harness glue | `farmbench` Python package (SDK) | Researchers `pip install` or run REST against container |
| Site (leaderboard) | Separate (Next.js/whatever — like FoodTruck's) | Consumes JSON result artifacts; not part of sim container |

---

## 2. Package Layout (proposed conceptual sketch; coordinate details with 17 §2)

```
farmbench/
├── pyproject.toml
├── farmbench/
│   ├── engine/                 # pure simulation core (no network, no LLM)
│   │   ├── clock.py            # day/phase/tick progression, seasonal math
│   │   ├── state.py            # FarmState model (02-world-state) + invariants
│   │   ├── rng.py              # seeded stream manager (10 §1)
│   │   ├── systems/
│   │   │   ├── weather.py      # generator + forecast (10)
│   │   │   ├── agronomy.py     # GDD, soil, pests, daily quality integral, yield (04)
│   │   │   ├── workorders.py   # pass-distance physics, trafficability, pausing (04 §5, 09 §2)
│   │   │   ├── livestock.py    # herds, health, breeding, per-tick feed draw (05)
│   │   │   ├── apiary.py       # bees, pollination contracts, honey (06)
│   │   │   ├── markets.py      # prices, futures, storage, contractor scarcity (07, 09 §2)
│   │   │   ├── finance.py      # cash, loans, insurance, grants, bankruptcy (08)
│   │   │   ├── labor.py        # workers, dispatch, fatigue, hours/overtime (09)
│   │   │   ├── machinery.py    # wear (distance-based), breakdowns, fuel, tanks/implements (09)
│   │   │   ├── actions.py      # phase action budget, task queue, capacity reservations (01)
│   │   │   └── events.py       # event rolls (any tick), staging, ledger, compounds (10)
│   │   └── resolver.py         # tick orchestrator: runs after EVERY phase end (01)
│   ├── tools/                  # action layer
│   │   ├── schemas.py          # Pydantic models for all ~100 tools (03)
│   │   ├── registry.py         # tool name → handler, phase availability, error codes
│   │   └── handlers/           # one module per domain (thin: validate → intent → engine)
│   ├── observe/                # briefing + delta + day-results builders (03 §3)
│   ├── memory/                 # Knowledge Base: scratchpad, KV, 30d detail + monthly P&L (03 §6)
│   ├── scoring/                # farm net worth, bankruptcy and result reporting (11)
│   ├── persistence/            # SQLite schemas, checkpoints, day logs, replay
│   ├── api/                    # FastAPI routes (§4)
│   ├── lifecycletests/         # rule-based drivers for engine validation only — NOT leaderboard (14)
│   └── cli.py                  # run, replay, score, golden-test commands
├── prompts/
│   ├── system_prompt.md        # template (published)
│   └── briefing_templates/     # per-phase JSON templates
├── catalogs/                   # data-driven content (13) as versioned JSON/YAML
│   ├── crops.json  livestock.json  equipment.json  parcels.json
│   ├── inputs.json  products.json  markets.json  calendar.json (daylight/hours)
│   ├── programs.json  documents/  suppliers.json  events.json
├── harness/                    # evaluation runner (repeated runs, provider adapters)
├── tests/
│   ├── golden/                 # seed → expected checkpoint hashes
│   └── ...
└── docker/Dockerfile
```

**Key separation:** `engine/` is a **pure deterministic function** of `(state, intents, seed_streams)` — no I/O, no wall clock (`clock.py` reads sim time only). This makes golden tests, replay, and property checks trivial.

---

## 3. Execution Flow (one phase)

```
harness/agent ──(tool calls JSON)──► FastAPI /tools/invoke
    │                                   │ Pydantic validate (schema)
    │                                   │ phase/ID/invariant check
    │                                   │ capacity + compatibility check
    │                                   ▼
    │                    intent reserved (ok) or queued/rejected
    │                                   │
    │◄──(response: ok/queued/error)──────┤  (mutations visible to later calls in same batch)
    │                                   │
    ... rounds ...                      │
agent calls end_phase ─────────────────►│
                                        ▼
                              resolver.run_tick()         ← deterministic, draws from streams
                                        │
                                        ▼
                              state v(N+1) → SQLite checkpoint + day_log rows
                                        │
                                        ▼
                              observe.build_phase_delta(...) → next observation
```

The tick runs after **every** phase end (Morning, Afternoon, Evening) and at Night (triggered by `end_day`) — same code path, no agent at Night. The resolver's step order is frozen in [24 §2.2](24-canonical-spec.md) and must match 01 §Resolution and 17 §4.3: clock/weather → events → scheduler → agronomy → livestock (incl. dairy) → apiary → machinery → labor → markets → finance → scoring → observation.

---

## 4. API Surface (FastAPI)

| Route | Purpose |
|---|---|
| `POST /run` | Create run: `{config_id, seed?, harness_id, mode}` → run_id (agent-visible observation policy is separate from operator metadata) |
| `GET /run/{id}/session` | Current day-session payload: system prompt ref, KB, briefing |
| `POST /run/{id}/tools` | Invoke tool (batch of calls) → responses |
| `POST /run/{id}/phase` | `end_phase` / `end_day` control |
| `GET /run/{id}/state` | Full state (auditors/human UI only — never called by agent in eval) |
| `POST /run/{id}/score` | Compute final metrics (on completion) |
| `GET /run/{id}/artifacts` | Export: day logs, checkpoints, transcript, metadata (replay bundle) |
| `POST /replay` | Re-execute a bundle day-by-day; verify checkpoint hash chain |

**Play harness** (human/web) hits the same routes with session-cookie auth — same tools, same rules.

**Evaluation harness** wraps: provider adapter (native tool-calling or JSON protocol) → session loop → artifact upload. Supports: Anthropic/OpenAI-compatible/any OpenRouter model. Rule-based lifecycle drivers (14) run through the same engine entry points for engine validation only — they never appear as leaderboard rows.

---

## 5. Storage Schema (SQLite per run)

**Tables (logical design):**

| Table | Rows |
|---|---|
| `run_meta` | run_id, config_id, engine_version, private season-seed reference/commitment, harness/model id, started/ended, status (completed/bankrupt/agent_failure/provider_failure/harness_error) |
| `checkpoint` | (year, day, phase) → full state JSON blob + **state_hash** — written every phase resolution (1,460 checkpoints per crop year; blobs are small — tens of KB) |
| `day_log` | (day, phase, seq) → tool calls, responses, mutations summary (this is the replay transcript) |
| `ledger` | (day, seq) → money movements (source of financial reports) |
| `events` | Event ledger rows (onset, reveal and response timestamps for replay/reporting) |
| `tasks` | Phase task queue, capacity reservations, queue/start/complete/cancel timestamps |
| `lab_results` | Soil/forage/grain samples awaiting or returning results |
| `agent_memory` | Day-indexed KB snapshots (auto-records + optional full scratchpad/KV archive) |
| `metrics_daily` | NAV, cash, herd/field aggregates per day (charts) |
| `transcript` | Full LLM conversation archive (outside SQLite as JSONL — see §7) |

State hash chain (`hash(prev_hash, state)`) gives bit-for-bit replay verification.

---

## 6. Determinism Plumbing (checklist)

- [ ] Single source of time: `clock.py`; **no** `datetime.now()` in engine paths.
- [ ] `random.Random(stream)` instances only from `rng.py`; no module-level `random` use.
- [ ] Float math: stable operation order in tick resolvers (documented step order: 01 §Resolution); avoid `set` iteration over unordered types for anything seeded (sort keys explicitly).
- [ ] Serialization: canonical JSON (sorted keys) for hashing.
- [ ] Golden tests: fixed development seeds → expected hashes at selected checkpoints, including at least one multi-year boundary; any unexplained drift fails CI.
- [ ] Provider harness is *outside* the determinism boundary: LLM nondeterminism affects *intents only*; the world's response to identical `(state, intent)` sequences is fixed.
- [ ] **Action queue ordering is deterministic:** priority, then submission sequence, then stable ID; never dict/set iteration order.
- [ ] **Canonical units:** one internal unit per dimension; conversion at the observation/schema boundary; money rounded to cents; quantities rounded consistently.
- [ ] **Idempotency:** every mutating call carries a request key; retries are no-ops, not double orders.
- [ ] **Schema/version:** catalog and state schemas carry versions and a `ruleset_id`; migrations are explicit and replay-tested. Forward-compatibility fields from 16 §13 are present in the schema from day one.
- [ ] **Recurring calendar:** each crop year has 365 days with no Feb 29; year-indexed date ↔ weekday ↔ daylight tables are static data, not `datetime` arithmetic.
- [ ] **Money as integer cents** (or fixed-point decimal) everywhere in the ledger; no float accumulation across 1,460 ticks. Quantities use documented fixed precision.
- [ ] **Dry-run parity:** `dry_run` shares the validator and estimator code path with real calls (no divergent cost logic) and never touches RNG streams.
- [ ] **No hidden future leakage:** observation builders strip `seed`, future weather/price paths, event schedule and unrevealed state.

---

## 6a. Test Strategy (beyond golden hashes)

| Test class | What it catches |
|---|---|
| **Metamorphic** | More rain must not increase drought stress; later harvest must not raise yield; less feed must not raise milk; extra N must not make N stress negative |
| **Invariant fuzzing** | Random tool streams must never produce negative inventory, double-bound machines, NaN/negative yield, capacity oversubscription or time reversal |
| **Action completeness** | Every checklist operation in 14 §6 resolves to at least one tool and one mechanic |
| **Economic sanity** | Gross margins, return per machine-hour and input costs sit in plausible Iowa bands; no negative-cost inputs or unbounded arbitrage |
| **Capacity/queue** | Over-budget tasks queue, never execute free; cancelled/reordered tasks release reservations exactly once |
| **Observation leakage** | No seed, future weather/price path, hidden event schedule or unrevealed state appears in agent-visible payloads |
| **Replay** | Same transcript + seed reproduces the same state hash at every phase |

**Telemetry (operator-side, never agent-visible):** tool usage and error codes, queue depth, capacity utilisation, work-order pause reasons, event response latency, token/context use, and per-subsystem contribution to NAV. This is the raw material for balance passes and case-study write-ups.

---

## 7. Artifacts & Replay (audit trail — methodology promise)

Per run, exported bundle (`run-{id}.zip`):

```
meta.json            config_id, engine_version, model/harness, token & cost usage
session/             system prompt, per-day briefings, tool calls & results (JSONL transcript)
state/               checkpoints (phase-granular) + hash chain
ledger.csv           full money log
events.csv           event ledger
metrics.json         final score card (11)
kb/                  daily Knowledge Base snapshots
```

Replay tool: feed transcript intents into a fresh engine with same seed → assert identical state hashes at every phase (proves published result integrity).

---

## 8. Docker Blueprint

```
+-----------------------------------------------------+
| Docker image: farmbench:1.0                         |
|  Latest stable Python · uvicorn · farmbench package |
|  + FastAPI (sim + play + harness endpoints)          |
|  + engine (pure core)                               |
|  + SQLite (per-run file under /data/runs/{id})      |
|  + catalogs (read-only JSON)                        |
+-----------------------------------------------------+
   ↑ REST/JSON                         → /data volume (artifacts)
   |
 evaluation host (harness process — may run outside container)
```

- One container = one **run** (or run pool API managing several run dirs).
- `docker run -e FARMBENCH_SEED_MODE=random|fixed ...` — controls seed selection; agent observations never expose raw RNG state or unrevealed future values.
- Image digest recorded in `run_meta` → exact build identity for result reproduction.

---

## 9. Engine Non-Goals

- No websockets/streaming (request/response is enough; phases are discrete).
- No multi-process state (single-writer per run file).
- No plugin marketplace (catalogs are data files, not runtime-loaded user code).
- No in-engine LLM calls (the *scoring* uses only arithmetic; document "AI-generated custom recipes" analog is unnecessary here).

---

## 10. Implementation Order

Superseded by [18-programming-todo-plan.md](18-programming-todo-plan.md) (milestones M0–M13 with tasks, dependencies and acceptance tests). The sequencing principle is unchanged: scheduling substrate first, then weather → agronomy → markets (crops-only vertical slice), then tools/API, then machinery/labour/finance, then livestock/bees/events, then scoring/replay/balance, then harness and UI.

1. `state` + `clock` + `rng` + persistence + golden seed harness (skeleton).
2. **Action budget + task queue + capacity reservations** (the scheduling substrate everything else uses).
3. Weather (incl. daylight/snow/frozen) → agronomy (daily quality integral) → markets (core loop usable: plant, grow, harvest, sell).
4. Work-order physics (pass-distance, trafficability, grain tank/unload) → tools + observe + API (agent can play a crops-only farm).
5. Labor/machinery (distance-based wear, hours/overtime, equipment acquisition, refuel, transport) + finance (full constraint set).
6. Livestock (per-tick feed/water/manure/marketing) → bees → events catalog fill-out.
7. Scoring + replay + lifecycle-test drivers (14) → harness → comparative evaluation.
8. Play UI + public methodology page.

---

*Next: [13-content-catalogs.md](13-content-catalogs.md) — the provisional data catalogs.*
