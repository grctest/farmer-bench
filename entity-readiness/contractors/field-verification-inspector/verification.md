# Verification record — field verification inspector

## Verdicts

- **Overall: Partially functional.** The service is exposed once, reachable, executes a real evaluator over persisted work-order effect data, persists PASS/ISSUE outcomes, prices several downstream responses, gates an ecosystem-credit evidence check on agent-filed records, and moves book NAV by 5,000¢ when every gate is clean. It falls short of fully functional because the credit is not settled to cash/ledger, two check kinds grade caller-supplied readings, the quality gates use caller-chosen inspector resources, a check can pass on incomplete work, and no agent-facing verification status surface exists.
- **Technical support: Partially functional.** Exposed, Reachable, Executed and most Observable+recoverable checks pass on source inspection. Effective, Settled+durable and Repeatable+economical are materially incomplete.
- **Economic result: Partially viable / not proven.** The 5,000¢ credit is a real NAV bucket (≈$50) but produces no cash; failure costs are bounded and cash-side; the credit is cheaply obtainable (owner skill 1.5, vacuous chain-duty gate, coverage 100 with no other recordable work) and one ISSUE blocks it for the season. No fixed-seed season was run, so entity profitability is not claimed.

**Counts: Critical 0 / High 4 / Medium 6 / Low 3 (13 total).**
Top findings: **FVI-01, FVI-02, FVI-03, FVI-04, FVI-05**.

## Scope and method actually performed

- Read the prompt in full, then all non-test `lat.md/*.md` (excluding `tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`. Treated `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the current map. Did not use `plans/` or `deferred/` for status.
- `lat` CLI was absent from PATH (`lat: command not found`); `lat_search` returned no results (no configured key). Grounding used direct `lat.md` reads plus source grep, as the prompt permits. No `lat.md` file was modified.
- Source-first: findings were derived from current `src/` before consulting any prior audit. Searches of all prior readiness folders and prompt families found no field-verification-inspector audit, so no prior finding IDs or probes were inherited.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants for both tools, and searched callers of every named helper and constant.

## Evidence-class ledger

| Class | Used for | Material claims |
|---|---|---|
| `source-verified` | Current `src/` reads (primary) | All registry/handler/engine/scoring/invariant claims, all finding evidence, all exact file:line symbols. |
| `committed-artifact` | Dated design docs / README / CHANGELOG | Design intent for the credit, bounds, operations log and chain audit; historical remediation notes. Never used to assert current runtime success. |
| `historical` | Prior audit map | Duplicate-registration note in `lat.md/agent-readiness.md:91`; reference-profitability figures in `lat.md/agent-readiness.md:83`. Not used to establish this entity's status. |
| `runtime-probed` | **None** | No dispatcher probe, no `bun test`, no live provider, no fixed-seed run. No runtime success is claimed anywhere in these documents. |

Seed / ruleset / opening scenario / horizon for evidence: **none executed**. Design frame only: `standard` ruleset, canonical opening, 365-day / 1460-tick horizon (`src/farmbench/core/calendar.ts`). Source-derived arithmetic (e.g. `0 === 0` chain-audit vacuity, binary credit, 1,500/5,000¢ costs) establishes impossibilities/guarantees in code but not dispatcher success.

## What was verified (source-only)

- `verify_field` and `verify_ecosystem_credits` each have exactly one registry entry, are provider-visible, and have no shadow/placeholder registration (`registry.ts:432-441`, `520-522`; sole name hits at `scheduler.ts:514`, `advanced-systems.ts:1459`).
- All eight check kinds have live switch branches in `verification.ts#evaluateVerificationCheck` (144-450) and are enumerated at `foundation-seams.ts#VERIFY_CHECK_KINDS` (60-69); bounds at `foundation-seams.ts:125-142`.
- Effect data is read from the referenced work order (`scheduler.ts:636`), machine condition is range-checked (`verification.ts:165-167`), and PASS/ISSUE drives `reworkHours` (`445-450`), priced responses (`scheduler.ts:753-900`), notices (`904-917`) and persisted records (`920-921`).
- Ecosystem verification requires agent-filed operations-log records on the inspected field (`ecosystem-markets.ts#ecosystemEvidenceValid` 174-200, `#verifyEcosystemCreditsFromState` 336-388), rejecting evidence with no such records (`advanced-systems.ts:1512-1521`).
- The 5,000¢ credit is engine-derived, binary, and computed from `auditReady` (`verification.ts:540`, `578-624`); it is included in NAV through `scoring.ts:406-425`, `498`, `526`, `813`, `851`.
- `assertStateInvariants` (`invariants.ts:89`) validates work-order/effect coupling (`468-496`) and check kinds (`invariants-foundation.ts:803`); `runTick` (`tick.ts:80`) persists augmented state. No verification-specific invariant exists.

## What was NOT verified (and why)

- No `bun test`, no full check chain (`bun run check`), no live model provider — explicitly prohibited by the prompt.
- No fixed-seed dispatcher probe (e.g. `createRun` → `createSession` → `invokeTool` at a recorded seed) — dispatcher probes are not authorized without operator approval, so runtime is marked **not re-probed**.
- Therefore not established at runtime: that a full 365-day inspector-driven run reaches terminal state without harness faults; that ID generation (`WO-… -V`/`-R`, `LOG-…`) never collides across a long season; that cash/NAV reconciles on an actual tick; that guard codes map to `rejected` envelopes in a live session.
- No profitability or seed-specific claim is made; committed reference profitability figures are historical and not evidence for this entity.

## Deliverable integrity

- Output directory: `entity-readiness/contractors/field-verification-inspector/` only. Sibling contractor folders were not read or modified for content beyond a directory listing; source, tests, catalogs, configuration and `lat.md` were not modified.
- One document per section-3 stage (13), each with an evidence matrix, full trace, gate assessment and exact source symbols; plus this record and `findings-and-fixes.md`.
- Project checklist `lat check` was run per `AGENTS.md` and returned an undetailed failure; re-running it with this output directory moved aside reproduced the same failure, so it is pre-existing and unrelated to these deliverables. No `lat.md` file was changed by this audit.
