# Stage 1 — Identity and terms (crop insurance)

Verdict: **pass** — deadlines and prevented-planting factor are published and state-derived; a caller cannot set rate/price/premium. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `createInsurancePolicy` defaults 15/137/200 | source-verified | `engine/insurance-engine.ts:134-138` | pass |
| `preventedPlantingCents` factor 0.55 | source-verified | `insurance-engine.ts:202-208` | pass |
| `RMA_INSURANCE_DEADLINES` from `RMA_DEADLINES` | source-verified | `insurance-engine.ts:22-27` | pass |
| `get_insurance_status` single entry, phase `*` | source-verified | `tools/registry/observe.ts:1118` | pass |
| Caller `aph`/`projectedPriceCents`/`premiumRate`/`subsidyPct` ignored | source-verified | `tools/registry/insurance.ts:97-101` | pass |

## Full trace

- **Public tool/action + schema:** `get_insurance_status` / `get_insurance`; generated schema carries `policyId`, `crop`, `coverageLevel`, `insuredAcres` but not `premiumRate`/`premiumCents`/deadlines (F-01, low impact because those are ignored).
- **Registration/availability:** `insuranceToolEntries` and `observeToolEntries`, each spread once; no availability predicate.
- **Handler:** `insurance.ts#enroll_insurance:66-165`, `observe.ts#get_insurance_status:1118-1180`.
- **Engine mutation:** none on read; enrollment writes `state.insurance.policies`.
- **Scheduler/Night:** `insuranceBillingNight`/`insuranceSettlementNight` consume persisted policy.
- **Persisted state/invariants:** `InsurancePolicy` fields incl. claim workflow markers (`insurance-engine.ts:67-104`).
- **Observation/alert:** status returns `rmaDeadlines`, policies, hold flags, premiums, non-crop policies.
- **Ledger/NAV:** premium posted on due day; indemnity at year end.
- **Fix refs:** F-01 (schema).
