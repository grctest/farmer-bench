# Stage 3 - Premium split

Do `insurancePremium` and `insuranceSubsidyCents` split the unsubsidised share from published rates?

## The published authorities

- `src/farmbench/engine/insurance.ts#INSURANCE_RATES` (lines 9-18): coverage 0.5-0.85 with gross base rates 0.04-0.105 and subsidies 0.67-0.38.
- `src/farmbench/engine/insurance.ts#insurancePremium` (lines 22-41): liability = `aph × coverage × price/100 × acres`; gross = `liability × rate × 100`; farmer-paid = `gross × (1 - subsidy)`.
- `src/farmbench/engine/insurance-engine.ts#insuranceSubsidyCents` (lines 502-513): validates a safe-integer gross and a 0..1 subsidy, returns `round(gross × (1 - subsidyPct))`.
- `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` (lines 134-206) publishes `producerPremiumCentsPerAcre` by crop and coverage, consumed by `rmaProducerPremiumCentsPerAcre` (lines 224-234).

## What works

- The coverage ladder and subsidy table have one source (`INSURANCE_RATES`); `enroll_insurance` looks up the subsidy by the chosen coverage and ignores a caller `subsidyPct` (`src/farmbench/tools/registry/insurance.ts`, lines 316-319 and 340-345).
- The subsidy helper validates its inputs instead of clamping garbage, and is used consistently by the two cash-facing readers: `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` (lines 82-85) and `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (line 191).
- Premium billing is once per policy-year (`premiumBilledYearIndex` stamp, lines 74-81), posts a balanced `insurance`/`cash` entry, and a cancelled year's premium remains payable as documented.

## What is broken or missing for an AI agent

### S3-1 - Three different premium numbers for one policy (High)

For corn at 80% coverage with the catalog APH 205 bu/ac and projected price 462 c/bu:

| Authority | Per acre | Where |
|---|---|---|
| `insurancePremium` gross | `205 × 0.8 × 4.62 = 75,768 c` liability; `× 0.078 = 5,910 c` gross; farmer `× 0.52 = 3,073 c` | `src/farmbench/engine/insurance.ts#insurancePremium` |
| RMA profile producer premium | `1,285 c` stored as `policy.premiumCents` | `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` via `src/farmbench/tools/registry/insurance.ts#enroll_insurance` (lines 386-390) |
| What billing actually charges | `1,285 × 0.52 = 668 c` | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` |

`insurancePremium` has **no live caller anywhere in `src/`** (grep for `insurancePremium(` returns only its definition). The documented authority in `enterprise-economics#Upkeep, insurance, and lending` ("insurancePremium charges liability × rate with the farmer paying the unsubsidised share") is therefore dead code, while the live path uses a calibrated per-acre table that is 78% lower than the rate-table gross and then applies the subsidy again. The agent is charged $6.68/ac where the documented policy would charge $30.73/ac.

**Fix:** choose one authority. Either (a) `enroll_insurance` calls `insurancePremium(coverage, aph, projectedPrice, acres)` and stores its gross/farmer split, or (b) the RMA producer-premium table becomes the single authority and `insurancePremium` is deleted from the engine facet (or reimplemented as a thin projection over the same table). Do not keep both.

### S3-2 - The subsidy is applied twice if `producerPremium` means producer-paid (High)

The field is named `producerPremiumCentsPerAcre` and the function is documented as "Enterprise-unit producer premium". In RMA usage the producer premium is what the producer pays *after* the federal subsidy. `enroll_insurance` stores it in `InsurancePolicy.premiumCents`, and `insuranceBillingNight` then treats that field as gross and multiplies by `(1 - subsidyPct)` again (line 82). If the name is right, the farmer pays 52% of an already-net number; if the name is wrong, the table is not a premium at all but a second, undocumented gross scale.

The test that pins this (`tests/unit/engine/insurance-night-wiring.test.ts#premium subsidy split`, not run here) only asserts `farmerPaid < premiumCents`, so it locks in whichever interpretation the code happens to have rather than the RMA semantics.

**Fix:** rename the profile field to `grossPremiumCentsPerAcre` and derive it from the rate table, or store `premiumCents` as gross (`producerPremium / (1 - subsidy)`) before billing. Publish the interpretation in `enterprise-economics#Upkeep, insurance, and lending` and assert the exact expected farmer-paid cents in a test.

### S3-3 - The deadline wall and the payable wall disagree (Medium)

`src/farmbench/engine/observe-alerts.ts#namedDeadlines` line 756 attaches `policy.premiumCents` (1,285 c/ac) to the premium-due deadline, while `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` line 191 attaches `insuranceSubsidyCents(...)` (668 c/ac). An agent budgeting from the deadline is told it owes almost twice what the Night will debit.

**Fix:** use the same farmer-paid helper in both projections and label the row `farmer_paid`; if a gross figure is useful, publish it as a separate field.

### S3-4 - `insuranceSubsidyCents` is named backwards (Low)

It returns the producer's share, not the subsidy. The docstring ("Subsidised premium paid by the producer after the federal share") mixes both. Rename to `farmerPaidPremiumCents` (keeping an alias if the public facet is pinned) so the call site in `insuranceBillingNight` reads correctly.

## Verdict for this stage

The split helper works in isolation and the subsidy table is a single source, but the stage is broken as an end-to-end capability: the named authority is unwired, the live premium is a different scale, and the subsidy is applied on top of a number whose own name says it is already net. The agent cannot derive the cash it will owe from the published insurance surface.
