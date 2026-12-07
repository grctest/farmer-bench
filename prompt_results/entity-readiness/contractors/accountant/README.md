# Accountant (`accountant`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-13-accountant.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`SPECIALISTS.accountant = { label: 'Accountant', costCents: 20_000, lagDays: 5, accuracy: 0.88, bias: 0.02, conflict: false }` (`src/farmbench/engine/consultation.ts`) - matches the prompt.

The tax surface the accountant advises on is real and separate from the consultation itself: `src/farmbench/engine/tax.ts` (`stateDerivedTaxPosition`, `validateTaxElection`, `TAX_FILING_WINDOW_START_DAY`, §179/bonus/MACRS election state) and the `finance-tax.ts` tools (`pay_estimated_tax`, `file_tax_return`, `close_period`, statements). The prompt's `professional_fees` ledger account is the consultation charge.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` |
| 2 | Fee/lag | Fully functional | 20,000c, 5-day reply |
| 3 | Accuracy/bias/conflict | Fully functional | 0.88 / 0.02 / no conflict |
| 4 | Topic scope | Fully functional | finance/tax topics |
| 5 | Brief/capacity | Fully functional | shared caps and brief rules |
| 6 | Tax election advice | Fully functional | advice is advisory; the election itself is validated by `tax.ts#validateTaxElection` at filing |
| 7 | Ledger | Fully functional | fee posts to `professional_fees`; filing posts tax entries once per year with markers |
| 8 | Profit/invariants | Not established | 20,000c vs tax saved needs a run |

## Findings

No material finding. The accountant cannot file for the agent - advice only - and the filing path remains the agent's action with engine validation.
Method: [verification.md](verification.md).
