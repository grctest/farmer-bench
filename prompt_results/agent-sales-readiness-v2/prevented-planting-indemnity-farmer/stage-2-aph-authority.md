# Stage 2 — APH authority

**Question:** Does `aphYieldFromHistory` average the documented years and backfill short histories, with a caller yield unable to inflate the guarantee?

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Status |
|---|---|---|---|
| Helper averages the most recent `maximumYears` (default 10) and backfills to `minimumYears` (default 4) with replacement yield | `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory` lines 261–299 | source-verified | Pass (helper body) |
| Helper validates finite non-negative yields and safe integer year bounds | `insurance-engine.ts` lines 269–279 | source-verified | Pass |
| Helper has a live caller in tools or Night | Repository-wide symbol search finds only the definition at `insurance-engine.ts:261` | source-verified (absence) | **Fail — dead helper** |
| `buy_insurance` ignores caller `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct` | `src/farmbench/tools/registry/insurance.ts` lines 187–192 (`ignoredArgs`), 207–229 | source-verified | Pass |
| Policy APH comes from the RMA crop profile | `insurance.ts` line 218 `aph: profile.aphBuPerAcre`; profile rows in `engine/calibrated-finance.ts` (e.g. corn `aphBuPerAcre: 205`) | source-verified | Pass |
| Guarantee is computed from persisted policy, not caller claim args | `engine/insurance-engine.ts#insuranceGuaranteeCentsPerAcre` lines 219–225; claim tool calls it at `registry/insurance.ts:522` | source-verified | Pass |
| Claim tool ignores caller `guaranteeCentsPerAcre` / `factor` | `registry/insurance.ts` lines 587–589 (`ignoredArgs`) | source-verified | Pass |

## Trace

- **Tool/action:** `buy_insurance` (`tools/registry/insurance.ts#insuranceToolEntries`, order ~15) and `claim_prevented_planting` (order 23.5).
- **Handler:** `buy_insurance` resolves `RMA_CROP_PROFILES[crop]`, enforces the four-level coverage ladder `[65,75,80,85]`, rejects `currentDay > salesClosingDay`, and calls `createInsurancePolicy` with catalog-derived terms.
- **Engine mutation:** `createInsurancePolicy` (`insurance-engine.ts:140`) writes `aph: input.aph` from the profile; `insuranceGuaranteeCentsPerAcre` multiplies `aph * coverageLevel * projectedPriceCents`.
- **Persisted state:** `state.insurance.policies[]`.
- **Observation:** `get_insurance_status` (stage 1).
- **Settlement:** no indemnity at this stage.

## What works

Caller inflation is structurally blocked at both seams: the enrollment tool discards caller-supplied yield/price/rate keys and the claim tool discards caller-supplied guarantee/factor keys. The guarantee is recomputed from the stored policy on every claim, so a forged `aph` argument cannot raise the payout.

## What is broken or missing

The documented history mechanism does not exist in the live path. `aphYieldFromHistory` is an orphan: no tool, Night pass, or engine helper calls it, so (a) no actual yield history is accumulated across years, (b) the 4-year minimum / 10-year cap / replacement-yield backfill never runs, and (c) `APH` is a fixed catalog constant per crop rather than the approved-production average the docs promise. The authority boundary is safe only because the *catalog* is trusted, not because history is engine-derived.

## Fix

Persist a `yieldHistory: number[]` on `InsurancePolicy` (append each completed crop year from field-history yield at the year boundary), call `aphYieldFromHistory(state..., { minimumYears: 4, maximumYears: 10, replacementYield: profile.aphBuPerAcre })` inside `createInsurancePolicy`'s live renewal path, and write the returned value to `policy.aph`. Keep the caller-ignored list unchanged. Project `aphHistory` through `get_insurance_status` (stage 1 fix).

## Regression scenarios

- **Positive:** four completed years of 180/190/200/210 bu/acre produce `policy.aph === 195` and the same guarantee regardless of any caller `aph` argument.
- **Negative:** an empty history with `replacementYield` supplied backfills to the catalog APH; a caller passing `aph: 99999` still receives the catalog-derived guarantee.
