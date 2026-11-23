# Stage 4 — Trial balance

## Question

Does `trialBalanceCents` reflect the settled postings the agent sees, and does the agent view consume it?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (line 11) names `trialBalanceCents` as the function that, with `closePeriod`, "verify[s] a closed period." `lat.md/finance.md#Night settlement` (lines 13–17) says statements derive from the same postings. `lat.md/enterprise-economics` and `lat.md/information-programs` rely on the same postings indirectly through `buildFinancialReport`.

## What works

- `src/farmbench/engine/ledger.ts#trialBalanceCents:250-259` is correct in isolation: it maps `CHART_OF_ACCOUNTS` to `{accountId, type, balanceCents}` using `accountBalanceCents`, so it reflects the cumulative settled postings exactly.
- Probe on a concrete ledger: after a 1,000,000 opening and a 50,000 sale, `trialCropSales.balanceCents: 50000`; after `closePeriod` it is `0` and retained earnings rises to `50,000` — the trial balance tracks postings and close correctly.
- The property suite asserts reconciliation against it (`tests/property/engine/ledger.test.ts:45-64,100-140`): `assertReconciled` checks `assets === liabilities + equity + profitAndLossCents` from the trial rows.

## What is broken or missing for an AI agent

- **No live caller.** Repository-wide trace for `trialBalanceCents` found only its definition at `ledger.ts:251`, its import/use in `tests/property/engine/ledger.test.ts:18,53`, and `expectTypeOf` at `:208`. There is no call in `src/` or `scripts/`. It is not exported by `src/farmbench/public/engine-finance.ts:141-148` or any other public barrel. This is exactly the "published helper with no caller" pattern the prompt treats as a defect.
- **The agent's view does not consume it.** Probe: `orientation.observationMentionsTrialBalance: false`, `toolSurface.getObservation.mentionsTrialBalance: false`, `toolSurface.getFinancialReport.hasTrialBalance: false` (that tool returns `window`, `revenueCents`, `expensesCents`, `netCents`, `byAccount` from `buildFinancialReport`, not a trial balance). The 408-tool registry contains no trial-balance tool; `get_trial_results` and `get_strip_trials` are agronomic strip-trial reads, not accounting.
- Because nothing calls it, the "verify a closed period" role claimed by `lat.md/finance.md#Ledger` cannot occur: `trialBalanceCents` returns 48 rows with no `closed` flag (`trialBalanceRowCount: 48`, `trialBalanceHasClosedFlag: false`).

## Fix

1. Call `trialBalanceCents(state.ledger)` in `src/farmbench/engine/observe.ts#buildObservation:667` and publish it as a `ledger.trialBalance` view, with a companion `balanced` flag from `balanceSheetCents`.
2. Add a `get_trial_balance` read-only tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` that returns the same rows plus the closed-through day.
3. Export `trialBalanceCents` from `src/farmbench/public/engine-finance.ts:141-148` so the public API matches the documented contract, then regenerate `src/farmbench/api-manifest.json`.
4. Wire the trial balance into the settlement close (stage 5) so it actually verifies that income/expense accounts were cleared, and add a seed-1 regression test asserting the year-end trial balance has zero income/expense rows after close.

## Evidence citations

`src/farmbench/engine/ledger.ts#trialBalanceCents:250-259`; `src/farmbench/public/engine-finance.ts:141-148`; `tests/property/engine/ledger.test.ts:18,45-64,100-140,208`; `src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/tools/registry/observe.ts#financialReportTool:134`; `--seed 1` probe fields `orientation`, `toolSurface.getFinancialReport`, `periodCloseProbe.trialBalanceRowCount`.
