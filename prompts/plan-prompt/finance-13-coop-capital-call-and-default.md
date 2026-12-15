# Prompt: co-op capital call and default (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the engine-issued co-op capital call and its default path**. The question is whether a day-30 call, three deferrals and an equity write-down settle once from co-op state, rather than being paperwork attached to the co-op representative persona.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/community-welfare.md#Cooperatives` — membership, equity and calls.
- `lat.md/finance.md#Credit and debt` — payable and debt effects of a default.
- `lat.md/marketing-channels.md#Forward contracts and collections` — patronage and delivery links.
- `lat.md/finance-night.md` — when calls and defaults settle.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for this instrument is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season as a co-op member facing a capital call. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent sees the call, pays or defers within the published cap, and suffers the documented default consequence. The call is financial state, not a marketing strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this instrument

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one call definition and one settlement path with complete schemas; no shadow call.
- **Reachable** — membership equity and the day-30 schedule make the call available from state.
- **Executed** — `scheduleEngineCoopCapitalCall` creates the call once and `settleDueCoopCapitalCalls` resolves it on the due day.
- **Effective** — `COOP_CAPITAL_CALL_PCT` derives the amount from equity, and deferrals are bounded by `COOP_CALL_DEFERRAL_CAP`.
- **Observable and recoverable** — the call, deferral count and next enabling tool are disclosed; an over-cap deferral rejects specifically.
- **Settled and durable** — payment or default posts once, writes down equity and updates standing, survives the tick and year boundary.
- **Repeatable and economical** — a second season cannot reuse the same call id or stack duplicate write-downs.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented instrument.

Walk every one of these instrument-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and authority** — the call is issued by the co-op system on day 30 from persisted membership, never from a caller label.
2. **Amount** — `COOP_CAPITAL_CALL_PCT` sizes the call from equity with integer cents and a unique id.
3. **Deferral** — at most the published number of deferrals is accepted; a fourth attempt fails non-destructively with a specific code.
4. **Payment** — paying the call posts one cash expense and closes the call once; a duplicate payment posts nothing.
5. **Default** — `applyCoopCallDefault` writes down equity, adds a debt key and docks standing exactly once on the documented due day.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night settlement → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/coop.ts#COOP_CAPITAL_CALL_PCT`, `src/farmbench/engine/coop.ts#COOP_CALL_DEFERRAL_CAP`, `src/farmbench/engine/coop-system.ts#scheduleEngineCoopCapitalCall` — that the call is state-issued.
- `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls`, `src/farmbench/engine/coop-system.ts#applyCoopCallDefault`, `src/farmbench/engine/coop-system.ts#coopCallDebtKey` — that payment and default share one ledger path.

## 5. Scope guardrails

Keep scope on the single capital-call instrument and its cash flows. Audit co-op deliveries and patronage only where the call directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a write-down leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/finance/coop-capital-call/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/programs.ts#fsaElectionDayFor` and `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` are current program/standing authorities near the call seam.
- Changed files: `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/programs.ts`.
- Verified present in current source: day-30 engine issue and day-44 settlement, integer-cent sizing, unique `COOPCALL-ENGINE-<year>` id, once-only default guard, capped equity write-down and ledger/equity parity.
- Resolved since audit: COOP-01 `coop_capital_call` now requires an outstanding scheduled call (`NO_OUTSTANDING_CALL`); COOP-02 `schedule_coop_capital_call` rejects a second call per year (`CALL_ALREADY_SCHEDULED`); COOP-03 deferral is supported and bounded by `COOP_CALL_DEFERRAL_CAP`; COOP-05 a deferral rolls into the next year instead of stranding a day-365 call.
- Remaining high-priority caveat: COOP-04 deferral count/enabling tool unobserved.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
