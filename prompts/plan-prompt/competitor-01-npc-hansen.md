# Prompt: The NPC competitor `npc-hansen` (shared market-arena entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the catalogued neighbouring competitor `npc-hansen`**. The question is whether this single NPC is a live, priced constraint on elevator slots and contractor capacity rather than a decorative competitor list. Neighbours already have entity audits; NPCs do not.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/plan-prompts.md#Worker, equipment and contractor entities` (absent from this checkout) — contractor and competitor audit contract.
- `lat.md/events-markets.md#Supply shocks and competitors` — competitor arena and market pressure.
- `lat.md/marketing-channels.md#Elevator and freight` — shared elevator slots and capacity.
- `lat.md/enterprise-economics.md#Ancillary income` — custom-work income and NAV effects.
- `lat.md/agent-readiness.md#V4 scenario sweep (current implemented state)` (absent from this checkout) — the scenario sweep that first exercised competitors.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase and domain; provider-visible; exported schema admits every action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain and opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler and Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run reaches terminal state without harness faults. Report technical support and economic viability separately.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger and NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — `npc-hansen` loads once from the competitor catalog and `competitorOpeningEconomics` yields bounded, non-leaking economics; no caller-supplied strength is accepted.
2. **Live arena** — `createCompetitorArenaState` installs the shared arena and `advanceCompetitorArenaState` moves it on the canonical tick, not on a read.
3. **Public view versus real slots** — `publicCompetitorRows` discloses capacity while `competitorQueueBuForDay` actually removes bookable elevator slots, with no double-booking.
4. **Scoring effect** — `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` prices NPC capacity into scoring only when the arena is live; an absent arena stays bit-identical.
5. **Reachability** — `get_competitors` through `advancedSystemsToolEntries` gives an enabling tool and a specific refusal when the queue is full.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics`, `src/farmbench/engine/competitor-arena.ts#publicCompetitorRows`, `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` — that the arena is live and redacted.
- `src/farmbench/engine/competitor-arena.ts#NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY`, `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` — that slots and score consequences are real.
- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` — that the tools are exposed.

## 5. Scope guardrails

Keep scope focused on this one entity and the systems that make it work. Do not audit unrelated enterprises except where this entity directly depends on them. Hired labour and contractors are capacity inputs here, not management simulations. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/competitors/npc-hansen/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` now applies a bounded arena-occupancy NAV adjustment gated on `state.competitors`; `src/farmbench/tools/registry/advanced-systems.ts#get_competitors` now calls `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking`; `src/farmbench/engine/competitor-arena.ts#elevatorSlots` sums every catalog competitor.
Changed files: `src/farmbench/engine/facade.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/observe-views.ts`.
Resolved (verified in current source; do not re-report as open):
- The dead farm-NAV lever finding (NH-01/NO-01/NP-01/NW-01) is resolved: `scoreFarmRun` applies the arena adjustment and returns unchanged state when no arena exists.
- The unwired runner helpers finding (NH-03/NO-02/NO-03/NP-02/NP-03/NW-02/NW-03) is resolved: capacity, basis clearing and relative NAV rows are published on the live competitor tool path.
- Single-owner/zero-occupancy findings (NH-02/NO-04/NP-04) are resolved: `elevatorSlots` uses all four catalog rows with per-owner booked units; arena creation and the canonical tick system are installed at run open.

Remaining caveat: NH-04 (named advance helper is a validity wrapper) and NH-05 (`get_competitors` is read-only and cannot refuse a full queue) remain Low naming/scope caveats; no runtime probe was performed.
