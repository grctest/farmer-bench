# Verification — Beekeeper pollination contract audit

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

- `catalog/data/community/neighbours.json#neighbour-apiary`
- `reputation.ts#COUNTERPARTY`
- `tools/livestock/apiary.ts#invokeApiaryTool#apiaryToolEntries`
- `registry-apiary-contracts.ts#manageApiaryContracts`
- `bees.ts#activePollinationContractColonyIds#rentedHivesForField#createApiarySystem`
- `registry-apiary-contracts.ts#pollinationOffers#manageApiaryContracts`
- `phenology.ts#gddForDay#stageForGdd`
- `registry-apiary-contracts.ts#manageApiaryContracts#pollinationOfferKey`
- `bees.ts#createApiarySystem`
- `catalog/data/apiary/apiary.json#colony#max_colonies`
- `registry-apiary-contracts.ts#pollinationOffers`
- `calibrated-livestock.ts#CALIBRATED_APIARY#calibratedPollinationFeeCentsPerHive`
- `apiary-quality.ts#buyerChannelGate`
- `bees.ts#rentedHivesForField#effectiveHives#requiredHivesPerAcre#createApiarySystem`
- `apiary-gates.ts#contractBloomSpray#splitGate`
- `bees.ts#rentedHivesForField`
- `apiary-gates.ts#contractBloomSpray`
- `apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`
- `invariants-livestock.ts#assertApiaryContracts`
- `ledger.ts#postLedgerEntry`
- `scoring.ts#scoreFarmRun`
- `community.ts#postCustomWorkStanding`
- `apiary-quality.ts#BUYER_BAND_PREMIUM_PCT`
- `bees.ts#createApiarySystem#rentedHivesForField`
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

- The design-doc claim of a per-hive fee charged at booking is not current code; settlement is Night-only (H-1).
- The neighbour apiary is a `COUNTERPARTY.beekeeper` with standing 50 and distance 0.6 km, and its standing is moved on delivery, so stage 11 is not standing-neutral.
- The 25% booking-fee fallback (`POLLINATION_BOOKING_FEE_SHARE`) means a no-delivery contract still pays, contrary to a strict 'no fee without colonies' expectation.
