# Stage 5 — Coverage protection

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

enroll_insurance (M/A/E) before sales-closing, file_acreage_report (M/A/E), claim_prevented_planting (M/A/E) with real policy/event/filed acres and get_insurance_status (*); coverage voids, prevented-planting Night settlement, indemnity ledger/NAV and enabling codes.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/insurance.ts#enroll_insurance / #claim_prevented_planting; src/farmbench/tools/registry/finance.ts#file_acreage_report; src/farmbench/tools/registry/observe.ts#get_insurance_status` | all entries present with declared phases | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#enroll_insurance / #file_acreage_report / #claim_prevented_planting` | policyId/filedAcres/crop/event fields admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation | source-verified |
| Handler | `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` | checks policy, active event and filedAcreageFor | source-verified |
| Engine mutation | `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting / #coverageVoidForFilings` | indemnity and filing-void math | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight; src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | Night callers for prevented-planting and coverage void | source-verified |
| Persisted state / invariants | `src/farmbench/engine/programs.ts#filedAcreageFor` | filed acreage persisted | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | insurance deadlines surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | indemnity posts to cash | source-verified |

## Positive path

A real policy plus active event plus filed acres produces a one-time indemnity at Night with a ledger posting and NAV cash effect; late planting without an endorsement voids coverage and applies the yield factor.

## Negative / guard path

Missing policy/event/filing or a coverage void returns a specific rejection with an enabling tool; V28-01 lets a caller bypass the void with no priced endorsement.

## Exact citations

- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`
- `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings`
- `src/farmbench/engine/programs.ts#filedAcreageFor`
- `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V28-01 | High | coverage void bypass. |
