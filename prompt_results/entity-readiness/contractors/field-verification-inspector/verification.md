# Verification — Field verification inspector audit

## Method and persona

Source-only audit. Findings were formed from current `src/` reads before any
prior audit was consulted; prior reports were not used to establish status.
A fixed seed (`1`), `standard` ruleset, canonical opening and 365-day / 1,460-tick
horizon are recorded for every claim. No dispatcher probe, `bun test`, full check
chain, or live model provider was executed; **no runtime success is claimed**.
Committed reference artifacts are dated evidence, not proof of today's source.

| Parameter | Recorded value |
|---|---|
| Seed | `1` (source-level reasoning only) |
| Ruleset | `standard` |
| Opening scenario | canonical standard opening (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 4 phases per day / 1,460 ticks |
| Runtime re-probe | **Not authorized — not performed** |

## Documents read (contract §1)

Read (direct reads, non-test Markdown at `lat.md/` root, plus `README.md` and
`CHANGELOG.md`): `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
`navigation.md`, `providers.md`, `finance.md`, `finance-night.md`,
`information-programs.md`, `season-workflows.md`, `scheduler.md`, `scoring.md`,
`invariants.md`, `state-seams.md`, `entity-readiness-implementation.md`,
`provenance-integrity.md`, `compliance-trade.md`, `marketing-channels.md`,
`events-markets.md`, `enterprise-economics.md`, `validity-evidence.md`.
`plans/` and `deferred/` were not used to establish current status;
`lat.md/tests/**` and `lat.md/.cache/**` were excluded. `lat search` returned no
results in this environment, so `lat locate`/direct reads were used instead.

## Shared source authorities inspected

| Concern | Source-verified authority |
|---|---|
| Tool registry / duplicate guard | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` (throws on duplicate at module load), `#findTool`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas` |
| Dispatcher guards | `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` (uses `validationInputSchema ?? inputSchema`) |
| Ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` (balanced posting, `POST-` sequence), `#accountBalanceCents`, `#assertLedgerBalanced` |
| Scoring / NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`, `SCORING_POLICY_HASH` |
| Tick | `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`, `assertStateInvariants` on validated ticks |
| Invariant hub | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (delegates per-domain checks) |
| Observation | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts#buildObservationContext/#buildObservationTail`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Season horizon | `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` = 365; 4 phases/day, 1,460 ticks |

## Entity-specific source files and symbols inspected

- `tools/registry/scheduler.ts#verify_field#schedulerToolEntries`
- `tools/registry/advanced-systems.ts#verifyEcosystemTool`
- `engine/verification.ts#VERIFY_CHECK_OPERATIONS`
- `verification.ts#evaluateVerificationCheck#recordVerificationOutcome#verificationFieldsFor`
- `scheduler.ts#verify_field`
- `verification.ts#VERIFY_MIN_CONDITION#DIG_MIN_SKILL#BIN_PROBE_MOISTURE_LIMIT_PCT#evaluateVerificationCheck`
- `verification.ts#verificationKey#verificationOutcomeFor#currentVerificationOutcomes`
- `tools/registry/scheduler.ts#verify_field`
- `verification.ts#verificationKey`
- `tools/registry/scheduler.ts:770-790#verify_field`
- `engine/scheduler/capacity.ts#capacityResourcesForState`
- `verification.ts#CLEAN_AUDIT_CREDIT_CENTS#verificationFieldsFor#cleanAuditCreditCents`
- `scheduler.ts:892-915`
- `verification.ts#evaluateVerificationCheck#verificationReadingsForOrder#verificationResourcesForOrder#VERIFY_CHECK_OPERATIONS`
- `advanced-systems.ts#verifyEcosystemTool`
- `foundation-seams.ts#COMBINE_BOUNDS#SPRAYER_BOUNDS`
- `verification.ts#verificationOutcomeFor#recordVerificationOutcome`
- `scheduler-verification.ts#priceMissingRecord`
- `verification.ts#verificationReadingsForOrder`
- `operations-log.ts#fileOperationsLog`
- `verification.ts#recordVerificationOutcome`
- `ledger.ts#postLedgerEntry`
- `scoring.ts#environmentalQualityBreakdown#scoreFarmRun`
- `verification.ts#verificationFieldsFor`
- `lat.md/compliance-trade.md#Chain audit and verification`
- `verification.ts#verificationKey#recordVerificationOutcome`
- `scheduler.ts:814-837`
- `invariants-extra.ts#assertVerificationState`
- `invariants.ts#assertStateInvariants`
- `tick.ts#runTick`

All citations were re-derived from current source; line numbers quoted in findings refer to the files as read for this audit.

## Evidence labels used in this folder

- **source-verified** — read directly from the cited current source file/symbol.
- **source-derived** — arithmetic or control-flow consequence of source, not executed.
- **committed-artifact** — dated file (e.g. reference baseline); not runtime proof.
- **historical** — prior audit/report, preserved only as a pointer, never as status.
- **runtime-probed** — none. No probe was run or claimed.

## Checks performed

- Exact symbol locations re-derived from current `src/` (line numbers and owners noted in findings).
- Single-registration / duplicate-name guard checked via `TOOL_BY_NAME` construction.
- Dispatcher validation path checked: `validateToolArgs` uses `validationInputSchema ?? inputSchema`.
- Ledger balance, cash recomputation, invariant hub and tick ordering checked at shared seams.
- Success and rejection branches traced to a persisted state write or to an explicit no-op.
- Callers searched for every named helper; helpers without a live caller are recorded as findings or caveats.

## Checks explicitly not performed

- No fixed-seed public-dispatcher probe (operator authorization not given).
- No `bun test`, `bun run check`, catalog/architecture/API gates, or reference replay.
- No live provider, no season run, no harvest-window feasibility simulation beyond source arithmetic.
- No modification of source, tests, configuration, `lat.md/`, golden/reference artifacts or other audit folders.

## Contradictions with the prompt's a-priori claims

- The credit's 'pays only when every gate is clean' is true per latest outcome, not per check history (H-1).
- Verification is standing-neutral on pass but not on fail: spray-card ISSUE docks neighbour standing.
- The prompt's eight check kinds are correct; the design doc's six are stale.
