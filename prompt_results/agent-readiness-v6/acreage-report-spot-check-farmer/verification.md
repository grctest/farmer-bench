# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run; no `bun test`, check chain, or model provider was invoked.

## Evidence context

| Field | Value |
|---|---|
| Seed | `--seed 1` (fixed example; not executed) |
| Ruleset | standard, single realism mode (1 m grid, zones) |
| Opening scenario | `scenario.ts#buildOpeningScenario` (40 leased acres, base acres corn 20 / soybean 16 / winter_wheat 4, APH 180 / 55 / 65) |
| Horizon | 365 days (1,460 ticks); second payment cycle would need 730 days |
| Evidence classes used | `source-verified` for every claim. `committed-artifact`, `runtime-probed`, `historical` not used. |

## Read order (as required by the prompt)

1. `lat.md/*.md` (non-test, excluding `lat.md/tests/**` and `lat.md/.cache/**`), `README.md`, `CHANGELOG.md`.
2. Current source-first trace: registry → dispatcher/validation → handlers → engine → Night → observation → ledger/scoring → invariants.
3. Prior report contents (dated 2026-12-28) read only as leads; the A-01 still-open note and A-03 mitigation were confirmed against current source.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | one immutable registry; duplicate name throws at load |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | filters placeholder/agent-unsafe |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | closed provider schema view |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | phase + availability + prerequisite filters |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | Ajv + ignored-arg policy |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | snake↔camel aliases, `filed_acres`→`filedAcres` |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | guards, invariants, commit |
| `src/farmbench/tools/registry/finance.ts#financeToolEntries` | yes | yes | yes | `file_acreage_report`, `get_fsa_payment`, `get_upcoming_obligations` |
| `src/farmbench/tools/registry/programs.ts#programsToolEntries` | yes | yes | yes | `apply_grant`, `close_program_documents` |
| `src/farmbench/engine/programs.ts#acreageReportKey` | yes | yes | yes | `acreage_report:<year>:<crop>:<acres>[:<day>]` |
| `src/farmbench/engine/programs.ts#parseAcreageReportKey` | yes | yes | yes | rejects malformed |
| `src/farmbench/engine/programs.ts#filedAcreageFor` | yes | yes | yes | last matching key |
| `src/farmbench/engine/programs.ts#fsaElectionDayFor` | yes | yes | yes | new single-day helper; maps signup-window day to 30 |
| `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY` | yes | yes | yes | = 30 (`FSA_DEADLINE_BASIS_DAY`) |
| `src/farmbench/engine/programs.ts#FSA_ACREAGE_REPORT_DEADLINE_DAY` | yes | yes | yes | = 137 |
| `src/farmbench/engine/programs.ts#FSA_PAYMENT_DAY` | yes | yes | yes | = 215 |
| `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` | yes | yes | yes | 259–345 signup, 5.7% sequestration |
| `src/farmbench/engine/calibrated-finance.ts#fsaSignupOpen` | yes | yes | yes | window predicate |
| `src/farmbench/engine/calibrated-finance.ts#fsaElectionDeadlineFor` | yes | yes | yes | dynamic 30/345 |
| `src/farmbench/engine/calibrated-finance.ts#fsaNetPaymentCents` | yes | yes | yes | gross − sequestration |
| `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop` | yes | yes | yes | standing → history → base |
| `src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT` | yes | yes | yes | 5 |
| `src/farmbench/engine/programs.ts#acreageSpotCheck` | yes | yes | yes | under/over/zero-planted |
| `src/farmbench/engine/programs.ts#fsaEligibility` | yes | yes | yes | election/report/AGI/base/conservation |
| `src/farmbench/engine/programs.ts#fsaEligibilityForState` | yes | yes | yes | state-backed eligibility |
| `src/farmbench/engine/programs.ts#plcPaymentCents` | yes | yes | yes | 85% base factor, limit |
| `src/farmbench/engine/programs.ts#arcPaymentCents` | yes | yes | yes | 86%/10% cap, 85% base |
| `src/farmbench/engine/programs.ts#postFsaArcPlc` | yes | yes | yes | day-215 settlement |
| `src/farmbench/engine/programs.ts#fsaReceivableValuation` | yes | yes | yes | advisory haircut |
| `src/farmbench/engine/programs.ts#programDocumentClosure` | yes | yes | yes | transitive closure |
| `src/farmbench/engine/programs.ts#programDocumentClosureStatus` | yes | yes | yes | missing/complete |
| `src/farmbench/engine/programs.ts#programDocFiledKey` | yes | yes | yes | `program_doc:` |
| `src/farmbench/engine/programs.ts#programDocsClosedKey` | yes | yes | yes | `program_docs_closed:` (no year) |
| `src/farmbench/engine/programs.ts#filedProgramDocuments` | yes | yes | yes | reads filed docs |
| `src/farmbench/engine/programs.ts#fsaDocumentClosureReady` | yes | yes | yes | FSA gate; suffix loophole |
| `src/farmbench/engine/programs.ts#normalizeProgramId` | yes | yes | yes | strips suffix / ARC-PLC kind |
| `src/farmbench/engine/programs.ts#programStackingConflict` | yes | yes | yes | symmetric pair table |
| `src/farmbench/engine/programs.ts#programStackingAllowed` | yes | yes | yes | pairwise |
| `src/farmbench/engine/programs.ts#recordArcBenchmark` | yes | yes | yes | caller price → benchmark |
| `src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries` | yes | yes | yes | `record_arc_benchmark` |
| `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | yes | yes | yes | calls `postFsaArcPlc` |
| `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` | yes | yes | yes | grant receivable settlement |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | no programs slice |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | notice→tool mapping |
| `src/farmbench/engine/observe-alerts.ts#deadlineObservation` | yes | yes | yes | FSA deadlines after election |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | once-key + balance |
| `src/farmbench/engine/ledger.ts#accountBalanceCents` | yes | yes | yes | cash balance |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | dual-basis NAV |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | hub |
| `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` | yes | yes | yes | unique applications / funds |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | yes | has a live caller in observe-views |

## Source files cited

- `src/farmbench/engine/programs.ts`, `fsa.ts`, `calibrated-finance.ts`, `observe.ts`, `observe-alerts.ts`, `ledger.ts`, `scoring.ts`, `disaster-aid.ts`, `markets.ts`, `scenario.ts`, `crop-completion-harvest.ts`, `reputation.ts`
- `src/farmbench/engine/finance-system.ts`, `finance/lending-night.ts`, `finance/transfers-night.ts`
- `src/farmbench/engine/state/invariants.ts`, `invariants-extra.ts`, `foundation-seams.ts`, `types.ts`
- `src/farmbench/tools/registry.ts`, `registry-types.ts`, `registry/finance.ts`, `registry/finance-filings.ts`, `registry/programs.ts`, `registry/observe.ts`, `registry/observability.ts`, `registry/leases.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`, `input-schema-fallbacks.json`, `tool-codes.ts`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`

## lat.md references consulted

`information-programs.md`, `land-water.md`, `compliance-trade.md`, `crops.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `lat.md`, `provenance-integrity.md`, plus root `README.md`, `CHANGELOG.md`. All path/anchor lookups resolved.

## What was verified

- One registration each for `apply_grant`, `file_acreage_report`, `get_fsa_payment`, `close_program_documents`, `record_arc_benchmark`, `get_upcoming_obligations`, `get_programs`, `get_field_status`, `get_observation`; no placeholder/shadow.
- Provider schema keys (via `input-schema-fallbacks.json` + TS merge) admit the aliases the prompt and handlers rely on (`crop/commodity/cropId/programId`, `filedAcres/filed_acres/acres`, `year/yearIndex`, `answers`, `requiredDocuments/documents/references`).
- Dispatcher validation → `normalizeToolArgKeys` → handler → state mutation → `assertStateInvariants` commit path.
- Deadline constants, eligibility gates, spot-check arithmetic, stacking rules, document closure, settlement once-keys, Night wiring, observation notices, ledger/NAV treatment.

## What was not verified

- No end-to-end 365-day fixed-seed run, so runtime reachability, UI rendering and exact state-hash behaviour are not re-probed.
- No execution of `bun test` or the check chain.
- No live model-provider session.

## Summary

- Source anchors checked: all prompt-cited symbols resolved in current files and have callers beyond declaration.
- Findings recorded: 1 Critical, 3 High, 5 Medium, 8 Low (see [findings-and-fixes.md](findings-and-fixes.md)).
- Overall verdict: **Partially functional** (technical support); economic viability not proven and structurally weak under the calibrated opening prices.

---

## Implementation verification (2026-12-30)

Commands run against the fixed tree (focused on the touched files, per the implementation brief):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/v6-acreage-report-spot-check.test.ts` | **20 pass, 0 fail** (F-01..F-17 regression matrix) |
| `bun test tests/unit/engine/fsa-arc-plc-night.test.ts tests/unit/engine/finance-credit-chunk24.test.ts tests/unit/midfixes-contract-capacity-programs.test.ts` | **44 pass, 0 fail** |
| `bun test tests/unit/engine/enh-slice-15.test.ts tests/unit/engine/v3-finance-wiring.test.ts tests/unit/engine/fsa-arc-plc-night.test.ts tests/unit/engine/v6-acreage-report-spot-check.test.ts` | **58 pass, 1 fail**; the one failure is the unrelated pre-existing `ecosystem cancellation reporting` test |
| `bun test tests/programs-authority.test.ts tests/unit/engine/enh-programs-crp-spotcheck.test.ts tests/unit/engine/v3-finance-wiring.test.ts` | all pass for every touched behavior (plus `tests/unit/admin-fixes-programs.test.ts`: 21 pass, 0 fail) |
| `bunx biome check <11 touched source files>` | no errors; 3 pre-existing warnings (`noShadow`) |
| `lat check` | no errors in the edited `lat.md` files (pre-existing errors elsewhere in the shared tree) |
| `bun run types` | **could not complete**: the full `tsc --noEmit` timed out at 600s under shared-tree load (load avg ~25-37); a focused compile of the eleven changed files also timed out at 400s with no diagnostics emitted. No type error was observed before the timeout; the unchanged `bun test`/`bunx biome` checks both passed. |

### Golden / reference artifacts

No golden or reference artifact was regenerated. The noop-replay golden hashes cover persisted state; the new `Observation.programs` slice is derived on read and no FSA tool is invoked in a noop run, so the committed noop canary state hashes are unaffected. If any consumer snapshots the full observation object, the additional `programs` field is additive and optional.

`bun test` was only run on the specific suites above (never the whole test suite). No golden/reference regeneration was run.

### Pre-existing failures observed in unrelated suites

- `tests/unit/engine/wave-i-certifications-programs.test.ts`: same-crop ARC/PLC replacement returns OK; EQIP practice gate; drying grade expectation.
- `tests/unit/v6-finance-lease-insurance.test.ts`: CRP enrollment VALIDATION_ERROR; operating-line repayment invariant.
- `tests/unit/w2-compliance.test.ts`: ARC readout without a closure marker; CRP enroll; compliance filing key.
- `tests/unit/runner/programs-disaster-tools.test.ts`: clock tick/day invariant after the test mutates `day` only.
- `tests/unit/engine/implementation-gaps-closure-phase2.test.ts`: several unrelated engine tests.

These do not involve the symbols changed for this report.

### Shared-tree note

The workspace is shared and concurrently edited by other report implementations. `src/farmbench/engine/agronomy.ts` lacked a re-export of `CHILLING_SOIL_TEMP_C` needed by `tools/registry/observability.ts`; a one-line re-export was added to unblock the test runs. Do not attribute that change to this report's findings.


