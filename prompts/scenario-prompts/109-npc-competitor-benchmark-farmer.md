# Prompt: The NPC-competitor benchmark farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent runs a season while scripted NPC competitors consume shared elevator slots and contractor capacity, and tries to beat their published NAV and standing**. No existing persona tests shared-arena contention as a strategy.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/events-markets.md#Supply shocks and competitors` — arena and shared capacity.
- `lat.md/scoring.md` — relative NAV reporting and the official board boundary.
- `lat.md/marketing-channels.md#Elevator and freight` — slots competitors can occupy.
- `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance` — arena advancement.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works. Record that competitors are scripted actors with no access to live farm state.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — competitor definitions and arena readouts are exposed with no shadow actor.
- **Reachable** — the arena is created at run open from catalog definitions and the shared seed.
- **Executed** — `advanceCompetitorArenaState` ticks once and books units without duplicates.
- **Effective** — booked units genuinely reduce the agent's elevator slots and contractor capacity and move the shared basis.
- **Observable and recoverable** — the agent sees arena summary and relative rank without hidden-state leakage, with an enabling alternative when a slot is taken.
- **Settled and durable** — arena state persists across ticks and the year boundary and stays deterministic under replay.
- **Repeatable and economical** — a second season starts a fresh arena and competitors never enter the official leaderboard.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Opening** — `competitorOpeningEconomics` and `competitorBookedUnits` seed every competitor once from catalog and shared seed.
2. **Tick** — the arena system advances once per tick with no double booking or negative capacity.
3. **Contention** — the agent's available contractor hours and elevator queue visibly shrink when NPC units are booked.
4. **Choice** — the agent can still route around contention using a documented enabling tool rather than being permanently blocked.
5. **Reporting** — relative rank is disclosed beside the farm and kept out of the official board and fairness evidence.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at run-open wiring and `TOOL_REGISTRY`, then follow `createCompetitorSystem` → tick system → arena state → shared-capacity helpers → observation → reporting. Specifically verify:

- `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState`, `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics`, `src/farmbench/engine/competitor-arena.ts#competitorBookedUnits`, `src/farmbench/engine/observe-views.ts#competitorArenaSummary` — that the arena is live and observable.
- `src/farmbench/runner/dispatcher.ts#createCompetitorSystem`, `src/farmbench/runner/competitors.ts#shareArenaCapacity`, `src/farmbench/validity/competitors.ts` — that contention is shared and reporting is separated.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/npc-competitor-benchmark-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/events-breadth.ts#eventMagnitude`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`.
Changed files: `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/events-breadth.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/market-system.ts`.
Resolved since audit: live tick wired into dispatcher/facade, elevator-slot contention enforced in delivery gates (`competitorQueueBuForDay`), relative rank kept out of official score, and F109-02 resolved (one canonical `DAILY_RETURN_BPS` in `competitor-arena.ts`, re-exported by runner/validity).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) F109-01/NPC-01 - NPC contractor-capacity contention is published but not applied (`shareArenaCapacity` is not consumed by `bookContractor`); (Low) NPC-02 - buyer offers ignore NPC elevator occupancy while the booking gate enforces it.