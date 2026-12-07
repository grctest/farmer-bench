# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer
standing, or is the mechanic cosmetic?

## Gate verdict

**Not verifiable at runtime; source shows the reference year never exercises custom-work offers.**
The mechanic is not cosmetic (it posts cash), but it is not exercised by the scripted/reference
paths.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Cash landing | real cash debit/credit and `custom_work`/`losses` postings | `src/farmbench/tools/registry/finance.ts:2671-2756` | source-verified |
| NAV | cash and ledger accounts feed NAV; no separate receivable | `finance.ts:2751-2757` | source-verified |
| Buyer standing | counterparty reputation | `finance.ts:2787-2796` | source-verified |
| Scripted year | wage-only ancillary income (`offFarmHours: 1`) | `src/farmbench/runner/scripted.ts:703-706` | source-verified |
| Scripted custom_hire step | wage-only | `src/farmbench/runner/scripted.ts:1276-1284` | source-verified |
| Reference lens 57 | wage-only (`wageCentsPerHour` 10_000 vs 1_000) | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1495-1511` | source-verified |
| 365-day probe | not run (not authorized) | - | not re-probed |

## What works

- Source shows cash and income postings are real, not notice-only.

## What is broken

- The only committed 365-day path uses off-farm wages, so no evidence exists that a posted custom
  offer, late liability or standing hit ever lands in a full-season run (F57-01/F57-03).

## Fix

Add a scripted/lens arm that posts an offer and settles it through the season, then re-probe with
seed 42 and assert cash, cap truncation and standing deltas.
