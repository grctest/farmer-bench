# Stage 1 - Policy authority

APH, coverage and premium come from persisted policy state and the catalog,
never from a caller label.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `enroll_insurance` (insurance domain) | source-verified `src/farmbench/tools/registry/insurance.ts:181-420` |
| Coverage levels | 65/75/80/85 only | source-verified `insurance.ts:308-319` |
| Premium | `rmaInsurancePremiumCents(crop, coverage, acres)` from the catalog | source-verified `insurance.ts:389-400`, `src/farmbench/engine/insurance-engine.ts:350-361` |
| APH | `aphYieldFromHistory` over persisted yields, else the catalog profile | source-verified `insurance.ts:369-380`, `insurance-engine.ts:436-470` |
| Caller knobs | `aph`, `premiumRate`, `harvestPriceCentsPerBu` etc. ignored and echoed | source-verified `insurance.ts:344-356`, `:410-417` |
| Policy record | crop, coverage, APH, premium, acres persisted on `state.insurance.policies` | source-verified `insurance.ts:380-407` |
| Guarantee | `aph * coverageLevel * projectedPriceCents` | source-verified `insurance-engine.ts:364-371` |
| Renewal / cancel | cancel only before a current-year claim; renewal is date-gated | source-verified `insurance.ts:189-307` |
| Observation | `get_insurance_status` lists policies and holds | source-verified `src/farmbench/tools/registry/observe.ts:1186-1230` |

## Trace

`enroll_insurance` -> validates the coverage row from the catalog
(`insurance.ts:308-320`) -> derives APH from history or profile (`:369-380`)
-> posts the farmer-paid premium share at billing Night
(`finance/insurance-night.ts:56-128`) -> persists the policy. No caller value
enters APH, rate or premium.

## Gates

- Exposed: **pass** - registered, provider-visible.
- Reachable: **pass** - cash and a known crop.
- Executed: **pass** - persisted policy, premium billed once per year
  (`premiumBilledYearIndex` guard, `insurance-night.ts:68-72`).
- Effective: **pass** - APH and coverage are persisted and read by the
  guarantee and indemnity.
- Observable: **pass** - status tool.
- Durable: **pass** - coverage year index accompanies the policy.
