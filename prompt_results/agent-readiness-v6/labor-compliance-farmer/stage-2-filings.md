# Stage 2 — Filings

**Goal:** `file_labour_compliance` with `filingId`/`filing_id` for `minimum_wage_report` and `guest_worker_plan` performs annual-unique, due-day-priced, capped and non-destructive filing.

**Stage status: Fully functional** for filing itself (on-time and late), with a Low preview mismatch (F-04) and an economic exploit created by the follow-up path (F-01, see stage 3).

> **Post-remediation (2026-12-31): Fully functional.** The preview authority now matches settlement including prior unfiled accruals (F-04), and `file_labour_compliance` echoes `recordId` (F-06). The original audit text is preserved above.

## Public surface

| Item | Value |
|---|---|
| Tool / action | `file_labour_compliance` / `file_labour_compliance`, order 96 |
| Domain / phase | compliance / `M/A/E` |
| Provider schema | `{action, filing_id, ...generated domain union}` from `fallbackArgKeysFor` (`input-schema-fallbacks.json#tools.file_labour_compliance`); `filingId` is accepted by dispatch through `normalizeToolArgKeys` even though the schema collapses the alias to `filing_id` |
| Handler | `complianceToolEntries` invoke (`src/farmbench/tools/registry/compliance.ts:941`) |
| Validation | `stringArgAny(input, 'filingId', 'filing_id')` → `isLabourFilingId` (`labour-compliance.ts:130`) else `VALIDATION_ERROR` |
| Engine | `fileLabourFiling(state, filingId, state.clock)` (`labour-compliance.ts:268`) |
| Result codes | `OK`, `VALIDATION_ERROR`, `UNKNOWN_PROGRAM`, `ALREADY_FILED`, `RECORD_CAP_EXCEEDED` |
| Availability | no `available`/`prerequisite`; phase lock only |

## End-to-end trace

| Gate | Trace | Exact symbol(s) | Class |
|---|---|---|---|
| Exposed | single registry entry; provider schema admits `filing_id`; `filingId` alias validates (`validateToolArgs` `ok:true` for both spellings); not a placeholder | `TOOL_REGISTRY[96]`, `exportToolSchemas`, `validateToolArgs` | source-verified |
| Reachable | phase `M/A/E` covers 3 of 4 interactive phases; no domain/capacity/cash requirement; `files` list capped at 30 (10 seasons at 3/yr) | `availableToolsForState`, `MAX_LABOUR_FILINGS=30` | source-verified |
| Executed | handler reads only `filingId`; uses `state.clock.day` (caller cannot supply a date); `ALREADY_FILED` returns original state | `fileLabourFiling` 296-304 (duplicate check), handler 953-967 | source-verified |
| Annual uniqueness | `filings.some(e => e.filingId === filingId && e.yearIndex === clock.yearIndex)`; a new year index succeeds | `fileLabourFiling` 296-304 | source-verified |
| Due-day lateness | `lateDays = max(0, clock.day - requirement.dueDay)`; day == dueDay is on time | `fileLabourFiling` 305 | source-verified |
| Immediate capped penalty | `compliancePenaltyCents(lateDays, dailyPenaltyCents, penaltyCapCents)` (`compliance-system.ts:6`), minus any `priorChargedCents` from an unfiled-obligation charge | `fileLabourFiling` 309-325 | source-verified |
| Ledger posting | balanced `fines` debit / `cash` credit via `postLedgerEntry`; `state.finance.cashCents = accountBalanceCents(ledger,'cash')`; no post when 0 | `fileLabourFiling` 326-345 | source-verified |
| Record id | `LABOURFILING-<yearIndex>-<filingId>` (year-scoped, collision-free) persisted in `filings[]`; **not echoed in the tool result** (F-06) | `fileLabourFiling` 346; handler data 958-965 | source-verified |
| Persisted state | `extendedSystems.labourCompliance = { filings, ppe, obligations }`; invariant checks filingId is a known id, `filedDay` 1..365, `penaltyCents >= 0`, cap 30 | `state/invariants-extra.ts:460-489` | source-verified |
| Observation / alert | `get_labour_compliance_status.filings`, `liabilityPreviews`; filed year disappears from `namedDeadlines` (deadline loop skips a filed year) | `observe-alerts.ts:1115-1132`; `compliance.ts:1002` handler | source-verified |
| Night settlement | none at filing (immediate); `advanceLabourComplianceNight` may charge a follow-up (stage 3) | `labour-compliance.ts:376` | source-verified |
| NAV | fine hits cash (NAV falls by the penalty); no other NAV effect | `scoring.ts` | source-verified |
| Dur-ability | record persists; same-year replay is `ALREADY_FILED` with unchanged state; next year index re-opens | `fileLabourFiling` 296-304 | source-verified |

## Verified behaviour and gaps

- **Non-destructive rejection** — confirmed: every failure branch returns the input `state` unchanged (`{state, code, data}` at `compliance.ts:964-967`).
- **Annual uniqueness** — confirmed for `yearIndex`, so a second annual cycle can file again (subject to F-02 on the follow-up path).
- **Penalty cap** — confirmed: `compliancePenaltyCents` clamps to `penaltyCapCents`; `fileLabourFiling` subtracts an already-charged unfiled obligation delta.
- **Liability preview mismatch (F-04):** `followUpCents` and `annualLiabilityCents` count `labourFollowUpPenaltyCents` (3,000c) in addition to the immediate penalty, but the Night follow-up charges only `max(0, 3,000 - record.penaltyCents)` (0 for any lateDays >= 2). A day-61 minimum-wage filing returns `annualLiabilityCents: 4500` and settles 3,000c.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Registered exactly once; provider-visible; correct phase/domain | pass | source-verified |
| Schema admits `filing_id` and `filingId` | pass (dispatch normalizes; boundary validates both) | source-verified |
| `minimum_wage_report` and `guest_worker_plan` accepted; unknown id refused | pass | source-verified |
| Annual uniqueness per `(filingId, yearIndex)` | pass | source-verified |
| Due-day lateness + immediate capped penalty | pass | source-verified |
| Penalty posted once to `fines`/`cash` and reconciled | pass | source-verified |
| Record id created and unique | pass (not returned by tool — F-06 Low) | source-verified |
| Rejection leaves state unchanged | pass | source-verified |
| Preview equals settlement | **fail** (F-04 Low) | source-verified |
| Runtime probe | not run | — |
