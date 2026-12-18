# Verification — records-and-logbook farmer (v6 re-run)

## 1. What was and was not verified

- **Source-first discipline:** findings were formed from current files/symbols before consulting prior reports. Prior reports were read only after the source trace, as historical leads.
- **Docs read:** all non-test Markdown directly under `lat.md/` that the prompt emphasises (compliance-trade, information-programs, finance, finance-night, scoring, tool-catalog, tool-plumbing, tools, lat.md, provenance-integrity), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, and `deferred/` were excluded. (`lat.md/.cache/**` appeared only in grep noise and was not used as evidence.)
- **Runtime:** not re-probed. No `bun test`, no check chain, no fixed-seed public-dispatcher probe, no live model provider. Operator authorization for a dispatcher probe was not present; the prompt's optional probe was therefore skipped and all runtime behavior is marked unproven.
- **No source modifications:** no code, test, catalog, config or `lat.md/` file was changed. Only the seven report markdown files in this folder were written.

## 2. Label ledger for material claims

| Claim | Label |
|---|---|
| Every named tool has exactly one `TOOL_REGISTRY` entry; duplicates throw at construction | source-verified |
| `providerVisibleTools` hides `placeholder`/`agentSafe:false`; none of the records/compliance/programs tools is hidden | source-verified |
| `availableToolsForState` phase/domain predicates admit the records surface (`file_log_entry` M/A/E; status tools `*`) | source-verified |
| Dispatcher guards (call-id length, JSON, 64 KiB args, canonical failure key + 3-strike lock, phase, domain, bankruptcy, closed schema, dry-run) run before handlers | source-verified |
| `file_log_entry` mutates a bounded 120-row log with unique generated ids; `filedByAgent:true` | source-verified |
| M-38-1: unbound action+target match clears several due work orders | source-verified |
| `actor`/`work_order_id` accepted by dispatch validation but absent from the provider-facing `file_log_entry` schema | source-verified (static derivation) |
| Scheduler completion path calls `recordCompletedWorkOrder`; `verify_field` calls `withAutoRecordedWorkOrders` | source-verified |
| `executeCommand` has no live tick/work-order caller; `@intentional-unwired` | source-verified + committed-artifact |
| Night sweeps (`sweepComplianceFilings`, `auditComplianceFilings`, `sweepMmpDeadlines`) have live callers in `settlementSweepsNight` | source-verified |
| R-38-02: never-filed requirement charged one day vs full lateness for late filing | source-verified |
| Verification with state requires a workOrderId-bound log row; hand-typed `loggedActions` only counts in the stateless path | source-verified |
| Chain audit validates duty id / chain id / evidence tool; `traceable` requires all duties complete | source-verified |
| Clean-audit credit posts 5,000c once to cash/other_income; NAV bucket zeroed after settlement | source-verified |
| `chainTimeCostMinutes` has two live callers (foundation, w3-read) | source-verified |
| `close_program_documents` persists closure markers and unlocks FSA payment without posting new money | source-verified |
| Ledger postings balanced; `POST-` sequence monotonic; once-keys prevent double posting | source-verified |
| Prior report / frontend UX report | historical |
| Authority-map intentional-unwired note; `docs/reference/scripted-year-baseline.json` figures | committed-artifact |
| Any claim that a seed-specific run reached terminal state or profitability | **not claimed** (runtime not re-probed) |

## 3. Gate-by-gate stage result

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Orientation | ✓ | ✓ | ✓ (reads) | ✓ | ✓ | ✓ (invariants) | ✓ | Fully functional |
| 2 Filing | ✓ | ✓ (`actor`/`work_order_id` accepted at dispatch) | ✓ | ✓ but M-38-1 + actor drift | ✓ (specific rejection codes) | ✓ (bounded, invariant) | ✓ (free) | Partially functional |
| 3 Gap closure | ✓ | ✓ | ✓ (both live backfill paths) | ✓ but M-38-1 | ✓ | ✓ | ✓; `executeCommand` dead helper | Partially functional |
| 4 Filings | ✓ | ✓ | ✓ | ✓ but R-38-02 + unknown-type OK | ✓ | ✓ (once keys) | ✓; inverted penalty | Partially functional |
| 5 Verification | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Fully functional |
| 6 Documents/programs | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Fully functional |
| 7 Profit | — | — | — | — | — | — | n/a | Not verifiable (no runtime); economics flagged |

## 4. Helper / caller audit (dead-code check)

| Helper | Live caller | Result |
|---|---|---|
| `fileOperationsLog` | `tools/registry/records.ts#file_log_entry` | live |
| `recordsDue` / `operationsLogCoverage` | `records.ts#get_records_status`, `verification.ts#verificationFieldsFor` | live |
| `operationsLogAlerts` | `engine/observe-views.ts:5046` (alert fan-in) | live |
| `recordCompletedWorkOrder` | `engine/scheduler/index.ts:2540` | live |
| `withAutoRecordedWorkOrders` / `autoLoggedEntries` | `tools/registry/scheduler.ts#verify_field:1136` | live |
| `loggedActionsFor` / `loggedWorkOrderIdsFor` | `engine/verification.ts#verificationEvidenceForState` | live |
| `evaluateVerificationCheck` / `recordVerificationOutcome` | `scheduler.ts#verify_field` | live |
| `cleanAuditCreditCents` | `records.ts#get_verification_status`, `verification.ts#recordVerificationOutcome` | live |
| `recordChainAudit` / `chainAuditReport` | `foundation.ts` handlers | live |
| `allDuties` / `chainTimeCostMinutes` | `foundation.ts:1164/1298`, `w3-read-tools.ts:638` | live |
| `sweepComplianceFilings` / `auditComplianceFilings` / `sweepMmpDeadlines` | `finance/lending-night.ts#settlementSweepsNight:120-126` | live |
| `complianceRequirements` | `compliance.ts#get_nmp_status` handler | live |
| `programDocumentClosure` / `programDocumentClosureStatus` | `programs.ts#close_program_documents` | live |
| `postLedgerEntry` | all filing/penalty/fee handlers and Night sweeps | live |
| `executeCommand` | none (public re-exports only) | **intentionally unwired** — doc drift F-38-07 |

## 5. Prior-audit status reconciliation

| Prior ID | Title | Current status |
|---|---|---|
| M-38-1 (= R-38-01) | One unbound log entry clears several work orders | **Still open** — re-verified at `operations-log.ts#allDueRecords:268-274` |
| R-38-02 | Never filing cheaper than filing late | **Still open** — `compliance.ts#sweepComplianceFilings:339-446`; owner-policy note preserved |
| M-38-3 | (prompt: reclassified intentional design) | **Not re-reported** per prompt instruction |
| R-38-04 | Actor identity unvalidated / machine entry claims owner | **Still open, narrowed** — caller actor is now ignored rather than honoured; machine rows still hardcode `owner` |
| R-38-05 | Implementation-map docs absent | **Resolved** — docs exist and were read |

## 6. Impossibility / impossibility-adjacent arithmetic (source-derived)

- `MAX_OPERATIONS_LOG_ENTRIES = 120` and `MAX_DUE_RECORD_ALERTS = 12`: coverage is computed over the last 120 completed recordable orders and the due list over at most 12, so late-season coverage stays meaningful but a >12-order gap is only partially listed in one observation. Not an impossibility, but a bounded-observation fact.
- A single 365-day season is the horizon (`DAYS_PER_CROP_YEAR = 365`); no bearing/audit-period arithmetic exceeds it. The clean-audit credit is once per `yearIndex`, so at most one 5,000c posting inside the horizon — a bounded ceiling, not a mint.
- `file_report` acreage deadline (day 137) and FILING_AUDIT_DAY (330) both fall inside the horizon; MMP anniversary grace (30 days) and construction-review 90-day window are reachable within a season.

## 7. Final declaration

No test command was run; no dispatcher was probed; no model provider was invoked. All findings are derivable from the cited current source. Overall verdict: **Partially functional** — technical support present, persona economics not verifiable, with 5 Medium and 2 Low findings as enumerated in `findings-and-fixes.md`.
