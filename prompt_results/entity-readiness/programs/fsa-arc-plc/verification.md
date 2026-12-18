# Verification record: ARC/PLC (`arc_plc`)

## What was checked and how

- **Method.** Source-first static audit of the current tree. I read the non-test design docs under `lat.md/` (focus: `information-programs.md`, `compliance-trade.md`, `finance-night.md`, `scoring.md`, `land-water.md`, `tool-catalog.md`, `tool-domains.md`, `tools.md`, `tool-plumbing.md`, `scheduler.md`) plus root `README.md` and `CHANGELOG.md`, then re-derived reality from the engine and tool sources. I followed `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `invokeTool` (by symbol), then handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, and searched for callers of every named helper.
- **Frame recorded (not executed).** Seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (4 phases/day, 1,460 ticks). This frame is for comparability only.
- **Runtime probe.** **Skipped and not re-probed.** No fixed-seed public-dispatcher probe was authorized. No `bun test`, no check chain, no live model/LLM API was invoked.
- **Claim labels.** Every material claim is **source-verified** (derived from the current tree). Prior-report text and `core_plans/_work/findings_index.jsonl` FA-xx titles are **historical** leads only. `src/farmbench/api-manifest.json` and `tools/input-schema-fallbacks.json` are **committed-artifact** evidence of the declared schema surface, not proof of today's runtime behavior. No claim in this pack is **runtime-probed**.
- **Prior report.** The existing files in `prompt_results/entity-readiness/programs/fsa-arc-plc/` were overwritten. They were read first as a historical lead; every finding was re-derived from source. The `F-01…F-06` mapping in that lead differs from the `FA-xx` index IDs; the resolved items listed in the prompt's notes were verified closed and are not re-reported.

## Source files inspected (with the exact symbols used)

| File | Symbols / lines |
|---|---|
| `src/farmbench/engine/programs.ts` | constants `:122-127,306-329,923`; `fsaEligibility:350-382`; `fsaEligibilityForState:1051-1086`; `plcPaymentCents:394-412`; `arcPaymentCents:423-443`; `fsaReceivableValuation:456-487`; `allocateExtendedPrograms:673-705`; `crpEnrollmentEffects:755-785`; `programDocsClosedKey:806-811`; `fsaDocumentClosureReady:826-840`; `acreageReportDayFor:1021-1048`; `fsaPlantedAcresForCrop:1165-1196`; `recordArcBenchmark:1437-1494`; `postFsaArcPlc:1515-1745`; `acreageSpotCheck:1748-1796`; `fsaElectionDayFor:146-185` |
| `src/farmbench/engine/calibrated-finance.ts` | `FSA_CALIBRATED_REFERENCE_CENTS:278-283`; `FSA_CALIBRATED_RULES:286-295`; `fsaSignupOpen:298-306`; `fsaNetPaymentCents:315-317`; `FSA_DEADLINE_BASIS_DAY:320`; `fsaElectionDeadlineFor:323-330` |
| `src/farmbench/engine/finance/lending-night.ts` | `settlementSweepsNight:106-146`; `postFsaArcPlc` call at `:129`; import at `:51` |
| `src/farmbench/engine/finance-system.ts` | Night composer calls `settlementSweepsNight` at `:183` |
| `src/farmbench/engine/fsa.ts` | `fsaPaymentReadout:69-186`; `fsaPaymentCents:289-295`; `isInsolvent:189-208`; `insolvencyRecovery:257-286` |
| `src/farmbench/engine/ledger.ts` | `postLedgerEntry:150-189`; once-key short-circuit `:169-174`; `hasLedgerOnceKey:272-274`; duplicate-once-key invariant `:470-479` |
| `src/farmbench/engine/tax.ts` | `TAX_ELECTION_PREFIX:41`; `recordedTaxElectionAssetClass:168`; `applyTaxElection:305-349` |
| `src/farmbench/engine/observe.ts` | `buildObservation:4013+`; `publishedDeadlines` at `:4688` (no FSA slice) |
| `src/farmbench/engine/observe-alerts.ts` | FSA deadline rail `:985-1013` (gated at `:998`); enabling-tool map `:4449-4450` |
| `src/farmbench/engine/state/invariants.ts` | generic ledger/posting-id uniqueness `:757`; no FSA-specific invariant found by grep |
| `src/farmbench/tools/registry.ts` | `TOOL_REGISTRY:844-905`; duplicate-name guard `:908-917`; `providerVisibleTools:968-970`; `availableToolsForState:1054-1088` |
| `src/farmbench/tools/registry/programs.ts` | `ARC_PLC_REFERENCE_CENTS:192-193`; `fsaAdjustedGrossIncomeCents:461-466`; `apply_grant:506+` (arc_plc branch `:1160-1380`); `close_program_documents:1842-2011` |
| `src/farmbench/tools/registry/finance-filings.ts` | `record_arc_benchmark:207-295` (caller price `:243-245`) |
| `src/farmbench/tools/registry/finance.ts` | `get_fsa_payment:1825+`; `file_acreage_report:1931-2054` |
| `src/farmbench/tools/registry/observe.ts` | `get_programs:1304-1413` |
| `src/farmbench/tools/registry/leases.ts` | `enroll_crp:2121+`; `crpEnrollmentEffects` caller `:2249` |
| `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` | `fallbackArgKeysFor:1401-1420`; `PRICE_ARGS_USED_BY_TOOL:783-793`; committed JSON key set for `record_arc_benchmark` |
| `src/farmbench/tools/tool-codes.ts` | canonical-code seam (referenced for FA-08/FA-09 new-code proposal) |
| `lat.md/information-programs.md` | doc claim at `:7,35-41,77-79` (DOC-01) |

## Gate-by-gate verification summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass (with Low schema drift) | Each of `apply_grant`, `file_acreage_report`, `close_program_documents`, `record_arc_benchmark`, `get_programs`, `get_fsa_payment`, `enroll_crp` is registered exactly once (name grep); `TOOL_BY_NAME` throws on duplicates; all are `isAgentAdmitted`; provider schema for `record_arc_benchmark` is a committed-artifact key set that includes the caller price (FA-01); `apply_grant` declares `strict` though the handler never reads it (Low, out of program scope) |
| Reachable | Pass | No `available`/`prerequisite` predicate on the FSA tools; phases M/A/E for mutations and `*` for reads; signup-window and day-137/deadline gates are state-derived from `state.clock`; no hidden caller-forged eligibility values survive (`deadlineDay`/`enrolledDay`/`filingDay` echoed in `ignoredArgs`) |
| Executed | Pass | Dispatcher → handler symbols traced; `apply_grant` writes election markers, `file_acreage_report` writes dated acreage + compliance markers, `close_program_documents` writes the closure marker; Night `postFsaArcPlc` is wired at `lending-night.ts:129` |
| Effective | Partial | Payment is computed from persisted base acres, FSA funds, APH and market spot; gated by eligibility/spot/closure. Defeated by FA-01 (price authority) and FA-02 (per-crop cap) |
| Observable/recoverable | Partial | `get_programs` and specific rejection codes exist, but pre-enrolment eligibility/terms are hidden (FA-03), deadlines are gated on enrolment (FA-06), and ineligibility reasons are masked (FA-08); missed-deadline path is specific and non-destructive (`DEADLINE_PASSED`/`ACREAGE_REPORT_LATE`) |
| Settled and durable | Partial | `fsa_paid:` marker + ledger once key give single posting; NAV consumes cash; no FSA-specific invariant; year-scope loss (FA-04) and replay-notice mismatch (FA-13) |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day run; source shows second-season marker persistence but no proof of terminal-state reachability; economics partially exploitable and unestablished |

## Limits of this audit

- The dispatcher path (`TOOL_REGISTRY` → schema → `invokeTool`) was traced by symbol, not exercised; no dispatcher probe was authorized.
- No fixed-seed 365-day run proves repeatability; Stage 8 remains **Not verifiable**.
- Economic viability is not established; both the positive payment path and the exploitable caps are source-level observations only.
- No source, test, catalog, config or `lat.md/` file was modified. All writes are report markdown under `prompt_results/entity-readiness/programs/fsa-arc-plc/`.
