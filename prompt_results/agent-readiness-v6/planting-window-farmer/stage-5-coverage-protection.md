# Stage 5 — Coverage protection

`enroll_insurance` (`M/A/E`), `file_acreage_report` (`M/A/E`), `claim_prevented_planting` (`M/A/E`), `get_insurance_status` (`*`); final-planting voids; prevented-planting settlement; indemnity ledger/NAV.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `enroll_insurance` `insurance.ts:116`; `claim_prevented_planting` `:596`; `file_acreage_report` `finance.ts:1655`; `get_insurance_status` `observe.ts:1189` |
| Reachable | pass | phases declared `M/A/E` / `*`; prerequisites surfaced as enabling tools |
| Executed | pass | `settleDuePreventedPlanting` called at Night (`lending-night.ts:126`); `insuranceSettlementNight` (`finance-system.ts:176`) |
| Effective | partial | `coverageVoidForFilings` (`insurance-night.ts:277`) consumes filed acreage (`filedAcreageFor` `programs.ts:1078`) |
| Observable/recoverable | pass | `get_insurance_status` publishes filed acreage and enabling `file_acreage_report` (`observe.ts:1345-1371`) |
| Settled/durable | pass | indemnity posts once through the Night sweep |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: four entries; actions/aliases admitted through `fallbackArgKeysFor` including `enroll_insurance` price args (`input-schema-fallbacks.ts:185`).
- Registration/availability: one entry each.
- Handler: `insuranceToolEntries` (`insurance.ts:112`).
- Engine mutation: policies, prevented-planting claim keys.
- Scheduler/Night caller: `insuranceSettlementNight` imported by `finance-system.ts:22` and invoked `:176`; `settleDuePreventedPlanting` imported by `lending-night.ts:45` and invoked `:126`.
- Persisted state/invariants: policy claim-year, one-time prevented-planting fund keys.
- Observation/alert: status tool + `enablingTool`.
- Ledger/NAV: indemnity through the finance ledger.
- Source symbols: `settleDuePreventedPlanting` `insurance-engine.ts:447`; `coverageVoidForFilings` `:916`; `filedAcreageFor` `programs.ts:1078`.
- Evidence class: source-verified (call sites), runtime not re-probed.

Partial because the one-time/void economics cannot be proven without a runtime probe.

Verdict: **Partially functional** (technical wiring source-verified; economic result not verifiable).
