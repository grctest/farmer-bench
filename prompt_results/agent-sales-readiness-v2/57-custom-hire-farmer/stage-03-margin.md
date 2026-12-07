# Stage 3 - Margin

`customWorkMarginCents`: is the margin basis posted to cash, or only displayed?

## Gate verdict

**Partially functional.** The margin value reaches cash, but it is computed from a synthetic
rate/units pair rather than the offer, so the reported margin is not the offer margin.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Helper | `customWorkMarginCents({rateCents, units, fuel, labor, wear, travel})` | `src/farmbench/engine/ancillary-income.ts:132-143` | source-verified |
| Revenue | `customWorkRevenueCents` = round(rate x units) | `ancillary-income.ts:107-114` | source-verified |
| Cost | `customWorkCostCents` = sum of four cost fields | `ancillary-income.ts:117-129` | source-verified |
| Live caller | `rateCents: 1`, `units: recordedCents` | `src/farmbench/tools/registry/finance.ts:2640-2647` | source-verified |
| Cash effect | `netCents = margin - liability` debited to cash | `finance.ts:2648`, `:2671-2688` | source-verified |
| Cost accounts | fuel/labor/repairs/contractor_expense debits | `finance.ts:2689-2724` | source-verified |

## What works

- Costs are posted to real expense accounts and netted into cash; the ledger stays balanced
  (debits = credits = recordedCents when solvent).

## What is broken

- With `rateCents: 1` and `units: recordedCents`, the helper degenerates to
  `recordedCents - costs`, ignoring the actual offer rate and units (F57-10).
- Cost fields are caller-supplied (`finance.ts:2591-2607`), so the margin can be shaped by the
  agent rather than measured from machine hours, fuel or wear.

## Fix

Call the helper with the offer's `rateCents`/`units` and engine-derived costs (fuel burn, operator
hours, wear) rather than caller cents.
