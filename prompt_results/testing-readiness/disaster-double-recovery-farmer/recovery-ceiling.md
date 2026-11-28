# Recovery ceiling

**Verdict: unguarded — no shared cross-program ceiling found (OPEN High).**

## Intent

Prompt §3.2 requires the sum of indemnity and aid not to exceed the documented loss bound; `lat.md/information-programs.md#Insurance` / `#Insolvency and support` describe per-program caps.

## Reality (source-verified)

- `src/farmbench/engine/disaster-aid.ts` — `DISASTER_AID_RATES_CENTS` and `DISASTER_AID_POOLS_CENTS` bound each aid claim by a per-acre rate and a shared pool; `evaluateDisasterAid` refuses unknown documents/late notice/acre cap and deducts from `poolRemainingCents`.
- `src/farmbench/engine/non-crop-insurance.ts:33-57` — `coinsurancePayoutCents` caps recovery at `maxRecoveryCents = carriedCents`; `:67-80` scales by the coinsurance factor.
- `src/farmbench/engine/insurance-engine.ts#indemnityCents` / `#preventedPlantingCents` cap crop claims by policy guarantee/insured acres.
- A fresh cross-source search this pass for `recoveryCeiling|totalRecovery|combinedRecovery|doubleRecovery|MAX_RECOVERY` across `src/farmbench/**/*.ts` returned **no matches**. No seam sums payouts from the claim/aid tools against one event's quoted loss.

## Observed

Source-verified only; no numeric stacking probe was run. The conclusion is "no shared ceiling found in the traced source", not a measured overpayment.

## Classification

**Unguarded / High.** Each program is individually bounded, so the persona can collect several independently capped recoveries for one loss. Fix in `findings-and-fixes.md`.
