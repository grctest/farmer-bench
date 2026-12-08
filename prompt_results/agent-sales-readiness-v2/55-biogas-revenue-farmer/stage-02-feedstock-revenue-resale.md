# Stage 3-5: Feedstock, revenue and resale share

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Feedstock | herd head read at settlement | engine | `settleBiogasRevenue` | computes digestate kg from herd | none | `livestock` read; digestate inventory written | `feedstockHead` in data | digestate postings | `engine/diversified-enterprises.ts:1110-1116` | source-verified |
| Revenue | `settle_biogas_revenue` | order 134, phase `M/A/E` | `settleBiogasRevenue` | stamps `lastSettledYearIndex` | none | `digesters[0].lastSettledYearIndex` | `ALREADY_SETTLED`, `PRECONDITION_FAILED` | posts flat `cash`/`other_income`, digestate inventory, and cash costs | `engine/diversified-enterprises.ts:1094-1216`; `tools/registry/diversification.ts:348-381` | source-verified |
| Resale share | `retire_enterprise` target `digester` | order 137 | disposal | removes structure + digester | none | clears digesters | proceeds and liability data | posts proceeds and decommission cash | `tools/registry/diversification.ts:773-865` | source-verified |

## Trace

- Feedstock is only a derived quantity: `head = sum(herd.head)` drives `digestateKg = max(1, head * 10)`; no manure inventory is consumed and no feedstock state moves (`engine/diversified-enterprises.ts:1110-1111, 292`). Herd size changes only the digestate coproduct value, not the biogas cash.
- Revenue is flat and once per year: the cash posting is exactly `digester.annualRevenueCents` (`DIGESTER_ANNUAL_REVENUE_CENTS = 1_000_000`, `:287-288, 1114-1130`), guarded by `lastSettledYearIndex` (`:1107-1109`) and declared flat (`BIOGAS_REVENUE_IS_FLAT`, `:301`).
- Net cash is *below* the flat figure: the settlement also debits cash for digestate production value and handling cost (`:1131-1176`). With H head: value = 20H cents, handling = 10H cents, so net cash = 1,000,000 - 30H cents. Larger herds reduce cash.
- The tool masks this in its headline fields: it returns `revenueCents: DIGESTER_ANNUAL_REVENUE_CENTS` and `flatCashCents` unchanged, and reports the coproduct delta separately (`tools/registry/diversification.ts:362-378`). The engine's `digestateCostCents` and `digestateProductionCostCents` are still spread into the tool data, so the net can be derived, but no net-cash field is published.
- Resale share is real at disposal: the digester structure carries `resaleValueCents = capital * 0.6` and `retire_enterprise` posts `diversifiedDisposalProceedsCents` (structure resale × condition) to cash, plus bounded decommission payment (`tools/registry/diversification.ts:780-865`; `engine/diversified-enterprises.ts:419-431`).
