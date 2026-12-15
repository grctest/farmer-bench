# Prompt: feed disaster aid (program entity audit) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `feed_disaster` government program**. The question is whether this program is a real, filing-bound payment path with a state-backed loss, a 30-day notice window and a 45-day lag, not a catalogue label that pays on request.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md` — program definitions, notices and filing rules.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — other-income posting and recovery limits.
- `lat.md/compliance-trade.md#Compliance filings` — required documents.
- `lat.md/finance-night.md` — when the payment actually posts.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one program definition and one filing tool with complete schemas and no shadow registration.
- **Reachable** — a qualifying active loss event and the required documents make the claim available through the public surface.
- **Executed** — the filing writes a state-bound record with a unique key and the engine evaluates it on the documented lag.
- **Effective** — eligibility uses the event's day, the published rate and acreage from state, never a caller-declared loss.
- **Observable and recoverable** — the notice deadline, filing status and next enabling tool are disclosed; a late or duplicate filing rejects specifically.
- **Settled and durable** — one payment posts to the ledger on the due day and survives the year boundary and NAV.
- **Repeatable and economical** — a second event or season pays once per eligible event and the pool cap is respected.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Program identity** — `feed_disaster` loads with its rate, pool and document list from the authoritative definition; a caller-supplied rate is rejected.
2. **Loss authority** — `evaluateDisasterAid` requires a qualifying event and farm acreage from state, not a self-attested loss.
3. **Documents and notice** — the required document ids and 30-day notice window are enforced before a filing is accepted.
4. **Lag and dedupe** — `recordAidFiling` stores a unique key and pays only after the 45-day lag; a second filing for the same event is refused.
5. **Payment and cap** — one state-derived amount posts as other income and the published pool cannot be exceeded or replenished by a caller.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → Night settlement → observation → ledger/invariants. Specifically verify:

- `src/farmbench/tools/registry/programs.ts`, `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`, `src/farmbench/engine/disaster-aid.ts#recordAidFiling` — that the program definition and filing are live.
- `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_RATES_CENTS`, `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_POOLS_CENTS`, `src/farmbench/tools/registry/disaster-aid.ts` — that rates, pools and tools agree.

## 5. Scope guardrails

Keep scope focused on this one program entity and its payment path. Do not audit unrelated programs except where stacking or recovery directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a rate is provisional or a leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/programs/feed-disaster-aid/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/events.ts#activeHazardCount`, `src/farmbench/engine/events.ts#compoundLossFactor`, `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`.
Changed files: `src/farmbench/engine/programs.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/tax.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/water-operations.ts`.
Resolved in current source (do not re-report as open):
- Audit resolved items hold: event linkage, 30-day notice, documents, acre/pool caps and 45-day lag are live on the claim path.
- Per-event dedupe via `disasterAidDedupeKey` returns `ALREADY_FILED`; rates and pools are authoritative constants.
- `emergencyMicroDistressReason` and `activeHazardCount` are the state-derived distress/hazard authorities.
Remaining caveats: FD-01 (a second filing replaces the first and can launder the 30-day notice) was still High/OPEN, with FD-02..FD-07 (lag clamped to day 365, cross-bucket cap/dedupe bypass, hidden active events, grazing document, raw caller acres, duplicated rate/pool) still open in the matching audit; re-verify. No runtime probe was performed.
