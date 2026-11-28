# Verification — Field verification inspector re-run

## Method and persona

Source-only re-audit against current `src/`. Stale finding claims were re-verified one by one; resolved claims are relabeled FIXED rather than reported as open gaps. Prior reports were used only to preserve finding IDs and probe ideas, never to establish current status. No fixed-seed dispatcher probe, `bun test`, full check chain, or live model provider was run; **no runtime success is claimed**. Committed artifacts are dated evidence, not proof of today's source.

| Parameter | Recorded value |
|---|---|
| Seed | `1 (fixed; used only for source-level control-flow/arithmetic reasoning)` |
| Ruleset | `standard` |
| Opening scenario | canonical standard opening (CANONICAL_OPENING_ID) |
| Horizon | 365 days / 4 phases per day / 1,460 ticks |
| Runtime re-probe | Not authorized — not performed |

## Documents read (contract §1)

Direct reads of non-test Markdown at `lat.md/` root plus `README.md` and `CHANGELOG.md`, treating `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current implementation map. Domain docs consulted included providers.md, information-programs.md, compliance-trade.md, enterprise-economics.md, finance.md, finance-night.md, machinery-labor.md, livestock.md, livestock-systems.md, marketing-channels.md, scheduler.md, scoring.md, invariants.md, state-seams.md, entity-readiness-implementation.md and validity-evidence.md. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. `lat search` returned no results in this environment, so `lat locate` and direct reads were used.

## Shared source authorities inspected

| Concern | Source-verified authority |
|---|---|
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads each tool entry once; `#TOOL_BY_NAME` (registry.ts:635) throws on a duplicate name at module load, so no shadow registration survives. `#providerVisibleTools` (:736) and `#availableToolsForState` (:714) gate provider visibility and phase; `#findTool` (:674) resolves aliases. |
| Dispatcher / schema | `src/farmbench/runner/dispatcher.ts#invokeTool` → `tool-validation.ts#validateToolArgs` uses `validationInputSchema ?? inputSchema`; `normalizeToolArgKeys` applies aliases; `registry.ts#exportToolSchemas` (:802) publishes the provider-facing closed schema. |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (:141) makes a balanced posting; `#accountBalanceCents` (:203) derives cash from the ledger; `scoring.ts#scoreFarmRun` (:968) / `#computeNav` (:757) consume that cash. |
| Tick / invariants / observation | `src/farmbench/engine/tick.ts#runTick` (:80) runs the canonical system order and calls `state/invariants.ts#assertStateInvariants` (:106); `observe.ts#buildObservation` (:2377) with `observe-views`/`observe-alerts#noticeEnablingTool` publishes state and next enabling tool. |

## Entity-specific source inspected

`engine/verification.ts#evaluateVerificationCheck#currentVerificationOutcomes#verificationFieldsFor#recordVerificationOutcome#cleanAuditCreditCents; state/foundation-seams.ts#VERIFY_CHECK_KINDS#COMBINE_BOUNDS#SPRAYER_BOUNDS; tools/registry/scheduler.ts#verify_field`

## Checks performed

- Every stale finding re-derived from current symbol locations; line numbers in findings refer to files as read on this re-run.
- Single-registration / duplicate-name guard checked via `TOOL_BY_NAME`; provider schema checked via `exportToolSchemas` with `validationInputSchema ?? inputSchema`.
- Callers searched for every named helper; a helper or new module without a live caller is reported as a finding (e.g. equipment-dealer H-1 residual).
- Success and rejection branches traced to a persisted write or explicit no-op; fee/fine postings checked against `postLedgerEntry` and cash recomputation.
- Stale findings resolved by source edits in recent commits are separated under 'Now-fixed items'; none is counted as an open gap.

## Checks explicitly not performed

- No fixed-seed public-dispatcher probe (operator authorization not given).
- No `bun test`, `bun run check`, catalog/architecture/API gates or reference replay.
- No live provider, season run or harvest-window feasibility simulation.
- No modification of source, tests, config, `lat.md/`, prompts, golden/reference artifacts or folders outside the assigned deliverable folders.

## Evidence labels used in this folder

- **source-verified** — read directly from the cited current source file/symbol.
- **source-derived** — arithmetic or control-flow consequence of source, not executed.
- **committed-artifact** — dated file, not runtime proof.
- **historical** — prior report, preserved only as a pointer, never as status.
- **runtime-probed** — none. No probe was run or claimed.

## Contradictions with stale claims

- H-1: Clean-audit credit let a later PASS supersede an ISSUE — FIXED — source-verified — `engine/verification.ts#verificationFieldsFor:808-846` now computes `openIssue` over the crop year and only treats an ISSUE as cleared when a later record for the same workOrderId/checkKind carries `reworkComplete === true`; it also checks `yearMissingRecords` and all outcomes PASS. `cleanAuditCreditCents:851-852` is gated on that auditReady result, so an unsubstantiated recheck no longer mints the 5,000c credit.
