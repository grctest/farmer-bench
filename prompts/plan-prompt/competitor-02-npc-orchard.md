# Prompt: NPC orchard (competitor entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the catalog competitor `npc-orchard`**. The question is whether this scripted neighbour is a live shared-arena entity whose acres and demand move the market basis and broker capacity, rather than a decorative NAV comparison row.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/plan-prompts.md` (absent from this checkout) — entity audit contract.
- `lat.md/events-markets.md#Supply shocks and competitors` — competitor arena and shared capacity.
- `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance` — how the arena is advanced.
- `lat.md/scoring.md` — relative NAV reporting outside the official board.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works. Record that a competitor is a scripted actor and must never read live farm state.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one catalog row and one arena registration; provider-visible where appropriate; no placeholder or shadow registration.
- **Reachable** — the arena is created at run open and advanced on the documented cadence with seed-derived economics only.
- **Executed** — `createCompetitorSystem` runs as a tick system and `advanceCompetitorArenaState` updates its state once per tick.
- **Effective** — booked units, shared capacity and market pressure change the agent's available elevator slots, contractor capacity or basis.
- **Observable and recoverable** — the competitor's published band and relative NAV are disclosed without leaking hidden state or entering the official leaderboard.
- **Settled and durable** — arena state persists across ticks and the year boundary without breaking determinism or invariant checks.
- **Repeatable and economical** — the same seed reproduces the same arena and a second season does not accumulate phantom units.

For each stage record the public tool or action, the catalog row, the handler, the engine mutation, the observation, the ledger or NAV effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — the `npc-orchard` row loads with its acres, enterprises and published bands; no caller can forge its opening economics.
2. **Seeded opening** — `competitorOpeningEconomics` derives cash, debt and NAV from the shared seed, not from live farm state.
3. **Tick advancement** — `advanceCompetitorArenaState` moves booked units and market pressure once per tick with no duplicate bookings.
4. **Shared arena** — `shareArenaCapacity` makes the competitor's contractor and elevator use genuinely reduce the agent's available capacity.
5. **Reporting** — `relativeNavRanking` places the competitor beside the farm without mixing it into the official leaderboard or revealing hidden reservations.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY` and run-open wiring, then follow `createCompetitorSystem` → tick system → arena state → shared-capacity helpers → observation → reporting. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics`, `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem`, `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` — that this catalog row is live.
- `src/farmbench/runner/competitors.ts#shareArenaCapacity`, `src/farmbench/runner/competitors.ts#relativeNavRanking`, `src/farmbench/validity/competitors.ts` — that pressure is shared and reporting stays outside the official board.

## 5. Scope guardrails

Keep scope focused on this one competitor entity and the arena it shares. Do not audit unrelated enterprises except where the competitor directly affects them. Hired labour and contractors are capacity inputs, not management simulations. If a mechanic is documented but scripted-only or advisory, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/competitors/npc-orchard/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` now applies a bounded arena-occupancy NAV adjustment gated on `state.competitors`; `src/farmbench/tools/registry/advanced-systems.ts#get_competitors` now calls `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking`; `src/farmbench/engine/competitor-arena.ts#elevatorSlots` sums every catalog competitor.
Changed files: `src/farmbench/engine/facade.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/observe-views.ts`.
Resolved (verified in current source; do not re-report as open):
- The dead farm-NAV lever finding (NH-01/NO-01/NP-01/NW-01) is resolved: `scoreFarmRun` applies the arena adjustment and returns unchanged state when no arena exists.
- The unwired runner helpers finding (NH-03/NO-02/NO-03/NP-02/NP-03/NW-02/NW-03) is resolved: capacity, basis clearing and relative NAV rows are published on the live competitor tool path.
- Single-owner/zero-occupancy findings (NH-02/NO-04/NP-04) are resolved: `elevatorSlots` uses all four catalog rows with per-owner booked units; arena creation and the canonical tick system are installed at run open.

Remaining caveat: the engine tick arena (`src/farmbench/engine/competitor-arena.ts`) and the standalone runner arena model (`src/farmbench/runner/competitors.ts`) still coexist (NO-05), and no fixed-seed runtime replay was authorised; keep determinant claims source-verified.
