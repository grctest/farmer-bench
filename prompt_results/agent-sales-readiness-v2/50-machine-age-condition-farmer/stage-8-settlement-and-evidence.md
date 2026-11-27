# Stage 8 — Settlement and evidence

A fixed-seed artifact publishes a machinery auction mechanic scenario with a balanced ledger, but no age/repair counterfactual, no engine-hour report and no validity gate on the provisional depreciation constants.

## What works

- `docs/reference/scripted-year-baseline.json` publishes `machinery_resale_auction` (seed 1, `profitCents:-363522`, `ledgerBalanced:true`, `list_machine_auction`/`settle_machine_auction` codes) from `src/farmbench/runner/scripted.ts:1139-1155`; main-year flags are checked bidirectionally by `scripts/check-reference-year.ts` ([[lat.md/validity-evidence#Baselines]]).
- 4-phase/1460-tick clock and dual-basis scoring remain intact ([[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]]).

## What is broken or missing for an AI agent

- **No valuation-validity seam.** `src/farmbench/engine/validity.ts` does not exist; only `src/farmbench/public/validity.ts` re-exports `ops-validity.ts`. No validity helper calls `machineAgeYears`, `fullConditionValueCents`, `USED_MACHINE_CONDITION` or `AUCTION_AGE_DEPRECIATION_PER_YEAR`, so a stale/uncalibrated valuation cannot be flagged. [[lat.md/validity#Publication gates]]
- **Provisional constants ungated.** `AUCTION_AGE_DEPRECIATION_PER_YEAR` is labelled "provisional, pending M9 review" (`machinery.ts:1101-1102`), and `USED_MACHINE_CONDITION = 58` (`:316`) is catalog-independent; neither has a calibration band.
- **No age/repair evidence.** The reference artifact reports no engine-hour total, age factor or repair NAV delta, and no mechanic scenario buys-used → logs hours → repairs → sells.
- **Doc drift.** `README.md:3` and `lat.md/validity-evidence.md:11` quote figures differing from the JSON's −470,673 / +883,993 / +1,511,275¢.

## How to fix

- Implement an engine-level valuation-validity/calibration seam with a machine-resale band covering the 4%/5% age curves and the used-condition basis, or remove the dead reference from docs/prompts.
- Add a `machine_age_resale` mechanic scenario publishing hours, ageYears, hammer factors, repair `netNavCents` and machinery NAV; reconcile baseline prose with the JSON.

## Evidence

Artifact: `docs/reference/scripted-year-baseline.json`; `src/farmbench/runner/scripted.ts:1139-1155`; `machinery.ts:316,1101-1102`; absence of `src/farmbench/engine/validity.ts`; `README.md:3`; `lat.md/validity-evidence.md:11`. Runtime probe unavailable (F-08).
