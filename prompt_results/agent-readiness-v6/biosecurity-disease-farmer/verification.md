# Verification — what was checked, how, and what was not re-probed

## Operator constraints honoured

- **No tests or test commands** were run (`bun test`, full check chain, CI, harnesses) — explicit operator prohibition.
- **No subagents / nested agents** were spawned; all work was done in this session.
- **No live model provider / LLM API** was invoked.
- **No fixed-seed dispatcher probe** was run: the prompt makes it optional only with explicit operator authorization, and none was given. Runtime behaviour is reported as **not re-probed**.
- **No source, test, catalog, config or `lat.md/` file was modified.** Only the seven report markdown files plus `README.md`, `findings-and-fixes.md` and `verification.md` were written, all under `prompt_results/agent-readiness-v6/biosecurity-disease-farmer/`.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| **source-verified** | Derived by direct reading of current source in this audit | All stage traces, findings, gate behaviour, constants |
| **committed-artifact** | Claim in committed docs/changelog/manifest; dated evidence, not proof of today's runtime | Horizon (README), published economics (`lat.md`), scoring version, seed-1/reference-year profit figures (explicitly not used as persona proof) |
| **runtime-probed** | Would require a live dispatcher run | **None** — no run performed |
| **historical** | Prior audit lead in the prompt | Resolved-since-prior-audit table |

## Design-doc reading record

- Enumerated every non-test Markdown directly under `lat.md/` (`glob lat.md/*.md`, 60 files), excluding `lat.md/tests/**` and `lat.md/.cache/**`.
- Read in full: `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `compliance-trade.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `provenance-integrity.md`, `tools.md`, `lat.md`, `simulation.md`; root `README.md` and `CHANGELOG.md`. The remaining enumerated files (including `finance-night.md`, `scoring.md`, `scheduler.md`, `season-workflows.md`, `invariants.md`, `state-model.md`, `error-model.md`) were not individually opened; their relevant contracts were taken from cross-links in the documents actually read and re-derived directly from source. `plans/` and `deferred/` were not read.
- Implementation map treated as current: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`/`tool-domains.md` cross-links, `lat.md/lat.md`, `provenance-integrity.md` — used as a map only, not as proof of runtime success.

## Source symbols checked (all source-verified unless noted)

### Registry / dispatcher plumbing
- `tools/registry.ts#TOOL_REGISTRY` (844), `#providerVisibleTools` (968), `#availableToolsForState` (1054), `#exportToolSchemas` (1157), `#TOOL_BY_NAME` duplicate-name assertion (908-917), `#fallbackInputSchema` (435), `#validationSchemaFor` (260), `#action` free-string schema via `input-schema-fallbacks.ts#toolArgSchema` (1846), `LIVESTOCK_ONLY_TOOLS` (1041).
- `runner/dispatcher.ts#invokeTool` (944), `#invokeToolCore` (1084), normalization/validation at 1361-1362, horizon clamp for `end_phase` (1397-1425), `requireToolResultCode` (725), `classifyToolError` (1558).
- `runner/tool-validation.ts#validateToolArgs` (252), `#unsupportedToolArgs` (134), `#ignoredArgPolicyReport` (191).
- `tools/registry-types.ts#normalizeToolArgKeys` (354), `#TOOL_ARG_ALIASES` (270), `#toolStatusForCode` (434), `#isToolAvailableInPhase` (152).
- Result classification: `tools/tool-codes.ts` via `tool-domains.md` (committed-artifact map) and `classifyToolError` source.

### Stage 1 — orientation
- `tools/livestock/livestock.ts#livestockToolEntries` (88), `tools/registry/foundation.ts#PLACEHOLDER_TOOLS` (134), `#herdStatus` (304), `get_herd_status` handler (1062-1106), `get_livestock_movements` handler (1108-1140).
- `tools/livestock/registry-livestock.ts#manageLivestock` (251), `#MANAGE_LIVESTOCK_ACTIONS` (3597).
- `tools/livestock/registry-livestock-followups.ts#standstillFollowup` (537), `#FOLLOWUP_ACTION_HANDLERS` (1592).
- `engine/livestock-reportable.ts#standstillStatus` (281), `engine/livestock-movements.ts#movementPage` (413), `#movementReport` (788), `engine/observe-alerts.ts#herdDecisionProjection` (4146).

### Stage 2 — prevention
- `tools/registry/animal-care.ts#animalCareEntries` (360), vaccinate branch (620-648).
- `tools/registry/herd-health.ts#herdHealthToolEntries` (20), `engine/herd-health-programme.ts#scheduleHealthProgramme` (108), `#runHealthDiagnostic` (209), `#taskIsDue` (421), `#healthProgrammeCoverage` (486).
- `engine/livestock-disease.ts#vaccinateHerd` (361), `#vaccinationCoverageFor` (97), `engine/vaccine-efficacy.ts#vaccineEfficacy`, `engine/herd-work.ts#advanceHerdWorkNight`.
- `tools/registry/predation.ts#predationToolEntries` (23), `engine/predation.ts#registerPredation`, `#installPredatorControl` (696), `#checkBarnHygiene` (782), `#chooseDisposalMethod` (747), `#advancePredationNight` (880), `#predationIntroductionMultiplier` (1054), `engine/labor-system.ts#runNightDomainPasses` (519-559).

### Stage 3 — arrival control
- `tools/livestock/registry-livestock.ts#buyLivestock` (3476), `tools/livestock/registry-livestock-sales.ts#buyLivestockFromSales` purchase append (2162-2194, 2249-2262).
- `engine/livestock-movements.ts#appendHerdMovement` (128), `#issueMovementCertificate` (258), `#certificateForHerd` (439), `#movementEvasionFromHerd` (484), `#HERD_MOVEMENT_CAP` (57), `#IGNORED_MOVEMENT_CLEAR_FLAGS` (86), `#migrateHerdHealthStamps` (740).
- `engine/livestock-husbandry.ts#arrivalStandstill` (1378), `#ARRIVAL_STANDSTILL_DAYS = 6` (1363).
- `engine/livestock-sale-gate.ts#postEvasionFine` (339), `#livestockEvasionFineOnceKey` (327), `#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25_000` (95).
- `tools/livestock/registry-livestock-followups.ts#movementFollowup` (144), evasion spread/fine/notice (283-397).

### Stage 4 — outbreak
- `engine/livestock-disease.ts#HERD_PATHOGENS` (15), `#advanceHerdDisease` (188), `#vaccinationCoverageFor` (97), `#herdQuarantined` (183), `#neighbourIntroductionMultiplier` (408), `#WITHIN_HERD_CONTACT_CAP = 2` (35), `#POULTRY_HPAI_ANNUAL_RISK = 0.001` (30).
- `engine/livestock-tick.ts#advanceHerdForTick` Night disease call (1139-1170), prevalence/mortality notices (1171-1233), clinical writer (1742-1762), `engine/livestock-detail-tick.ts#advanceHerdDetail` (219), `#advanceAnimalsSeir` caller (371-373).
- `engine/livestock-cohorts.ts#advanceAnimalsSeir` (558), `#withinHerdIncidencePct` (640), `#saleGateForHerd` (1730), caps (57-73).
- `engine/livestock-reportable.ts#REPORTABLE_PATHOGENS` (18), `#REPORTABLE_STANDSTILL_DAYS = 30` (49), `#orderStandstill` (197), `#isNotifiablePathogen` (60), `#notifiableClassificationFor` (69), `#insideStandstillRadius` (115), `#insideControlZone` (134).
- `engine/livestock-reportable.ts` re-exports of `CALIBRATED_DISEASE_RESPONSE`/`ANTIBIOTIC_WITHDRAWAL_DAYS` (3-9).

### Stage 5 — sale gates
- `engine/livestock-sale-gate.ts#livestockSaleGate` (471-755), `#LIVESTOCK_SALE_GATE_CODES` (74), `#livestockSaleEnablingTool` (124), `#procedureAdjustedSaleCents` (145), `#LivestockSaleGateInput` (269-285), `#persistedZoneDistanceMiles` (450).
- All seven outlets: `registry-livestock.ts#liveHeadSaleGateBlock` (2640), `registry-livestock-sales.ts#livestockProductGateBlock` (393) and 1392-1434, `registry/animal-care.ts` 1283-1314, `registry/markets.ts` 1533-1565, `registry-livestock-depth.ts` 285/528.
- `engine/livestock-health.ts#isClinicallySick` (48), `#deriveClinicalSick` (81), `#clinicalRecoveryComplete` (128), `#checkLivestockSaleAllowed` (205), `#withdrawalTicksRemaining` (176), `#recordTreatment` (145).
- `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (4406), `#noticeEnablingTool` (4562), `#salesAlertEnablingTool` (4587).

### Stage 6 — depopulation
- `tools/livestock/registry-livestock-followups.ts#depopulateFollowup` (552-685), `engine/livestock-reportable.ts#depopulationPlan` (325), `#DEPOPULATION_INDEMNITY_RATE = 0.5` (51), `engine/livestock-value.ts#removeHeadAndValue` (140), `#livestockWriteOffEntries` (448).
- `engine/ledger.ts#postLedgerEntry` (150), `#accountBalanceCents`, `#hasLedgerOnceKey` (270).

### Stage 7 — settlement/scoring/invariants
- `engine/scoring.ts#computeNav` (1032), `navCore` livestock/cash buckets (780-860), `#FORCED_LIQUIDATION_HAIRCUTS` (1054), `#SCORING_POLICY_VERSION` (1111).
- `engine/state/invariants.ts#assertStateInvariants` (127-240), `engine/tick.ts` invariant cadence (109-118; summary tier every tick, full tier at night close in the season path per `lat.md/simulation.md` 23 and `facade.ts#endPhase`), `engine/ledger.ts#assertLedgerBalanced` (438).

### Configuration recorded
- `engine/run-config.ts#resolveRunConfig` — `rulesetId: 'realism_v1'` (233), `livestock: { detail: 'individual' }` (235).
- `engine/scenario.ts#LIVESTOCK` (223-237) — opening `H-001` 60 layers, value 48,000; `buildStartingState` (540), spread (789).
- README.md line 13 — 365 days / 4 phases / 1,460 ticks (committed-artifact).

## Negative / fail-safe checks performed (static)

- Unknown herd ids: `manageLivestock` returns `UNKNOWN_ID` (321-323); `husbandry_task` returns `UNKNOWN_HERD` (378-380).
- Malformed depopulate head count: `VALIDATION_ERROR` before `depopulationPlan` (`followups.ts` 566-583).
- Caller certificate/clear flags: ignored and echoed (`movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS`; `followups.ts` 159-168, 378-382).
- Caller `indemnityRate`: ignored and echoed (`followups.ts` 679-681).
- Caller severity/standstillDays on reportable orders: ignored and echoed (`livestock-reportable.ts` 201-223, 261; `followups.ts` 447-469).
- Non-positive / non-integer movement head: refused before append (`movements.ts` 281-302).
- Duplicate tool names: registry throws at construction (`registry.ts` 908-917).
- Unbalanced ledger / invariant breach: rejected on the tick (`ledger.ts#postLedgerEntry`, `tick.ts` 109-118).
- Second cycle / year boundary: static evidence only (clock ordinals, high-water ids, expiry dates); runtime not probed.

## Open items that need an authorized runtime probe

1. Whether the BF-BIO-01 fail-closed fix blocks the intended cross-premises cases without blocking legitimate sales on a real seed.
2. Whether a full 365-day seed-1 containment-only run reaches terminal state with no harness faults, and its NAV/profit.
3. Whether the BF-BIO-02/03 fixes hold under many seeds (seeded cold-chain and disease rolls were not sampled).
4. Any dispatcher-level alias/schema parity drift at the provider boundary (static schema inspection only; no live tool call was made).

## Reproducibility of this audit

To reproduce the static evidence: read the prompt file, the enumerated `lat.md/*.md` set, and the exact source symbols listed above. The report deliberately contains no runtime hashes, no test results and no profit figures derived from committed artifacts used as persona proof. Re-running this audit after fixes should update only the affected stage docs, `findings-and-fixes.md` and this verification file.
