# Prompt: The postal-notice compliance farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent runs the season from physical mail, where flagged and expiring letters dispatch required actions and drive compliance deadlines**. Information-family prompts audit letters as data; this persona asks whether mail can drive a whole season.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md#Physical letters and light triage` — delivery, flags and expiry.
- `lat.md/information-programs.md#Programs` — deadlines carried by letters.
- `lat.md/engine-support.md` — letter action dispatcher and real mutations.
- `lat.md/compliance-trade.md#Records and logbooks` — evidence that a notice was actioned.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — letter read, triage and action tools are provider-visible with complete schemas.
- **Reachable** — delivered letters arrive with flags, deadlines and next enabling tools.
- **Executed** — `letterActionDispatcher` routes a published template to a real mutation with state-derived arguments.
- **Effective** — acting on a letter changes filing, payment or compliance state; an ignored letter has a documented consequence.
- **Observable and recoverable** — expiry and stale flags are disclosed; a stale letter fails closed with a re-request path.
- **Settled and durable** — each action posts once and survives the tick and year boundary.
- **Repeatable and economical** — a second season cannot action the same letter twice, and a forged letter id is rejected.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Delivery** — `receiveLetters` and `LETTER_TEMPLATES` create state-bound letters on documented days.
2. **Triage** — `routeLetter` classifies a letter and exposes the correct action without inventing a deadline.
3. **Action** — the dispatcher executes a real mutation using arguments from state, never from the caller.
4. **Expiry** — an ignored or expired letter produces a specific consequence and an enabling replacement.
5. **Evidence** — the action is recorded in the operations log and survives the year boundary for verification.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/letters.ts#receiveLetters`, `src/farmbench/engine/letters.ts#routeLetter`, `src/farmbench/engine/letters.ts#LETTER_TEMPLATES`, `src/farmbench/tools/registry/letters.ts#lettersToolEntries` — that mail is live.
- `src/farmbench/engine/commands.ts#letterActionDispatcher`, `src/farmbench/engine/operations-log.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that a letter action reaches state and value.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/postal-notice-compliance-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: No new-export symbol maps directly; re-verified authorities are `src/farmbench/engine/letters.ts#LETTER_TEMPLATES` and `src/farmbench/tools/registry/letters.ts#letterDispatcher`.
Changed files: `src/farmbench/tools/registry/letters.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/observe-alerts.ts`.
Resolved since audit: No prior folder and no claim removed as resolved; `receiveLetters`, `routeLetter`, `LETTER_TEMPLATES` and `lettersToolEntries` were re-opened directly.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) MAIL-01 - `letterDispatcher` handles only `test_forage`/`consult_union_rep` while `records_request`/`delivery_confirmation` return `UNSUPPORTED_LETTER_ACTION`; the working `commands.ts` dispatcher is intentionally unwired.