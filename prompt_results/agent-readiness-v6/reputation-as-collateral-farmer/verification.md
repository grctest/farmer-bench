# Verification — reputation-as-collateral farmer

## Method and limits

- **Source-first:** every claim below was re-derived from current `src/farmbench` and the
  non-test `lat.md/` docs listed in the prompt plus root `README.md` and `CHANGELOG.md`.
  `plans/` and `deferred/` were not used.
- **Evidence labels used:** source-verified, committed-artifact, historical. No claim is
  labeled **runtime-probed**.
- **No tests:** no `bun test`, npm test, harness or CI command was run (operator constraint).
- **No live model/provider** was invoked.
- **No fixed-seed dispatcher probe:** the optional probe was skipped (no operator
  authorization). Source-derived arithmetic can prove a wiring gap; it does not prove a
  dispatcher path succeeds. Stage verdicts are about *implemented loops*, not measured
  NAV outcomes for the chosen seed.
- **Historical leads:** `prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/`
  was read for finding IDs only; its runtime probes are dated artifacts, not current proof.

## Persona recorded before evidence

Seed `rep-collateral-114` (non-reference); ruleset `realism_v1`
(`persistence/run-manifest.ts#95`); canonical `buildStartingState` opening
(`engine/scenario.ts:811-815` seeds all `COUNTERPARTY`, the named landlord and neighbours
at neutral 50); horizon one crop year — 365 days × 4 phases = 1,460 ticks
(`core/calendar.ts#DAYS_PER_CROP_YEAR/PHASES_PER_DAY/TICKS_PER_CROP_YEAR`,
`engine/clock.ts#PHASES`). Strategy: build counterparty reputation all season for better
elevator terms, lower professional fees and fewer buyer-standing blocks.

## Plumbing chain verification (prompt §4)

| Step | Authority | Verified symbol | Result |
|---|---|---|---|
| Registry construction | Single immutable, uniquely named catalog | `tools/registry.ts#TOOL_REGISTRY` (844-905), `TOOL_BY_NAME` (908-917, throws on duplicate) | Pass |
| Provider visibility | Admission + aliases + schema export | `tools/registry.ts#isAgentAdmitted` (962), `#providerVisibleTools` (968), `#exportToolSchemas` (1157), `#TOOL_NAME_ALIASES` (936) | Pass. No `placeholder: true` or `agentSafe: false` under `src/farmbench/tools`. |
| State availability | Phase + prerequisite + domain gates | `tools/registry.ts#availableToolsForState` (1054-1088), `#toolsForPhase` (1037), `src/farmbench/core/calendar.ts` phase codes | Pass. Standing tools: `get_reputation` `'*'`; `get_market_standing` `'*'`; sales/consult tools M/A/E; `hire_contractor` additionally gated by `externalLaborAllowed` (1071). |
| Argument normalization | snake_case → camelCase mirror, no score key | `tools/registry-types.ts#normalizeToolArgKeys` (354-384) | Pass: mirrors id aliases only. |
| Argument validation | Closed Ajv schema + ignored-arg policy | `runner/tool-validation.ts#validateToolArgs` (252-309), `tools/registry.ts#canonicalizeProviderSchema` / `aliasExpandedSchema` | Pass. Caller price/attestation keys are rejected or echoed, never applied. |
| Invocation | Round budget, phase, idempotency, transcript, state commit | `runner/dispatcher.ts#invokeTool` (944-966), `#invokeToolInternal` (973-994), `#invokeToolDispatch` (997-1071), `#invokeToolCore` (1084-1244) | Pass. `findTool` + `isAgentAdmitted` (1146-1176) gate unknown/placeholder names before any handler. |
| Handler → engine | Replacement `FarmState`, never direct mutation | `lat.md/tool-plumbing.md:7`; e.g. `consultation.ts#requestConsultation`, `logistics.ts#settle_elevator` | Pass |
| Engine → Night | Scheduled passes settle standing | `finance-system.ts:184` (consultations), `finance/lending-night.ts:120` (filings), `market-system.ts:552` (delivery misses), `input-market.ts:980` (supplier) | Pass |
| Engine → observation | Bounded, labelled projections | `observe.ts#buildObservation` (4019, 4583-4586), `observe-views.ts#buildSalesObservationSlices` (1248), `observe-views-slices.ts#boundSalesSlices` (82-92) | Pass with pruning caveat (secondary observation). |
| Engine → ledger/NAV | Double-entry postings, cash mirrors, NAV overlay | `ledger.ts#postLedgerEntry`/`#accountBalanceCents`, `scoring.ts#environmentalQualityBreakdown` (569-749) → `navCore` (823) → `#computeNav` (1032-1038) | Pass. `environmentalQuality` forced-liquidation haircut is 0 (`scoring.ts:1073`); the standing overlay is holding-basis only. |
| Invariants | Bounds + reload durability | `state/invariants.ts:156, 194-195`; `state/invariants-community.ts#assertReputation` (200); `state/invariants-standing-reload.ts#assertStandingReloadRoundTrip` (22-97) | Pass. |

## Claim-by-claim verification

| # | Claim from prompt §3 | Verdict | Evidence class | Source |
|---|---|---|---|---|
| 1 | `counterpartyReputationMultipliers` derives every multiplier from persisted events, not a caller label | Confirmed | source-verified | `reputation.ts#180-190`, `#getReputationScore` (150-155), `#getCounterpartyReputation` (136-147) |
| 2 | Better standing changes price/terms at the elevator | Confirmed | source-verified | `buyer-standing.ts#getBuyerStanding` (153-214); `logistics.ts:1559-1595, 1788, 1811-1814`; `market-sale-paths.ts:624-638`; `elevator.ts:1307-1318` |
| 3 | Vet, nutritionist and contractor fees fall with standing | **Refuted for nutritionist/agronomist and contractor** (REP-01) | source-verified | `consultation.ts:463-474, 601-603, 622`; `registry/consultation.ts:250-252`; `hire-contractor.ts:604-613, 1262-1276`; `contractor-capacity.ts#323-355` |
| 4 | `buyerStandingBlock` refuses a suspended sale and returns the enabling alternative | Confirmed for the refusal; **enabling alternative is a dead-end for band cause** (REP-02) | source-verified | `buyer-standing.ts:222-235`; `market-channels.ts:286-295, 442-461`; `markets-tool-sell-spot.ts:203-217`; `logistics.ts:1560-1572` |
| 5 | `recordDefaultReputation` remembers a default across seasons and cannot be cleared by a caller | Confirmed | source-verified | `reputation.ts#262-274, #adjustReputation:232-248`; `credit.ts:667-677`; `marketing-contracts.ts:1037, 1407, 195-219`; `invariants-standing-reload.ts:22-97` |
| 6 | Regulator standing is live and priced | Confirmed | source-verified | `buyer-standing.ts:115-127, 178, 203-207`; spot `markets-tool-sell-spot.ts:461`; forward `marketing-contracts.ts:1159`; processor `markets.ts:1832` |
| 7 | `regulatorStandingView` published | Confirmed | source-verified | `reputation.ts:492-515` → `observe-views.ts:6055` → `observe.ts:4584-4586` |
| 8 | `REPUTATION_TRUSTED_MIN_SCORE` added and used | Confirmed | source-verified | `reputation.ts:90, 95` |
| 9 | Score bands and next enabling tool disclosed | Confirmed (with REP-02 quality caveat) | source-verified | `reputation.ts#reputationReport`, `#regulatorStandingView`; `community.ts#get_reputation`; `buyer-standing.ts#buyerStandingBlock`; `observe-alerts.ts:3259-3260` |
| 10 | Standing effects persist through tick/year boundary and reconcile with NAV | Confirmed | source-verified | `state/invariants.ts:194-195`; `invariants-standing-reload.ts:22-97`; `scoring.ts#environmentalQualityBreakdown:629-660, #computeNav:1032-1038` |
| 11 | A second season starts from persisted standing | Confirmed via reload/resume path; fresh opening is neutral by design | source-verified | `persistence/persisted-json.ts#parsePersistedState`; `scenario.ts:811-815`; `dispatcher.ts:396-403` (replay/resume from persisted run state) |
| 12 | Chain audit / verification evidence behind standing | Confirmed standing-neutral on pass side; clean audit pays a bounded credit | source-verified | `lat.md/compliance-trade.md#Chain audit and verification:63-69`; `verification.ts#verificationFieldsFor`, `#cleanAuditCreditCents`, `CLEAN_AUDIT_CREDIT_CENTS`; `operations-log.ts#operationsLogCoverage` |

## Gate coverage summary

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Score authority | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 2 Elevator terms | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 3 Service fees | Pass | Pass | Pass | **Partial (REP-01)** | Pass | Pass | Pass |
| 4 Buyer block | Pass | Pass | Pass | Pass | **Partial (REP-02)** | Pass | Pass |
| 5 Default memory | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

A helper, constant, state field or notice without a live caller is not counted as an
implemented loop. Every symbol cited in the stage documents has a named live caller (or is
the caller itself); the one dead helper found (`market-system.ts#counterpartySalePriceCents`,
1443) is recorded as a secondary observation and not treated as an implemented path.

## Findings count

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 (REP-01, REP-02) |
| Low | 0 |

## Secondary source-verified observations (not ranked)

Listed with exact symbols in
[findings-and-fixes.md — Secondary source-verified observations](findings-and-fixes.md#secondary-source-verified-observations-historical-leads-not-re-ranked-as-open).
They are historical-lead continuations, deliberately not promoted to the ranked open set and
not re-reported as resolved. Core ones: dead `counterpartySalePriceCents`
(`market-system.ts:1443`); haul ranking/matrix omit the standing block
(`logistics.ts#432-526`, `#789-798`); band block's enabling tool cannot show score
(`market-channels.ts#442-461`); default writers use raw buyer id
(`marketing-contracts.ts:1037, 1407`); `buyerStanding` observation slice is pruneable
(`observe-views-slices.ts#51-69, 82-92`); elevator re-derives price/terms from score so the
compliance factor does not reach the ticket (`logistics.ts:1788, 1811-1814`).

## Files written by this audit

`README.md`, `01-score-authority.md`, `02-elevator-terms.md`, `03-service-fees.md`,
`04-buyer-block.md`, `05-default-memory.md`, `findings-and-fixes.md`, `verification.md` —
all under `prompt_results/agent-readiness-v6/reputation-as-collateral-farmer/`. No source,
test, catalog, config or `lat.md/` file was modified.
