# Stage 1 - Orientation

Question: does status expose eligible collateral value, pledged ids, payoff prerequisites and
the release tool before the agent borrows or sells?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Pledged ids | lender observation | `pledgedCollateralIds` from `collateral_pledge:` markers | `src/farmbench/engine/observe.ts:2866` |
| Payoff readiness | lender observation | `payoffReadyIds` from `lender_payoff:` markers | `src/farmbench/engine/observe.ts:2891` |
| Released ids | lender observation | `releasedLienIds` | `src/farmbench/engine/observe.ts:2894` |
| Per-lot detail | lender observation | value, receipt, payoff, release flags | `src/farmbench/engine/observe.ts:2897` |
| Receipted grain / advance | lender observation | `grainWithReceiptsCents`, `advanceCents` | `src/farmbench/engine/observe.ts:2904` |
| Enabling tools | lender observation | `get_lender_status`, `pay_off_lien` | `src/farmbench/engine/observe.ts:2883` |
| Credit status read | `get_credit_status` | pledge list, release/payoff flags | `src/farmbench/tools/registry/finance.ts:1373` |

## What works

- Once there is a pledge, breach or default, the observation names pledged ids, payoff-ready ids,
  released ids, per-lot receipt/payoff/release flags, receipted grain value and the borrowing
  advance, plus the enabling and payoff tools.
- `get_credit_status` reports the same markers.

## What is broken or missing

- `lenderObservation` returns `undefined` when there are no pledges, no breaches and no default
  (`observe.ts:2876-2882`). Before the first pledge, an agent holding receipted grain sees no
  collateral readout from this slice, so the receipt-to-borrowing-base step must be discovered
  from the credit tool instead.
- The observation does not expose the storage structure or the lot's eligibility reason, only the
  boolean warehouse-receipt flag.

## Fixes

- Publish the collateral readout whenever receipted grain exists, not only after a pledge.
- Include the lot's storage location and the eligibility decision (with reason) per candidate.
