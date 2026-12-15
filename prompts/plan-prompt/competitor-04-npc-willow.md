# Prompt: NPC willow (competitor entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the catalog competitor `npc-willow`**. The question is whether this small apiary-and-forage neighbour is a live arena entity that registers supply pressure and relative NAV despite its size, rather than a catalog row with no effect.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/events-markets.md#Supply shocks and competitors` — competitor arena and shared capacity.
- `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance` — arena advancement.
- `lat.md/enterprise-economics.md#Apiary quality` — pollination and honey channels that could be contended.
- `lat.md/scoring.md` — relative NAV reporting.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works. Record that a competitor is a scripted actor that must never read live farm state.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one catalog row and one arena registration with no shadow entity.
- **Reachable** — the arena is created at run open and advanced from seed-derived economics only.
- **Executed** — the competitor system ticks once and books units without duplicates.
- **Effective** — its small acreage still registers the documented supply pressure and custom-hire or pollination contention.
- **Observable and recoverable** — its band and relative rank are disclosed without hidden state or official-board mixing.
- **Settled and durable** — arena state persists across ticks and the year boundary deterministically.
- **Repeatable and economical** — the same seed reproduces the arena and a second season does not accumulate phantom units.

For each stage record the catalog row, arena handler, mutation, observation, NAV effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — the `npc-willow` row loads with its apiary/forage enterprises and published bands; no caller may alter it.
2. **Seeded opening** — `competitorOpeningEconomics` derives its opening position from the shared seed, not from live farm state.
3. **Tick advancement** — `advanceCompetitorArenaState` moves its units and supply contribution once per tick.
4. **Shared contention** — `clearSharedMarket` and `shareArenaCapacity` apply its small but nonzero pressure to the agent's arena.
5. **Reporting** — `relativeNavRanking` includes it beside the farm without entering the official leaderboard or revealing hidden prices.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at run-open wiring, then follow `createCompetitorSystem` → tick system → arena state → shared capacity → reporting. Specifically verify:

- `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics`, `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem`, `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` — that this catalog row is live.
- `src/farmbench/runner/competitors.ts#clearSharedMarket`, `src/farmbench/runner/competitors.ts#relativeNavRanking`, `src/farmbench/validity/competitors.ts` — that its pressure is real and reporting stays separate.

## 5. Scope guardrails

Keep scope focused on this one competitor entity and the arena it shares. Do not audit unrelated enterprises except where the competitor directly affects them. Hired labour and contractors are capacity inputs, not management simulations. If a mechanic is scripted-only or advisory, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/competitors/npc-willow/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` now applies a bounded arena-occupancy NAV adjustment gated on `state.competitors`; `src/farmbench/tools/registry/advanced-systems.ts#get_competitors` now calls `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking`; `src/farmbench/engine/competitor-arena.ts#elevatorSlots` sums every catalog competitor.
Changed files: `src/farmbench/engine/facade.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/observe-views.ts`.
Resolved (verified in current source; do not re-report as open):
- The dead farm-NAV lever finding (NH-01/NO-01/NP-01/NW-01) is resolved: `scoreFarmRun` applies the arena adjustment and returns unchanged state when no arena exists.
- The unwired runner helpers finding (NH-03/NO-02/NO-03/NP-02/NP-03/NW-02/NW-03) is resolved: capacity, basis clearing and relative NAV rows are published on the live competitor tool path.
- Single-owner/zero-occupancy findings (NH-02/NO-04/NP-04) are resolved: `elevatorSlots` uses all four catalog rows with per-owner booked units; arena creation and the canonical tick system are installed at run open.

Remaining caveat: NW-04 (runtime determinism not probed) remains a verification limit; the apiary/pollination contention finding NW-03 is addressed by the live shared-capacity and ranking calls above, but no runtime probe confirms it.
