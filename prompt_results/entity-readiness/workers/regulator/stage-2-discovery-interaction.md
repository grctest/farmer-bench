# Stage 2 - Discovery and interaction

Question: can an agent discover `regulator` and initiate the documented interaction (a regulator compliance event) through a public tool?

## Verdict

Partially functional. Discovery is complete, and breach-driven interactions (violations, Night inspection, fines) work end to end. The documented filing interaction `file_report` is **not expressible from the provider surface**: its generated schema omits `report_type`, the only argument its handler dispatches on. This is REG-04 (High).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Discovery by id | `src/farmbench/tools/registry/community.ts#communityToolEntries` `get_reputation` reads `counterpartyId`/`counterparty_id`/`id` | source-verified | Pass |
| Discovery in observation | `observe-views.ts:5159` -> `observe.ts:3880-3882` | source-verified | Pass |
| Availability predicate | No `available`/`prerequisite` on `get_reputation`; phase `*` | source-verified | Pass |
| Filing tool registered | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` `file_report` (order 34, domain compliance, phase `M/A/E`) | source-verified | Registered, provider-visible |
| Filing tool handler branches | `compliance.ts:488-630` dispatches on `stringArgAny(input, 'report_type', 'reportType')` (line 490): nmp, application_records, mmp, mmp_annual_update, mmp_initial, construction_review, named requirement ids | source-verified | Branches exist |
| Provider schema admits `report_type` | `src/farmbench/tools/registry.ts` line 804 builds `withRequiredArgs(name, fallbackInputSchema(tool))`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (line 1417) merges `TOOL_ARG_KEYS_BY_NAME['file_report']` (absent) with `COMMON_TOOL_ARG_KEYS` (line 1216, no `report_type`) | source-verified | **Fail - REG-04** |
| Dispatch schema admits `report_type` | `registry.ts#validationSchemaFor('compliance', true)` is `additionalProperties: false` over `VALIDATION_ARG_KEYS`; `report_type` is in none of the contributing sets | source-verified | **Fail - REG-04** |
| Caller can trigger the documented event | `file_report` with only `action` returns `OK` with no state change (handler finds no `report_type`, reaches the no-op penalty branch, `compliance.ts:630-654`) | source-verified | Misleading success |
| Breach interaction exists | `recordViolation` (`compliance.ts:1066-1100`) called from ~30 handlers (label checks, manure, water, welfare, residue, logistics, certifications...) | source-verified | Pass |
| Night inspection | `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` (lines 18-115), wired in `finance-system.ts:187` | source-verified | Pass |
| Fines settle | `payOrAccrue(next.ledger, ..., 'fines', fineCents)` in `inspectionLotteryNight` lines 66-82 | source-verified | Pass |
| Observation points at filing tool | `src/farmbench/engine/observe-alerts.ts` lines 779-798: `compliance_filing` deadline with `enablingTool: 'file_report'` | source-verified | Points at REG-04-broken tool |

## Trace

The agent can discover the counterparty from observation (`regulatorStanding`) or `get_reputation`, and it can incur a regulator event by breaching a rule: the offending handler persists a `ComplianceViolation` through `recordViolation`, and the Night lottery (`inspectionLotteryNight`) draws a seeded inspection per uninspected violation (10% base, +15% per prior offence of the same kind), charges `INSPECTION_FINE_CENTS[kind]` scaled by `1 + 0.25 * repeat` through `payOrAccrue`, marks the violation inspected, and applies a regulator reputation hit (`recordViolationReputation(next, 'inspection', caught > 1)`).

The documented *filing* interaction is broken at the boundary. `file_report`'s handler reads `report_type`, but the provider schema is generated from the fallback key inventory, which has no `report_type` entry for this tool, and the dispatch schema is a closed object that likewise lacks it. The model-facing description still instructs the agent to "File a report ... For report_type mmp ...", so a schema-driven agent is told to use an argument it cannot send. A call that sends only `action` succeeds with `OK` and no mutation, which hides the failure. Obligations that have a dedicated tool (acreage report via `file_acreage_report`, labour filings via `file_labour_compliance`, operations records via `file_log_entry`) remain reachable; the `file_report`-only paths (MMP initial/annual update, construction review, application-record snapshots, movement records, insurance sales closing, prevented-planting notice, lease notice, property-tax installments) are not.

## Findings

- **REG-04 (High)** - `file_report` provider and dispatch schemas omit `report_type`. See [findings-and-fixes.md](./findings-and-fixes.md#reg-04).
