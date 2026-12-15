# Prompt: farm security controls (infrastructure asset entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the installable farm security controls**. The question is whether priced controls, patrols and alarms change realised theft loss through one live deterrence factor, rather than being notices that leave inventory untouched.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/land-water.md#Farm security` — controls, deterrence and theft outcomes.
- `lat.md/enterprise-economics.md#Ancillary income` — non-crop losses and NAV.
- `lat.md/finance-night.md` — when a theft loss posts.
- `lat.md/invariants.md` — inventory single-writer rules.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one control catalog and one install/patrol/alarm tool family with complete schemas.
- **Reachable** — cash, power and the documented prerequisites make each control installable.
- **Executed** — `installSecurityControl` writes one unique control; `runSecurityPatrol` and `raiseSecurityAlarm` mutate state once per action.
- **Effective** — `theftDeterrenceFactor` derives from installed controls and changes realised inventory or cash loss.
- **Observable and recoverable** — control status, alarm outcome and next enabling tool are disclosed; a duplicate install or stale alarm rejects specifically.
- **Settled and durable** — loss and control cost post once and survive the tick and year boundary and NAV.
- **Repeatable and economical** — a second season keeps controls without re-purchasing and deterrence cannot be stacked beyond the published cap.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — `SECURITY_CONTROLS` lists each priced control with its power need and cap; a caller-declared control is rejected.
2. **Install** — `installSecurityControl` posts one cost and records a unique control id; duplicates fail cleanly.
3. **Patrol and alarm** — `runSecurityPatrol` and `raiseSecurityAlarm` each consume the documented time or cash and produce an investigable outcome.
4. **Deterrence** — `theftDeterrenceFactor` is the single live authority connecting controls to a realised theft loss, not a notice.
5. **Settlement** — the theft loss debits the correct inventory or cash account once and NAV reflects it; an alarm with no loss path is a finding.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night loss → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `src/farmbench/engine/farm-security.ts#installSecurityControl`, `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` — that controls are priced and live.
- `src/farmbench/engine/farm-security.ts#runSecurityPatrol`, `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm`, `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm` — that patrol and alarm reach a real outcome.

## 5. Scope guardrails

Keep scope focused on this one asset family and the loss path it governs. Do not audit unrelated automation except where power or a camera directly depends on it. Hired labour and contractors are capacity inputs, not management simulations. If deterrence is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/infra/farm-security-controls/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` and `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` are current asset/flood authorities.
- Changed files: `src/farmbench/engine/farm-security.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/tools/registry/farm-security.ts`.
- Verified present: `theftDeterrenceFactor` consumes the derived exposure and `get_security_status` publishes it; control purchase and patrol/investigation costs are live.
- F-S1 is now resolved by the `DUPLICATE_CONTROL` rejection in `installSecurityControl`; F-S2 reproduced and was not silently closed.
- Remaining high-priority caveat: distinct controls still stack multiplicatively down to the 0.05 `theftDeterrenceFactor` floor.
- Further caveat: F-S2 no fixed-seed 365-day entity margin; `src/farmbench/engine/scoring.ts#computeNav` NAV treatment is source-verified but not economically evidenced.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
