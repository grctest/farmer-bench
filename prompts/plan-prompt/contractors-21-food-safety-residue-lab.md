# Prompt: The food-safety residue lab (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `food_safety_residue_lab` testing service**. This is not the whole food-safety system, a residue-compliance persona, a generic veterinary-withdrawal review, or a whole-herd health simulation. The question is whether this **one service** is simulated end to end: the residue-test requirement and outcome, the fine for a failed or missing test, the antibiotic withdrawal windows (18–28 days injectable, 5–7 days medicated feed, 72–96 hour milk discard), the positive-screen milk rejection, the traceability and lot-lineage gate on every sale, and the apiary sale block. Everything about the residue lab that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where a residue test directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/livestock.md`, `lat.md/livestock-systems.md` — herd treatments, withdrawal clocks and milk discard.
- `lat.md/compliance-trade.md`, `lat.md/provenance-integrity.md` — residue tests, lot lineage and traceability gates.
- `lat.md/livestock.md#Apiary`, `lat.md/marketing-channels.md` — `apiarySaleBlocked` and sale eligibility.
- `lat.md/finance.md`, `lat.md/finance-night.md` — test costs, fines and settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — residue-test tools, schemas, availability and fallbacks.
- `lat.md/scheduler.md`, `lat.md/scoring.md` — withdrawal clocks and what scoring counts.
- `lat.md/invariants.md` — residue and traceability state validity across a tick and the year boundary.

From these documents first, understand how the residue-testing surface, the four-phase/365-day clock, withdrawal clocks and the public tool schemas are supposed to work, and what a complete lab engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and using the residue lab: treat animals, respect the injectable and medicated-feed withdrawal windows and the milk-discard hours, run a residue test before marketing milk, meat or honey, and prove lot lineage through `traceabilityComplete` on every sale. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this service works. The agent reads treatment records and withdrawal clocks, decides when a test is required, handles a positive antibiotic screen by rejecting the milk, and reconciles test costs and `RESIDUE_TEST_FINE_CENTS` against cash and NAV. It does not run a laboratory; it buys a residue result and checks that the sale gates actually enforce it.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the food-safety residue lab

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these residue-lab-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify `residueTestRequired` and `residueTestOutcome` are exposed once through the registry and `exportToolSchemas`, with a schema admitting the sample/lot ID and test kind. Check the agent can discover when a test is required, the fee and the fine before committing, and that no shadow registration lets a caller self-certify a negative result.

2. **What it actually does versus what it only records.** Determine whether a test changes a real sale eligibility or only appends a result record. Verify `residueTestOutcome` consumes persisted treatment and withdrawal state and that the result gates every sale outlet; a stored negative label without a downstream gate is not an implemented service.

3. **Best time to engage.** A test is only valid after withdrawal: injectable 18–28 days, medicated feed 5–7 days, milk discard 72–96 hours. Check `herdWithdrawalActive` is a live clock, that the agent sees it and files the test at the right moment, and that an early test cannot be backdated to a passing day.

4. **Worst time to engage and failure consequences.** Marketing during an active withdrawal, or with a positive antibiotic screen, must reject the milk or lot and may levy `RESIDUE_TEST_FINE_CENTS`. Verify the positive screen actually rejects the milk, that a missing test blocks the sale, and that a late or forged result cannot bypass the gate at a phase boundary.

5. **Booking, lead time and capacity.** Verify residue-test requests are idempotent by lot, that withdrawal days and discard hours are integer and advance through `runTick`, and that no invented lab capacity blocks a legitimate test. Check that repeat tests on the same lot do not stack results or double-charge.

6. **Pricing and reputation.** Verify test fees and `RESIDUE_TEST_FINE_CENTS` are computed from rules, not caller-supplied, and that a buyer or herd standing band cannot override a positive screen or missing lineage. Check cent amounts are integers and that no path pays a sale that should be blocked.

7. **Service quality and gates.** Verify `residueTestOutcome` reads real treatment records, that `herdWithdrawalActive` is honoured, and that `traceabilityComplete`/lot lineage is checked at every sale. Check `apiarySaleBlocked` fires for honey with an unresolved residue issue, so the gate turns on real state rather than a notice.

8. **Cancellation, penalties and failure modes.** Verify re-sampling, cancelling or failing a test has a defined non-destructive outcome and that a positive result has a defined disposal path. Check rejection codes (active withdrawal, positive screen, missing lineage, apiary block) are specific and that a failed path cannot mint cash or clear a block without cause.

9. **Interaction with fields, herds, machines and staff.** Residue testing touches herd treatment, milk/meat/honey lots and sale channels, not work orders or machine capacity. Verify no hidden dependency on labour, that treating an animal updates the withdrawal clock, and that every sale outlet sees the same residue and lineage status.

10. **Settlement, ledger and NAV.** Verify test fees and fines post once through `postLedgerEntry`, that cash and NAV reflect them at the same tick, and that blocked or rejected lots are not counted as receivables by `scoreFarmRun`. Check persistence across `runTick` and the year boundary.

11. **Standing and reputation.** Verify whether a residue failure or traceability breach moves buyer standing or reputation bands; if the lab relationship is standing-neutral, flag it explicitly. Check that any claimed effect has a live caller and that a failed test does not silently improve standing.

12. **Profit and repeatability.** Reconcile test cost and fine risk against the value of a sale that passes the gate in a fixed-seed season, including a treated-animal case. A second cycle must respect residual withdrawal memory and fresh lot lineage. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after treatment, test, fine and sale, after `runTick` and across the year boundary; that active-withdrawal, positive-screen, missing-lineage and apiary-block paths fail safely; and that a fixed-seed 365-day run using the lab reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/food-safety.ts#residueTestRequired`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the test requirement, fee and fine are exposed once and admit the required sample/lot arguments.
- `src/farmbench/engine/food-safety.ts#residueTestOutcome`, `src/farmbench/engine/food-safety.ts#traceabilityComplete` — that outcomes consume real treatment and lineage state and gate every sale, with `apiarySaleBlocked` for honey.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick` — that withdrawal clocks, positive screens and block status are observable and advance on a tick.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` — that fees and fines post once and blocked lots are not counted as cash.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that residue and traceability state survive a tick and the year boundary without invariant breach.

## 5. Scope guardrails

Keep scope focused on the residue lab and the testing gates that make it work. Do not audit the full veterinary-treatment model, herd management, other specialists or farm operations except where a residue test directly depends on them (a treatment, a withdrawal clock, a lot, a sale). Do not treat the farmer's home life, family or succession as in scope. If a documented gate such as `apiarySaleBlocked` or a withdrawal window is advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/food-safety-residue-lab/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` and `src/farmbench/engine/food-safety.ts#residueTestOutcome` are exported residue-test authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`
Resolved (verified in current source; do not re-report as open):
- H-1 is resolved: runResidueTest computes withdrawalActive via matchingWithdrawalActive and passes it to residueTestOutcome, so a withdrawal-backed draw can yield a RESIDUE outcome and a persisted fine.
- Sale gates, observation, settlement and the withdrawal clock have live callers at every outlet.
Remaining caveat: LAB-01 (honey residue block clears on a caller `verified:true`), LAB-02 (the fine is skipped when cash is below it) and LAB-03 (no lawful disposal path for a residue-failed lot) remain High; no runtime probe was performed.
