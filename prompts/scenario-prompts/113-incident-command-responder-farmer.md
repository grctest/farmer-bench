# Prompt: The incident-command responder farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent opens and mitigates fire, flood, spill and outage incidents under deadlines, paying playbook costs once and avoiding compounding losses**. No existing persona exercises incident command as the whole strategy.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/events-markets.md#Events` — incident triggers and deadlines.
- `lat.md/runner-scripts.md#Emergency response playbooks` — playbook actions and costs.
- `lat.md/environmental-systems.md#Worker safety` — response safety obligations.
- `lat.md/finance.md#Night settlement` — how an overdue day charges cash.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works. Record that an event-response grade is advisory unless a real ledger effect is found.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — incident report and response tools are provider-visible with complete schemas for every playbook kind.
- **Reachable** — an active incident and qualified hands let the agent respond before the deadline.
- **Executed** — `respondToIncident` consumes the documented action and records it once.
- **Effective** — `incidentContainmentRate` and per-overdue-day losses change real inventory, structure or cash state.
- **Observable and recoverable** — remaining actions, deadline day and next enabling tool are disclosed; a late response rejects specifically.
- **Settled and durable** — response costs and losses post once and survive the tick and year boundary.
- **Repeatable and economical** — a second incident charges once, and a response grade with no cash or state effect is a finding.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Trigger** — only documented event kinds open incidents; a caller cannot invent one.
2. **Playbook** — `INCIDENT_PLAYBOOKS` defines real, distinct actions and costs per kind.
3. **Response** — each action is applied once and the remaining-action count falls correctly.
4. **Containment** — `incidentContainmentRate` bounds the loss; an overdue day charges the published amount once.
5. **Evidence** — `scoreEventResponse` is advisory-only unless a matching ledger or state mutation is proven.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`, `src/farmbench/engine/emergency-response.ts#respondToIncident`, `src/farmbench/engine/emergency-response.ts#incidentContainmentRate`, `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` — that playbooks are live.
- `src/farmbench/engine/events.ts#scoreEventResponse`, `src/farmbench/engine/finance/`, `src/farmbench/engine/scoring.ts#computeNav` — that a response has a real consequence or is honestly advisory.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/incident-command-responder-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/events-breadth.ts`, `src/farmbench/tools/registry/events.ts`.
Resolved since audit: No prior folder existed - `INCIDENT_PLAYBOOKS`, `respondToIncident`, `incidentContainmentRate`, `emergencyResponseToolEntries` and `scoreEventResponse` all have live callers, and the advisory-only response score is disclosed.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) F113-01 - responding to an escalated incident resets it to `open`; F113-02 - `open_incident` needs no hazard and playbook actions stamp persistent protection; (Low) F113-03 - contained incidents are never archived; F113-04 - the response deadline drifts with the response day.