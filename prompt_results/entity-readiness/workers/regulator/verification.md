# Verification — `COUNTERPARTY.regulator`

## Method and constraints

- Audit persona: seed `farmbench-audit-regulator-01`, ruleset `standard`, default home-place
  opening, horizon 365 days. Recorded as a **declared** persona; no runtime run was performed.
- Source-first: current `lat.md/*.md` (non-test), root `README.md` and `CHANGELOG.md` were read
  first; `plans/`, `deferred/` and `lat.md/tests/**`/`.cache/**` were excluded. Findings were
  derived from current source, not from the prior report.
- No `bun test`, full check chain, CI, live model provider or fixed-seed dispatcher probe was run
  (operator prohibition / no probe authorization). **Runtime behavior was not re-probed.**
- No source, test, catalog, config or `lat.md/` file was modified. Only the ten report markdown
  files in `prompt_results/entity-readiness/workers/regulator/` were written.

## Symbol resolution log (current tree)

Every prompt-named symbol was resolved by direct read/grep. "Live" means at least one caller in
the current source; "dead/advisory" is called out explicitly.

| Prompt symbol | Resolution | Evidence class |
|---|---|---|
| `reputation.ts#COUNTERPARTY` (`regulator`) | `reputation.ts:16–40`, key at 35 | source-verified |
| `reputation.ts#DEFAULT_REPUTATION_SCORE` | `reputation.ts:65` = 50 | source-verified |
| `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | `reputation.ts:90` = 85 | source-verified |
| `reputation.ts#reputationBand` | `93–100`, live from standing view, `get_reputation`, `getBuyerStanding`, scoring | source-verified |
| `reputation.ts#reputationPriceMultiplier` | `103–106`, live via `counterpartyReputationMultipliers`, `getBuyerStanding`, `regulatorComplianceFactor` | source-verified |
| `reputation.ts#reputationTermsMultiplier` | `109–111`, live via `counterpartyReputationMultipliers`/`getBuyerStanding` | source-verified |
| `reputation.ts#adjustReputation` | `196–249`, writer used by sale/default/MMP/violation paths; dedup at 209–224 | source-verified |
| `reputation.ts#recordCommunityReputation` | `444–458`, writes `neighbour:<id>` (453); caller exists in community paths | source-verified |
| `reputation.ts#recordWelfareReputation` | `423–441`, writes processor key | source-verified |
| `reputation.ts#recordViolationReputation` | `277–300`, −12/−4 at 283; callers: `compliance.ts:440,560`, `compliance-night.ts:107` | source-verified |
| `reputation.ts#landlordReputationKey` | `161–177`, live in `getCounterpartyReputation` (141–143) and `scoring.ts:655–659` | source-verified |
| `reputation.ts#regulatorStandingView` | `492–515`, live at `observe-views.ts:6055` and `observe.ts:4584–4586` | source-verified |
| `buyer-standing.ts#regulatorComplianceFactor` | `118–127`, live at `getBuyerStanding:178` | source-verified |
| `buyer-standing.ts#getBuyerStanding` | `153–214`, 10+ sale-outlet callers (see 04-effective.md) | source-verified |
| `compliance.ts#sweepComplianceFilings` | `316–449`, caller `lending-night.ts:120` | source-verified |
| `compliance.ts#auditComplianceFilings` | `478–562`, caller `lending-night.ts:125` | source-verified |
| `compliance.ts#sweepMmpDeadlines` | `628–781`, caller `lending-night.ts:126` | source-verified |
| `compliance.ts#complianceRequirements` | `919–1061`, caller `tools/registry/compliance.ts:749` (`get_nmp_status`) | source-verified |
| `compliance.ts#recordViolation` | `1064–1098`, called by spray-stop/loader writers | source-verified |
| `compliance-night.ts#inspectionLotteryNight` | `14–111`, caller `finance-system.ts:175` | source-verified |
| `observe.ts#buildObservation` | publishes `reputation`/`regulatorStanding` at 4583–4586 | source-verified |
| `tick.ts#runTick` | `98–119`, calls `assertSummaryInvariants` (109) and `assertStateInvariants` (117) | source-verified |
| `scoring.ts#scoreFarmRun` | prices neighbour standing (629–650) and landlord standing (655–659); no regulator NAV bucket | source-verified |
| `state/invariants.ts#assertStateInvariants` | calls `assertReputation` at 194 | source-verified |
| `state/invariants-community.ts#assertReputation` | `200–232`, score 0..100, integer counters | source-verified |
| `tools/registry.ts#TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | `133–213`, `968–970`, `1157–1200`, `1054–1088` | source-verified |
| `runner/tool-validation.ts#validateToolArgs` | `252–317`, uses `validationInputSchema ?? inputSchema` | source-verified |
| `registry-types.ts#normalizeToolArgKeys` | `330–370` (via `TOOL_ARG_ALIASES` at 270+); no `report_type` alias | source-verified |
| `runner/dispatcher.ts#invokeTool` / `invokeToolCore` | idempotency/validation/normalization before invoke (documented in `lat.md/tools.md:21–23`) | source-verified (docs + call sites) |
| `catalog/data/community/neighbours.json`, `landlords.json` | read; 5 neighbours, 1 landlord; no regulator row | source-verified |
| `waste-system.ts#pollutionRiderPremiumCents` / `#POLLUTION_RIDER_PREMIUM_RATE` | `916–920` / `913`; live in `tools/registry/manure.ts:878` and `observe.ts:3879` | source-verified |
| `docs/reference/tools/compliance.json` (`file_report.inputSchema`) | lists `report_type` at 285 | committed-artifact |

## Caller/authority checks performed

- **Duplicate/shadow registration:** `TOOL_BY_NAME` construction throws on duplicate names
  (`registry.ts:907–917`); `get_reputation`, `file_report`, `get_nmp_status` each have one
  `ToolDefinition` entry. No placeholder copy of a regulator tool was found.
- **Schema parity:** provider surface from `fallbackInputSchema`/`mutationToolArgKeys`
  (`registry.ts:392–465`), dispatch surface from `VALIDATION_ARG_KEYS` (`638–653`); `report_type`
  admitted by both. `reportType` (camel) is not exposed, but the handler's `stringArgAny`
  (`compliance.ts:491`) accepts either, so no handler argument is unreachable.
- **Caller-controlled economics:** filing day from `state.clock.day` (`compliance.ts:560`),
  caller `filedDay`/`daysLate`/`dailyPenaltyCents`/`capCents` echoed as `ignoredArgs` (632–636);
  reputation scores cannot be supplied by any tool (`getBuyerStanding` reads state only).
- **Units/integers:** reputation score clamped/rounded (`clampScore`, 529–535); fines in whole
  cents (`compliancePenaltyCents`, inspection fine `Math.round`), verified by `assertReputation`
  and ledger balance checks.
- **ID uniqueness/stability:** filing markers include id/year/day; violation ids are
  `VIOL-<year>-<day>-<n>` (`compliance.ts:1078`); inspection notices keyed by `entry.id`.
- **Phase/horizon:** filings `M/A/E`; sweeps Night-only (`finance-system.ts:140–142`); standing
  survives tick/phase/year via immutable `FarmState` replacement.
- **Persistence across a tick:** `runTick` runs systems then invariants (tick.ts 98–119);
  reputation is part of `FarmState` (`state/types.ts:502`).

## Resolved since prior audit

Items the prompt marks resolved in current source were re-derived and are **not re-reported as open**:

1. `regulatorComplianceFactor` changes price/terms — verified live at
   `buyer-standing.ts:118/178/202–207` with wide sale-outlet consumption.
2. Violation marking is keyed and double-count is avoided — primary path verified:
   `reputation.ts#adjustReputation` dedup (209–224) + `recordViolationReputation` marks
   (291–299) + year-scoped `apps` markers in `compliance.ts` (345, 445, 485, 648).
   The new REG-03 finding concerns a *distinct* residual weakness in the secondary
   `violationMarks` seam, not a reversal of this fix.
3. `regulatorStandingView` is live — verified at `observe-views.ts:6055` (prompt cites 6030;
   line drift only) and published through `buildObservation` (`observe.ts:4584–4586`).
4. `REPUTATION_TRUSTED_MIN_SCORE` is the published threshold — `reputation.ts:90`, used by
   `reputationBand` at 95.
5. `pollutionRiderPremiumCents`/`POLLUTION_RIDER_PREMIUM_RATE` are the exported pollution-liability
   authorities — `waste-system.ts:913/916`, live in manure tool and observation.
6. REG-04 provider/dispatch boundary half — `report_type` is admitted by both current schemas
   (source-verified) and the committed schema artifact; the remaining silent-OK defect is reported
   as REG-04 (High), not the parameter-admission issue.
7. REG-01/REG-02/REG-03/REG-05/REG-07/REG-06/REG-08 were re-derived from current source rather
   than carried over from the prior report. The prior report itself (README/findings/stages) was
   read only as a historical lead; its REG-A1 maps to REG-06, and its "Not verifiable" Stage 5 is
   now a concrete source-verified Fail (REG-01/02/04/05).

## Unverifiable by source alone

- A fixed-seed 365-day regulator run reaching terminal state without harness faults (no probe).
- Entity-level profitability of regulator interactions (no paired regulator counterfactual in the
  committed lens set; committed reference attempts are all `profitable: false`; no runtime run).
- Whether the Night inspection lottery actually fires for a given seed within the horizon; only
  the seeded draw code and its callers were verified statically.

## Deliverables written

`README.md`, `01-exposed.md`, `02-reachable.md`, `03-executed.md`, `04-effective.md`,
`05-observable-recoverable.md`, `06-settled-durable.md`, `07-repeatable-economical.md`,
`findings-and-fixes.md`, `verification.md` — all under
`prompt_results/entity-readiness/workers/regulator/`.
