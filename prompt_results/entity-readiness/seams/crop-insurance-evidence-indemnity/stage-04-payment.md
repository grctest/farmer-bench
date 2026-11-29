# Stage 4 — Payment

Verifies one indemnity derived from APH/coverage/harvest price posts once on the Night due date.

| Claim | Evidence | Class |
|---|---|---|
| Day-365 settlement wrapper | `engine/finance/insurance-night.ts#insuranceSettlementNight` runs only on day 365 (`lat.md/finance-night.md#Insurance and payroll`) | source-verified, committed-artifact |
| Amount derived from policy state | `insurance-night.ts:233-238` passes `guaranteeBuPerAcre`, `actualBuPerAcre`, `indemnityPriceCentsPerBu`, `policy.insuredAcres` to `indemnityCents` | source-verified |
| Helper arithmetic | `engine/insurance-engine.ts#indemnityCents:228-236` `round(max(0, guarantee−actual) × price × acres)` | source-verified |
| Helper takes caller inputs | same signature is a pure helper; only the Night caller binds it to state — CIE-03 | source-verified |
| Balanced posting | `settledYear`/`settledCents` stamped (`:212-216`, `:240-245`) and invariant guards positive payouts (`invariants-insurance.ts:98`) | source-verified |
| Prevented-planting payment | `settleDuePreventedPlanting:348-399` debits cash/credits other_income and removes the scheduled item | source-verified |

**Trace:** policy + harvest → guarantee/shortfall → `indemnityCents` → ledger + `settledCents` → NAV.
**Verdict:** PASS with CIE-03 (helper purity, not a live exploit).
