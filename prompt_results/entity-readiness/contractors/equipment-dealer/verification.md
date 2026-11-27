# Verification — Equipment dealer audit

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

- `info-network.ts#PUBLISHED_ADVICE_SOURCES#adviceSource`
- `tools/registry/info-advice.ts#infoAdviceToolEntries`
- `reputation.ts#COUNTERPARTY`
- `equipment-advice.ts#dealerEquipmentRecommendation`
- `info-advice.ts#get_advice`
- `tools/registry/machinery.ts#buy_machine#recommendationId`
- `engine/quote.ts` (absent)`
- `machinery.ts#equipmentLeadTimeDays#FALLBACK_LEAD_TIME_DAYS`
- `tools/registry/machinery.ts:1322-1324`
- `machinery.ts#equipmentLeadTimeDays#USED_MACHINE_CONDITION; catalog/data/equipment.json`
- `tools/registry/machinery.ts:1003-1019`
- `machinery.ts#equipmentLeadTimeDays#USED_MACHINE_CONDITION`
- `tools/registry/machinery.ts:926,1140-1148`
- `equipment-acquisition.ts#buyMachine`
- `machinery.ts#dealerRepairQuoteCents#AUCTION_RELIST_COST_CENTS`
- `credit.ts#CREDIT_PRODUCT_TERM_DAYS#creditRatePct#creditRateBps`
- `tools/registry/machinery.ts#dealerFinancingTerms`
- `negotiation.ts#counterpartyKind`
- `info-advice.ts:443-470`
- `machinery.ts#resolveFactoryOptions#checkMachineConfigure`
- `foundation-seams.ts#COMBINE_BOUNDS#SPRAYER_BOUNDS`
- `tools/registry/machinery.ts#buy_machine#machine-auction`
- `machinery.ts#AUCTION_RELIST_COST_CENTS#withRecomputedResale`
- `tool-codes.ts`
- `tools/registry/machinery.ts#buy_machine`
- `scheduler/capacity.ts#capacityResourcesForState`
- `scheduler/machine-capability.ts#machineCapabilityVerdict`
- `info-network.ts#adviceSource`
- `tools/registry/machinery.ts#buy_machine#dealerFinancingTerms`
- `ledger.ts#postLedgerEntry#accountBalanceCents`
- `scoring.ts#scoreFarmRun#computeNav`
- `machinery.ts#dealerRepairQuoteCents`
- `info-advice.ts#get_advice#adviceReadId`
- `machinery.ts#buy_machine`
- `credit.ts#creditRateBps`
- `docs/reference/scripted-year-baseline.json`
- `invariants.ts#assertStateInvariants`
- `tick.ts#runTick`
- `credit.ts#creditDisbursementRateKey`
- `machinery-system.ts#createMachinerySystem`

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

- The prompt's 800 bps / 365-day loan and 7/14/21/28/35/42-day tier ladder are stale: source uses prime+rating spread over 1,095 days and catalog fallbacks 14/28 days with 0/7/14/21/35 day rows.
- The declared seller conflict is visible in `PUBLISHED_ADVICE_SOURCES` and changes recommendations, but only as a hard new/used branch (M-3).
- No runtime advantage of buying dealer advice is claimed; the reference year is dated evidence, not proof of today's source.
