# Prompt: neighbour orchard (Orchard Ridge) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: `neighbour-orchard` (neighbour orchard (Orchard Ridge), farm)**. The question is whether **this one stakeholder** is simulated end to end: a real catalog id or reputation key (45 acres of pumpkin at 1.2 km east with `sensitive_crop: true`), discovery and interaction, standing that changes price/terms, spatial and reputation consequences, observation and economics.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/community-welfare.md` — Neighbours, reputation and community standing.
- `lat.md/land-water.md` — Landlords and leases; water bodies and neighbours.
- `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md` — Buyers, processors and regulators.
- `lat.md/finance-night.md`, `lat.md/scoring.md` — Reputation effects on price, terms and standing.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Interaction and reputation tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for neighbour orchard (orchard ridge) is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season that interacts with `neighbour-orchard`. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent discovers the stakeholder, completes the documented interaction, watches standing and verifies the consequence. The stakeholder is reputation and relationship state, not a persona with a home life.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for neighbour orchard (orchard ridge)

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these stakeholder-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and catalog.** The stakeholder is `neighbour-orchard` (neighbour orchard (Orchard Ridge), farm). Verify the catalog record or reputation key exists with 45 acres of pumpkin at 1.2 km east with `sensitive_crop: true`, that `COUNTERPARTY`/`recordCommunityReputation` or the neighbour catalog exposes `neighbour-orchard`, and that its state is persisted rather than a hard-coded display name.

2. **Discovery and interaction.** Verify the agent can discover `neighbour-orchard` through the relevant observation/status tool and initiate the documented interaction (a neighbour exchange, a lease with the lessor, a processor sale, a regulator compliance event, an input-supplier purchase) through a public tool.

3. **Standing and effect.** Verify `DEFAULT_REPUTATION_SCORE = 50`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier` and `adjustReputation` change real price, terms or service fees from `neighbour-orchard`'s persisted standing, not a caller label.

4. **Spatial and setback interaction.** A spray near this sensitive pumpkin crop must respect the drift/buffer seam Verify the interaction tool uses the neighbour's `distance_km`, `bearing`, `sensitive_crop` or `water_body` flags where the documented seam requires them (drift, water setback, donation or lease notice).

5. **Reputation consequences.** Verify `recordCommunityReputation` (`neighbour:<id>`), `recordWelfareReputation` (processor), `recordViolationReputation` (regulator) or `landlordReputationKey` (lease → `landlordId`) record the right key and that a later interaction reads the updated standing.

6. **Observation and alerts.** Verify the relevant status tool and `buildObservation` disclose `neighbour-orchard`'s standing band, distance/bearing where relevant and the next enabling tool; a hidden standing change is agent friction.

7. **Failure modes and recovery.** Enumerate a missing counterparty key, an out-of-range standing, a blocked sale on low standing, a missed lease notice and a caller-forged band. Verify each rejection is specific, non-destructive and recoverable.

8. **Profit, invariants and repeatability.** Reconcile a fixed-seed year of interactions with `neighbour-orchard` through any price/term change and reputation movement, repeat a second season to prove standing persists, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/data/community/neighbours.json`, `src/farmbench/catalog/data/community/landlords.json`, `src/farmbench/engine/reputation.ts#COUNTERPARTY` — that `neighbour-orchard` is a real catalog id or counterparty key.
- `src/farmbench/engine/reputation.ts#reputationBand`, `#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#adjustReputation`, `#recordCommunityReputation`, `#landlordReputationKey` — that standing is persisted and consequential.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that standing and effects survive the tick.

## 5. Scope guardrails

Keep scope on the single `neighbour-orchard` stakeholder and its reputation/land interaction. Audit crops, fields, sprayers and leases only where an interaction with `neighbour-orchard` directly depends on them. Workers are treated strictly as working capacity; a neighbour's home life is out of scope. For `neighbour-orchard`: 45 acres of pumpkin at 1.2 km east with `sensitive_crop: true`.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/neighbour-orchard/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/community.ts#DRIFT_KIND_MAX_DISTANCE_KM`, `src/farmbench/engine/community.ts#neighbourWithinDriftDistance`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, and certification gates.
- FOR-01 is refined by `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`: a high-scoring foreman can override a failed critical review instead of owner-only.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: NO-M1 (Critical: the lend/return equipment loop mints unbounded cash and standing), NO-M2 (borrowing charges cash but delivers no machine), NO-M3 (the bare neighbour id reports a fabricated neutral score), NO-M4 (the pre-spray drift check ignores which field is sprayed), NO-L1..L2 remain open in the matching audit; re-verify before closing. No runtime probe was performed.
