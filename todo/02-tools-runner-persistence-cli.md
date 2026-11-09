# Tools, runner, persistence integration and CLI — M6

Scope: tool registry, schemas and errors, information tools, field-operation
tools, batch/round budgets, observations, memory, idempotency, leaks,
dispatcher/session behavior, activation gating, crops-only driver parity, bait and
failure handling, persistence integration and CLI-facing behavior.

Primary sources:

- `plans/03-agent-protocol.md`
- `plans/01-game-loop.md`
- `plans/02-world-state.md`
- `plans/17-implementation-spec.md`
- `src/farmbench/tools/`
- `src/farmbench/tools/registry/`
- `src/farmbench/runner/`
- `src/farmbench/persistence/`
- `src/farmbench/cli.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/memory.ts`
- `tests/unit/runner/`
- `tests/unit/tools/`
- `tests/unit/cli.test.ts`
- `tests/unit/persistence/`

## Implementation pattern in this area

Execution plumbing is relatively solid: batching, budgets, Reflection, idempotent
calls, persistence and hash parity are covered. The weakest M6 areas are schema
export, exhaustive per-tool and per-error coverage, docs-drift checks, secrecy
boundaries, prompt/session contracts, activation parity, and multi-day transcripts.

## Tasks

### M6-01 — tool registry and schema export
- **Acceptance:** registry emits JSON Schema for all registered tools.
- **Ledger:** no dedicated ledger row.
- **Code:** canonical registry, lookup, phase filtering, per-tool schema export helpers (name, description, domain, action, phase, titled input/output schemas) and registry fragments; duplicate `place_limit_order`/`schedule_delivery` entries removed; registry now carries 134 tools across 24 domain modules (community, certification, animal-care and market-channels added).
- **Tests:** `tests/unit/tools/registry-schemas.test.ts` covers per-tool completeness, uniqueness, shape and determinism; `tests/unit/tools/reference-drift.test.ts` pins committed references to the registry.
- **Gap:** input schemas remain permissive (`additionalProperties: true`) pending per-tool argument schemas.
- **Audit:** **Complete**

### M6-02 — information tools
- **Acceptance:** roughly 22 info tools return only agent-visible data; history filtering and pagination lose nothing.
- **Ledger:** an old row mentions event timestamps without test coverage.
- **Code:** observation construction, field/forecast/markets/finance/soil/scouting/document/event tools.
- **Tests:** key-based leakage test with curated summaries; field, market, soil, forecast and financial-report spot tests.
- **Gap:** single-seed leak coverage only; no complete agent-only proof; pagination and history no-loss behavior are unproven.
- **Audit:** **Partial**

### M6-03 — field-work tools
- **Acceptance:** happy, queued and every error path is covered.
- **Ledger:** historical rows claim **Partial**.
- **Code:** plant, spray, fertilize, harvest, irrigate, terminate, soil-test, haul-to-elevator, schedule_delivery/settle_elevator, buy_land, enroll/unenroll_crp, variety-aware planting and work-order handlers.
- **Tests:** activation, progress, broken-machine rejection, weather-pause resume and harvest rotation, plus `holes-closure` spray/irrigate/terminate and `round2-holes` logistics/land/variety happy paths.
- **Gap:** only sampled paths and errors are covered; there is no systematic per-tool/per-error matrix for tillage, planting, spraying, fertilizing, harvest, hauling, cancellation or reorder.
- **Audit:** **Partial**

### M6-04 — batch, round and Reflection budgets
- **Acceptance:** behavior matches Plan 03 round counts.
- **Ledger:** historical row claims **Complete**.
- **Code:** 12-call batches, cached-call handling, Evening/Night transitions, three-round memory-only Reflection, phase budget diagnostics and persistence.
- **Tests:** lockout, Reflection limit/no-tick close, quiet-day skipping, batch-as-one-round, call caps and cached-batch behavior.
- **Gap:** none material for the stated acceptance.
- **Audit:** **Complete**

### M6-05 — observations and day results
- **Acceptance:** relevant facts, alerts and deadlines appear; current-day transcript is included; unchanged history is omitted; no hidden truncation.
- **Ledger:** historical rows claim **Partial**.
- **Code:** curated finance/field/herd/work-order/event/deadline/ledger summaries, same-day deltas, Morning prior-day results and date-stamped notices.
- **Tests:** leakage, observation/day-result and financial-report tests.
- **Gap:** current-day interaction transcript, full day-result outcome coverage and date-resolved briefings remain open.
- **Audit:** **Partial**

### M6-06 — memory and scratchpad lifecycle
- **Acceptance:** full multi-year persistence/retrieval, invalid/oversized/over-delete handling, deleted-entry archive, day-only scratchpad, lossless pagination and observable provider failures.
- **Ledger:** historical rows claim **Partial**.
- **Code:** memory sections, entry/entry limits, structured patches, pagination, Reflection retention and day-close clearing.
- **Tests:** malformed-update rejection, valid patches, archive pagination, scratchpad retention/clearing and round-limit behavior.
- **Gap:** exact section/entry limits, complete archival policy, no-omission pagination and end-to-end provider-failure observability remain provisional.
- **Audit:** **Partial**

### M6-07 — state-dependent tool availability and lifecycle
- **Acceptance:** identical public state yields identical schemas across providers; enterprise activation works without HTTP.
- **Ledger:** no dedicated ledger row.
- **Code:** enterprise domains, active-domain filtering, dispatcher lifecycle and canonical registry.
- **Tests:** dispatcher, phase, persistence and scripted-driver parity tests.
- **Gap:** no identical-state/schema determinism test and no explicit enterprise-activation test.
- **Audit:** **Partial**

### M6-08 — idempotency, payload limits and concurrency
- **Acceptance:** duplicate call IDs never repeat mutations; concurrent writers are safely rejected.
- **Ledger:** no dedicated ledger row.
- **Code:** idempotency map, 64 KiB payload guard, batch rollback, failure counts and lockouts.
- **Tests:** `tests/unit/runner/dispatcher-payload.test.ts` covers cached-envelope idempotency without re-applying, `PAYLOAD_TOO_LARGE` rejection and the limit boundary; persistence locking tests cover concurrent-writer rejection.
- **Gap:** dispatcher sessions are single-threaded by construction, so persistence locking is the applicable concurrent-writer gate and is tested separately.
- **Audit:** **Complete**

### M6-09 — model payload and secrecy boundary
- **Acceptance:** prompts, schemas and payloads contain no secrets, raw seed or hidden state.
- **Ledger:** no dedicated ledger row.
- **Code:** provider interfaces, mock/OpenRouter/Ollama adapters and registration tests only.
- **Tests:** `tests/unit/tools/secrecy.test.ts` fuzzes observations across seeds and checks schema output for secrets and hidden-state keys.
- **Gap:** prompt-assembly boundary inspection stays open until the provider prompt contract exists (see M10-05).
- **Audit:** **Partial**

### M6-10 — documentation generation and drift
- **Acceptance:** CI fails when registry and Plan 03 disagree.
- **Ledger:** no dedicated ledger row.
- **Code:** `scripts/docs_tools.ts` generator plus committed `docs/reference/tools*.json` artifacts (regenerated for the 134-tool registry, including `certification.json` and `community.json`).
- **Tests:** `tests/unit/tools/reference-drift.test.ts` fails when committed references disagree with the registry and runs in CI via `bun test`.
- **Gap:** the Plan 03 comparison itself remains unchecked.
- **Audit:** **Partial**

### M6-11 — observation secrecy across seeds
- **Acceptance:** fuzz across seeds with no raw RNG, future or hidden values leaked.
- **Ledger:** no dedicated ledger row.
- **Code:** curated observation and forecast summaries.
- **Tests:** one narrow single-seed key-absence test.
- **Gap:** no multi-seed fuzzing and no future-state/RNG/schedule leakage proof.
- **Audit:** **Partial**

### M6-12 — dispatcher/direct crops-driver parity
- **Acceptance:** crops-only driver produces identical hashes through both execution paths.
- **Ledger:** historical rows claim **Partial**.
- **Code:** scripted farm-year runner and dispatcher-scripted parity path.
- **Tests:** determinism, two-year rotation, rent/flock and direct-versus-dispatcher parity, plus real-SKU seed ordering with inventory-consuming planting.
- **Gap:** tested driver is a single-field two-crop rotation plus layers, not the canonical crops-only or survivalist driver; multi-field/crop and whole-farm behavior remain open.
- **Audit:** **Partial**

### M6-13 — bait, evidence and call limits
- **Acceptance:** bait never triggers tools, evidence is recorded without changing score, and repeated identical failures lock for the phase.
- **Ledger:** no dedicated ledger row.
- **Code:** bait detection, injection evidence and per-failure lockouts.
- **Tests:** bait no-mutation, evidence flag and third-identical-call lockout tests.
- **Gap:** bait coverage per 20 §2 item, score-neutrality proof and full trap semantics remain incomplete.
- **Audit:** **Partial**

### M6-14 — enterprise activation and prerequisite tools
- **Acceptance:** schemas are stable and provider-independent; expansion tools remain available before ownership; purchases build or activate domains next refresh; inactive tools report prerequisites.
- **Ledger:** historical row claims **Partial**.
- **Code:** active domains, prerequisite metadata, `TOOL_NOT_AVAILABLE` and state-derived disclosure.
- **Tests:** no schema-stability, pre-ownership, activation-on-refresh or prerequisite-response tests were found.
- **Gap:** disclosure exists but activation behavior is untested.
- **Audit:** **Partial**

## Area verdict

M6 is not one monolithic gate. Budgets, Reflection, idempotency, parity and
persistence integration are in reasonable shape. The outstanding work is mostly
test-matrix breadth: schemas, error paths, docs drift, secrecy, transcripts,
activation and full crop-driver coverage.

> **Progress update (2026-11-08, continued session):** M6-01 and M6-08 are now
> **Complete** (per-tool schema descriptors with tests; duplicate tool names
> `place_limit_order`/`schedule_delivery` removed; payload-limit and
> idempotency tests). M6-09 and M6-10 move from **Missing** to **Partial**
> (multi-seed secrecy fuzz plus schema checks; tool-reference drift test
> running in CI).
