# Stage 7 — Notice seam

Question: do most rule kinds emit `no_execution_seam` notices instead of proposing work orders?

## What works

- **source-verified** `no_execution_seam` is emitted only when `assetForRule` finds no serviced, unambiguously bound asset for the rule (automation.ts:738-756); the accompanying `AUTOMATION_RULE_ADVISORY` notice states either "N serviced asset(s) share it ... but none is bound unambiguously" or "no serviced asset enables it", with the enabling action `buy_automation`/`set_automation`.
- **source-verified** when an asset is bound, the same kind executes its effect instead (automation.ts:757+), so the notice is a *state* outcome, not a permanent stub.
- **source-verified** irrigation_timer is the only kind that proposes a work order (`irrigate_run`), plus auto-activation when a pivot/operator is free (automation.ts:600-735).

## Gaps

- The code field is the same for "no asset" and "ambiguous binding"; only the prose differs. An agent counting `no_execution_seam` cannot tell whether to buy an asset or disambiguate with `assetId`.
- One kind (`security`) executes only a notice by design (stage 2).

## Fix

- Split the reason into `no_matching_asset` and `ambiguous_asset_binding` and include `matchingAssetIds`.
