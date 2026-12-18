# Verification — acreage-report and spot-check farmer

## What was done

1. Read every required design doc: all non-test Markdown directly under `lat.md/` (the focus set: `information-programs.md`, `land-water.md`, `compliance-trade.md`, `crops.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `lat.md/lat.md`, `provenance-integrity.md`) plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not read.
2. Read the prompt file in full and adopted the program-paperwork-filer persona for the trace.
3. Re-derived current behavior from `src/farmbench` **before** consulting any prior audit. Related prior reports were consulted only afterward, as historical leads (CO-13; AP-4; the FSA ARC/PLC entity report).
4. Cross-checked schema surfaces with a static module import of `exportToolSchemas()` and `providerVisibleTools()` (no farm state, no dispatcher, no provider). All schema claims were then matched to the exact `registry.ts`/`input-schema-fallbacks.ts` functions that build them.
5. Wrote only the requested report markdown files to the target folder. No source, test, catalog, config or `lat.md/` file was changed.

## What was explicitly not done

- **No `bun test`, `npm test`, test harness, CI check, or full check chain.**
- **No fixed-seed public-dispatcher probe.** Operator authorization was not given, so runtime behavior was not re-probed. This applies to every stage; no tool call was dispatched through `invokeTool`.
- **No live model provider / LLM API call.**
- No profitability claim is made for seed `1`, the persona, or any reference artifact.

## Evidence classification and reference parameters

| Class | Used here? | Notes |
|---|---|---|
| source-verified | Yes (all findings) | Current `src/farmbench` and required docs only. The static schema export is reported as source-verification, not a runtime probe. |
| committed-artifact | No | Dated artifacts were not used as proof of current behavior. |
| runtime-probed | No | Explicitly skipped. |
| historical | Leads only | Prompt post-remediation notes and three sibling reports; no status established from them. |

**Recorded reference parameters for every evidence item:** seed `1` (illustrative fixed seed), ruleset `standard`, opening scenario `buildStartingState({}, …)` canonical opening (`scenario.ts:540-832`), horizon `365` days (`core/calendar.ts:6`; `season/manager.ts:9`). No scored run was executed with these or any other parameters.

## Claim-by-claim verification inventory

| Prompt verification target | Current symbol(s) | Result | Class |
|---|---|---|---|
| Registry and dispatcher parity | `tools/registry.ts#TOOL_REGISTRY` (844), `#providerVisibleTools` (968), `#exportToolSchemas` (1157), `#availableToolsForState` (1054), `runner/tool-validation.ts#validateToolArgs` (252), `tools/registry-types.ts#normalizeToolArgKeys` (354), `runner/dispatcher.ts#invokeToolCore` (1084; normalize+validate at 1361-1362) | Registry construction asserts unique names (908-917); no duplicate/shadow entry for any named program tool; no `placeholder`/`agentSafe` gating on them. **Exposed parity fails for `file_acreage_report` (ACR-01) and `close_program_documents.references` (ACR-04).** | source-verified |
| Filing / election | `finance.ts#file_acreage_report` (1931-2078); `programs.ts#acreageReportKey` (963), `#parseAcreageReportKey` (977), `#filedAcreageFor` (1101); `programs registry#apply_grant` (506, election block 1157-1403) | Crop aliases, positive-acre validation, current-year-only, idempotent same-acre re-file, earliest-day retention, replacement key and day-137 deadline all live. Lease-only ground supported: opening field `F-001` is leased 40 acres and is not excluded. **Schema gap ACR-01; authority gap ACR-02.** | source-verified |
| Deadline authority | `calibrated-finance.ts#FSA_CALIBRATED_RULES` (286-295), `#fsaSignupOpen` (298), `#fsaElectionDeadlineFor` (323), `#FSA_DEADLINE_BASIS_DAY` (320), `#fsaAuthoritativeDeadlineDay` (332); `programs.ts#FSA_AUTHORITATIVE_DEADLINE_DAY` (122), `#FSA_ENROLMENT_DEADLINE_DAY` (123), `#fsaElectionDayFor` (146) | Dynamic authority used by `apply_grant` gate and deadline readouts; day-30 authority used by `fsaEligibility`, `FSA_PROGRAM_DEFINITION` and the `signupBasis` eligibility override. **A-01 confirmed open as ACR-02.** Signup-window election targets next crop year and cannot pay in 365 days — source-derived impossibility, not a runtime claim. | source-verified |
| Spot-check truth | `programs.ts#fsaPlantedAcresForCrop` (1165-1196), `#FSA_ACREAGE_SPOT_TOLERANCE_PCT` (923), `#acreageSpotCheck` (1748-1796); `fsa.ts#fsaPaymentReadout` (69-186) | Standing → current-year history → base-acre precedence confirmed; harvested crop history written once per crop-year at harvest; leased fields included; zero-planted and over/under codes confirmed; preview and Night share the helper. **ACR-03 (no correction path) and ACR-07 (rounding).** | source-verified |
| Document closure | `programs.ts#programDocumentClosure` (788), `#programDocumentClosureStatus` (861), `#programDocFiledKey` (814), `#programDocsClosedKey` (806), `#filedProgramDocuments` (843), `#fsaDocumentClosureReady` (826); `programs registry#close_program_documents` (1842-2010) | Transitive BFS uses a visited set (cycles terminate); caller names cannot attest `acreage_report` without a persisted current-year report; crop proof-of-loss names checked by `unbackedCropProofs`; marker unique and read by `postFsaArcPlc` (1615). **ACR-04 for the missing `references` schema key.** | source-verified |
| Stacking | `programs.ts#normalizeProgramId` (54), `#programStackingConflict` (78), `#programStackingAllowed` (108); `programs registry#NON_PROGRAM_PREFIXES` (196), `#stackableApplications` (453) | Bookkeeping prefixes excluded in live handlers; ARC/PLC normalized per crop; CRP/EQIP conflict set symmetric; same-program/duplicate rejection; same-crop re-election replaces. No finding. | source-verified |
| Payment / receivables | `programs.ts#fsaEligibility` (350), `#plcPaymentCents` (394), `#arcPaymentCents` (423), `#postFsaArcPlc` (1515), `#fsaReceivableValuation` (456); `calibrated-finance.ts#fsaNetPaymentCents` (315); `finance/lending-night.ts#settlementSweepsNight` (106, FSA call 129); `finance/transfers-night.ts#grantReceiptsNight` (260) | One payment per crop/year via marker + ledger once key; AGI/base-acre/conservation gates; 5.7% sequestration; balanced cash posting; extended-program receivables separate. **ACR-05: haircut quote-only.** | source-verified |
| Observation / durability | `observe.ts#buildObservation` (4826-line module), `observe-alerts.ts#noticeEnablingTool` (4567), `ledger.ts#postLedgerEntry`, `ledger.ts#accountBalanceCents`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants` (127) | Deadline rows name `file_acreage_report`; spot-check notice maps to read-only `get_fsa_payment`; ledger cash reconciled to `finance.cashCents`; dual-basis NAV returned; **program-specific invariant gap ACR-06**. | source-verified |

## Limits of what source evidence proves

- **Cannot prove dispatcher success.** No tool call was dispatched, so no claim is made that a specific seed/path reaches day-215 settlement. All "reachable"/"executed" language is about static call chains and predicates.
- **Cannot prove persona profitability.** PLC/ARC arithmetic was re-derived (20 base acres × 180 bu × 442c reference × 85% cap logic; 5.7% sequestration) but no market price, standing/acreage outcome, ledger balance or terminal NAV was observed for this persona.
- **A source-derived impossibility is provable.** The signup-window-to-next-year assignment (`fsaProgramYearIndexFor`) plus a single day-215 payment and a 365-day horizon proves that such an election cannot pay within the run. This is stated as arithmetic, not as a runtime result.
- **No money-mint or harness-crash finding was established.** Settlement postings are balanced and once-keyed; registry construction succeeded during static import (no duplicate-name throw).
- The static schema export shows `file_acreage_report` omits its acre keys; dispatch validation would still accept a guessed key, so the finding is an **Exposed-gate** failure at the advertised surface, not a claim that a hand-crafted call necessarily fails at dispatch.

## Stage-by-stage finding index

| Stage | Findings | Verdict |
|---|---|---|
| 1 Orientation | ACR-02 (partial), ACR-01 (enabling tool) | Partially functional |
| 2 Acreage reports | ACR-01, ACR-02 | Not functional at public schema; engine functional |
| 3 Spot checks | ACR-03, ACR-07; A-03 mitigation confirmed | Partially functional |
| 4 Document closure | ACR-04 | Partially functional |
| 5 Stacking | none | Fully functional |
| 6 Receivables | ACR-05 | Partially functional |
| 7 Profit / repeatability | ACR-01/02/03/05/06 | Partially functional; economics not verifiable |

**Overall: Partially functional. Technical support: Partially functional. Economic viability: Not verifiable from source alone.**
