# Prompt: The field verification inspector (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `field_verification_inspector` verification service**. This is not the whole verification system, a quality-control persona, a generic compliance review, or a machine-calibration simulation. The question is whether this **one service** is simulated end to end: the `verify_field` tool and its eight check kinds, the comparison of work-order effect data against combine/sprayer/planter bounds and skill, the minimum condition, dig-skill and bin-probe moisture gates, the PASS/ISSUE_FOUND and rework-hours outcome, the 5,000¢ clean-audit credit that pays only when every gate is clean, and the ecosystem-credit requirement for agent-filed operations-log evidence. Everything about the inspector that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where verification directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/compliance-trade.md`, `lat.md/provenance-integrity.md` — verification checks, rework and clean-audit credit.
- `lat.md/precision-agronomy.md`, `lat.md/crop-operations.md` — combine/sprayer/planter bounds, calibration and work-order effect data.
- `lat.md/state-seams.md`, `lat.md/information-programs.md` — operations-log evidence and how inspection reads persisted work data.
- `lat.md/finance.md`, `lat.md/finance-night.md` — the clean-audit credit and settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — verification tools, schemas, availability and fallbacks.
- `lat.md/scheduler.md`, `lat.md/scoring.md` — rework hours and what scoring counts.
- `lat.md/invariants.md` — verification state validity across a tick and the year boundary.

From these documents first, understand how the verification surface, the four-phase/365-day clock, work-order effect data and the public tool schemas are supposed to work, and what a complete inspection is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and using the inspector: run `verify_field` checks of kinds `dig_check`, `coverage_check`, `loss_check`, `stand_count`, `spray_card`, `feed_audit`, `bin_probe` and `calibration_check`, interpret PASS versus ISSUE_FOUND with rework hours, and attempt to earn the 5,000¢ clean-audit credit by keeping every gate clean. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this service works. The agent reads persisted work-order effect data, checks it against `COMBINE_BOUNDS`/`SPRAYER_BOUNDS`, planter depth and skill, files operations-log evidence for ecosystem credits, and reconciles the credit against cash and NAV. It does not run the farm; it buys a verification outcome and checks that it is earned, not assumed.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the field verification inspector

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these inspector-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify `verify_field` and `verify_ecosystem_credits` are exposed once through the registry and `exportToolSchemas`, and that the schema admits all eight check kinds `dig_check`, `coverage_check`, `loss_check`, `stand_count`, `spray_card`, `feed_audit`, `bin_probe`, `calibration_check` as required alternatives. Check there is no shadow registration and that the agent can discover which check kinds exist before filing.

2. **What it actually does versus what it only records.** Determine whether a check changes a real quality/credit outcome or only appends a verification record. Verify `evaluateVerificationCheck` computes PASS/ISSUE_FOUND from actual work-order effect data and that the outcome gates rework and the clean-audit credit; a stored label without a downstream gate is not an implemented service.

3. **Best time to engage.** Verification should follow the work it inspects: a `dig_check` needs `VERIFY_MIN_CONDITION = 50` and dig skill at least `DIG_MIN_SKILL = 0.5`, a `bin_probe` needs moisture at or below `BIN_PROBE_MOISTURE_LIMIT_PCT = 15`. Check the agent can see the gates and file a check when the work is fresh, and that conditions below the minimum are reported rather than silently passing.

4. **Worst time to engage and gate consequences.** Filing before the work occurs, on untrafficable ground, or with stale effect data yields ISSUE_FOUND with rework hours. Verify check kinds cannot be backdated to a passing state, that `evaluateVerificationCheck` reads persisted effect data rather than caller labels, and that a run with poor skill or wet grain really fails.

5. **Booking, lead time and capacity.** Verify each `verify_field` call is idempotent, that rework hours are integer and bound to the relevant field or asset, and that no invented inspector capacity blocks a correct check. Check that repeated checks on the same work do not stack credits or double-charge.

6. **Pricing and reputation.** Verify `cleanAuditCreditCents` is exactly 5,000¢ and pays only when all gates are clean; check the credit is not caller-adjustable and that an ISSUE_FOUND outcome does not pay. Confirm agent standing or buyer reputation cannot override a failed check to mint the credit.

7. **Service quality and gates.** Verify `evaluateVerificationCheck` actually compares effect data against `COMBINE_BOUNDS`, `SPRAYER_BOUNDS`, planter depth and skill, and that each of the eight check kinds has a live comparison path. Check that `verify_ecosystem_credits` requires agent-filed operations-log evidence and refuses a claim with no such evidence, so the gate turns on real records.

8. **Cancellation, penalties and failure modes.** Verify re-running, cancelling or failing a check has a defined non-destructive outcome, that ISSUE_FOUND gives an actionable rework path, and that rejection codes (bad condition, low skill, high moisture, missing evidence) are specific. Check a failed path cannot mint the clean-audit credit or leave a charge with no result.

9. **Interaction with fields, herds, machines and staff.** Verification reads field, herd and machine work-order effects but binds no new work order, labour or machine capacity. Verify it cannot mutate crop or livestock state directly, that bin-probe checks respect real grain moisture, and that spray-card and feed-audit checks read the actual records.

10. **Settlement, ledger and NAV.** Verify the 5,000¢ clean-audit credit posts once through `postLedgerEntry` when all gates are clean, that cash and NAV reflect it at the same tick, and that `scoreFarmRun` counts it. Check persistence across `runTick` and the year boundary and that no second path re-pays the same clean audit.

11. **Standing and reputation.** Verify whether passing inspections move any standing or reputation band; if verification is standing-neutral beyond the credit, flag it explicitly. Check that any claimed effect has a live caller and that a failed inspection does not silently improve standing.

12. **Profit and repeatability.** Reconcile the value of the clean-audit credit and rework cost against the effort to keep all gates clean in a fixed-seed season; a second inspection cycle must work with new work-order data. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after checks, rework, credit and `runTick`, and across the year boundary; that low-condition, low-skill, wet-bin, missing-evidence and wrong-phase paths fail safely; and that a fixed-seed 365-day run using the inspector reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that all eight check kinds are admitted and each compares real effect data against `COMBINE_BOUNDS`/`SPRAYER_BOUNDS`, planter depth and skill.
- `src/farmbench/engine/verification.ts#cleanAuditCreditCents` — that the 5,000¢ credit is gated on every check passing at `VERIFY_MIN_CONDITION`, `DIG_MIN_SKILL` and `BIN_PROBE_MOISTURE_LIMIT_PCT`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick` — that PASS/ISSUE_FOUND, rework hours and operations-log evidence are observable and persist across a tick.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` — that the credit posts once and is counted in NAV and scoring.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that verification and credit state survive a tick and the year boundary without invariant breach.

## 5. Scope guardrails

Keep scope focused on the verification inspector and the check systems that make it work. Do not audit the full machinery-calibration model, precision-agronomy math, other specialists or farm operations except where a check directly depends on them (a work-order effect, a bin moisture, operations-log evidence). Do not treat the farmer's home life, family or succession as in scope. If a documented check kind or gate is advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/field-verification-inspector/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/verification.ts#verificationFieldsFor` is the exported field-verification evidence authority.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`
Resolved (verified in current source; do not re-report as open):
- H-1 is resolved: verificationFieldsFor computes openIssue over the crop year and clears an ISSUE only when a later same-workOrderId record carries reworkComplete.
- Eight check kinds, effect-data comparison, rework and the clean-audit credit are live and durable.
Remaining caveat: VER-01 remains High (calibration_check cannot detect an overdue calibration); verify_field bypasses capacity with a STANDALONE-AUDIT work order and the docs undercount check kinds; no runtime probe was performed.
