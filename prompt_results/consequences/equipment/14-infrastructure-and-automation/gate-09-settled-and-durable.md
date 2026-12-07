# Gate 9 — Settled and durable

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Repairs, annual maintenance, energy settlement, sensor service |
| Handler | `postLedgerEntry`; `chargeAutomationAnnualMaintenance` (`automation-assets.ts:401`); `settleEnergyContracts` (`diversified-enterprises.ts`) |
| Engine mutation | balanced entries; cash from ledger |
| Scheduler / Night caller | Night maintenance and energy ticks |
| Persisted state | ledger postings |
| Observation | posted flags/once keys |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV | repairs/utilities/fuel debit, cash credit |
| Exact source symbol | `postLedgerEntry`, `chargeAutomationAnnualMaintenance` |
| Evidence class | source-verified |

Annual maintenance is charged from persisted install/condition state; replay guards exist for the fuel-leak and drift keys. Energy-contract settlement was not traced end to end (see verification).
