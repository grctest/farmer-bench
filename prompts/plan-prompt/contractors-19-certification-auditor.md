# Prompt: The certification auditor (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `certification_auditor` program relationship**. This is not the whole certification system, a premium-capture persona, a generic organic-compliance review, or a whole-farm marketing strategy. The question is whether this **one verification counterparty** is simulated end to end: the six certification programs with their transition years, audit probabilities, premiums and per-acre costs, the fact that there is no `hire_inspector` tool and audits are seeded, the audit-fires and Night audit path, record completeness, false-claim suspension, reinstatement and the resolution of a certified sale. Everything about the auditor relationship that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where a certification directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/compliance-trade.md`, `lat.md/provenance-integrity.md` — program terms, record keeping, false-claim and suspension rules.
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md` — price premiums and how a certified sale resolves.
- `lat.md/finance.md`, `lat.md/finance-night.md` — per-acre program costs, settlement and NAV.
- `lat.md/catalog-loaders.md`, `lat.md/providers.md` — program catalog and the absence of a `hire_inspector` tool.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — certification tools, schemas, availability and fallbacks.
- `lat.md/scheduler.md`, `lat.md/scoring.md` — seeded audits and what scoring counts.
- `lat.md/invariants.md` — certification state validity across a tick and the year boundary.

From these documents first, understand how the certification surface, the four-phase/365-day clock, seeded audits and the public tool schemas are supposed to work, and what a complete auditor engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and pursuing certification: enroll in one or more of the six programs, maintain records across the required transition years, survive a seeded audit, avoid a false-claim suspension, reinstate if suspended and sell into the certified premium. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this relationship works. The agent reads the program terms — organic 3 years at 25% audit / 18% premium / 3000¢ per acre, organic_transitional 0 years / 35% / 9% / 1500, welfare_certified 0 years / 20% / 8% / 1500, grass_fed 0 years / 20% / 10% / 1200, local_csa 0 years / 10% / 12% / 800, pollinator_friendly 0 years / 15% / 6% / 1000 — and decides which to pursue, then checks that the audit and sale gates are real.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the certification auditor

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these certification-auditor-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify the six programs are resolvable with the exact transition years, audit probabilities, premiums and per-acre costs, and that there is **no `hire_inspector` tool** — audits are seeded, not booked. Check `exportToolSchemas` and the registry expose enrollment, `reinstate_certification` and any query tools exactly once, and flag the missing inspector as a discovery gap rather than a complete provider identity.

2. **What it actually does versus what it only records.** Determine whether certification changes a real sale price and eligibility or only appends a certificate record. Verify `resolveCertificationSale` consumes persisted certification status so a certified premium is actually paid, and that enrollment and suspension have downstream effects; a certificate label without a sale gate is not an implemented relationship.

3. **Best time to engage.** The transition years are the key lead time: organic needs 3 years, while organic_transitional, welfare_certified, grass_fed, local_csa and pollinator_friendly are all 0. Verify a program cannot be fast-tracked past its transition, that `certificationAuditFires` follows the published audit probability and that the agent can see eligibility before enrolling.

4. **Worst time to engage and audit consequences.** Enrolling with incomplete records, claiming a premium before transition completes or selling while suspended has defined costs. Verify `certificationRecordsComplete` is a live gate, that an incomplete record fails the audit and that claiming a premium on a false certificate triggers suspension rather than a silent cash gain.

5. **Booking, lead time and capacity.** Verify there is no bookable inspector capacity (seeded audits only), that a program has no invented per-agent slot limit, and that repeat enrollment is idempotent. Check per-acre cost arithmetic is integer cents and that a second enrollment cannot double-charge or stack premiums improperly.

6. **Pricing and reputation.** Verify the premium percentages (18/9/8/10/12/6) are applied by `resolveCertificationSale` and cannot be caller-supplied, and that the per-acre costs (3000/1500/1500/1200/800/1000) debit once. Check the audit probabilities (25/35/20/20/10/15) shape real risk and that standing or buyer reputation cannot override a certified price.

7. **Service quality and gates.** Verify `certificationAuditFires` and `auditCertificationsNight` actually run at Night, that `certificationRecordsComplete` checks real records, and that `suspendCertification` and `reinstate_certification` flip persisted status. Check that a failed audit reduces status rather than only emitting a notice, and that a false claim is caught.

8. **Cancellation, penalties and failure modes.** Verify lapsing a program, failing an audit and a false-claim suspension have defined, non-destructive outcomes, with `reinstate_certification` as the recovery path. Check a failed path cannot mint a premium, clear a suspension without cause or leave a charge with no certificate.

9. **Interaction with fields, herds, machines and staff.** Certification touches fields, herds and sale channels through records, not work orders or machine capacity. Verify no hidden dependency on labour, that enrolling does not silently mutate inventory, and that every sale outlet sees the same certification status so a premium cannot be claimed twice.

10. **Settlement, ledger and NAV.** Verify per-acre costs and certified premiums post once through `postLedgerEntry`, that cash and NAV reflect them at the same tick, and that `scoreFarmRun` counts the certification status and associated assets/liabilities. Check persistence across `runTick` and the year boundary.

11. **Standing and reputation.** Verify whether certification moves buyer standing or reputation bands; if it is standing-neutral beyond the premium, flag it explicitly. Check that any claimed standing effect has a live caller and that suspension visibly affects a channel where documented.

12. **Profit and repeatability.** Reconcile per-acre program cost plus audit risk against the certified premium across a fixed-seed season for at least one short-transition and one long-transition program. A second season must carry transition memory forward for organic. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after enrollment, audit, suspension, reinstatement and a certified sale, after `runTick` and across the year boundary; that incomplete-record, false-claim and wrong-phase paths fail safely; and that a fixed-seed 365-day run using certification reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/certifications.ts#certificationAuditFires`, `src/farmbench/engine/certifications.ts#auditCertificationsNight` — that seeded audits fire at the published probability and the Night caller actually runs them.
- `src/farmbench/engine/certifications.ts#certificationRecordsComplete`, `src/farmbench/engine/certifications.ts#suspendCertification`, `src/farmbench/engine/certifications.ts#resolveCertificationSale` — that completeness, false-claim suspension and certified-sale resolution consume and mutate persisted status.
- `src/farmbench/tools/registry.ts#exportToolSchemas` — that enrollment and `reinstate_certification` are provider-visible and that no `hire_inspector` tool is implied or shadow-registered.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry` — that audit outcomes are observable and costs/premiums settle once.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that certification status and money survive a tick and the year boundary without invariant breach.

## 5. Scope guardrails

Keep scope focused on the certification auditor relationship and the program systems that make it work. Do not audit the full marketing system, other specialists, every compliance regime or farm operations except where a certification directly depends on them (a record, an audit, a certified sale, a fee). Do not treat the farmer's home life, family or succession as in scope. If a documented element such as an audit probability or a premium is advisory-only or unwired, finding and documenting that gap — including the absent `hire_inspector` tool — is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/certification-auditor/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` and `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` are exported certification-evidence authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/certifications.ts`
Resolved (verified in current source; do not re-report as open):
- No stale finding was resolved: six programs, seeded audits, record-completeness suspension, reinstatement and certified-sale resolution were re-verified live.
Remaining caveat: There is no bookable inspector; duplicate certification records can still satisfy completeness and evade the audit (CERT-01 High); the audit-schedule readout lists per-day draws while the Night audit runs once per year; and local_csa needs an outlet flag. No runtime probe was performed.
