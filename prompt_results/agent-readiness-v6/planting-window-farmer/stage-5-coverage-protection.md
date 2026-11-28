# Stage 5 — Coverage protection (planting-window farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

Insurance enrollment, acreage filing, prevented-planting claims and status reads are source-supported with Night settlement and ledger/NAV posting. Partial because the final-planting override (V28-01) voids coverage protection through a caller flag, and ownership citations are stale (V28-03).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `enroll_insurance` (M/A/E) | `insurance.ts#insuranceToolEntries:66` | source-verified |
| `file_acreage_report` (M/A/E) | `finance.ts#financeToolEntries:1280` | source-verified |
| `claim_prevented_planting` (M/A/E) | `insurance.ts#insuranceToolEntries:459` | source-verified |
| `get_insurance_status` (`*`) | `observe.ts#observeToolEntries:1134` | source-verified |
| Coverage-void helper | `insurance-engine.ts#coverageVoidForFilings` | source-verified |
| Prevented-planting settlement | `insurance-engine.ts#settleDuePreventedPlanting`; `finance/insurance-night.ts#insuranceSettlementNight` | source-verified |
| Filed acreage | `programs.ts#filedAcreageFor` | source-verified |
| Final coverage | `timing-curves.ts#finalPlantingCoverage:969-979` | source-verified |

## Complete trace

- **Public tool/action & schema:** the four tools above, correct phases; `activate_work_order` at `scheduler.ts:335` for queued orders.
- **Registration & availability:** single entries at the listed owners; claim requires real policy + active event + filed acreage (handler guards).
- **Handler:** enrollment/filing/claim handlers mutate programs/insurance state; `get_insurance_status` is read-only.
- **Engine mutation:** prevented-planting claims create scheduled indemnity items.
- **Scheduler/Night caller:** `settlementSweepsNight` (`finance/lending-night.ts`) and `insuranceSettlementNight` post due indemnities once.
- **Persisted state/invariants:** policies, filings and claims persist across ticks/year; `assertStateInvariants` checks one-time settlement.
- **Observation/alert:** `get_insurance_status` discloses coverage and enabling tools; deadlines from `buildObservation`.
- **Ledger/NAV settlement:** indemnity posts to ledger and NAV once.
- **Exact source symbols:** `insurance-engine.ts#settleDuePreventedPlanting/#coverageVoidForFilings`, `programs.ts#filedAcreageFor`, `finance/insurance-night.ts#insuranceSettlementNight`, `finance/lending-night.ts#settlementSweepsNight`.

**Findings:** V28-01 (High) — caller override restores coverage after the final date; V28-03 (Low) — stale owner citations for `file_acreage_report`/`get_insurance_status`. One-time indemnity, date units and enabling tools are otherwise source-supported.
