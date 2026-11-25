# Stage 6 — Yield and welfare

The persona expects dressing yields and welfare multipliers to change the dressed value posted as a receivable. Both do, using catalog prices and the acceptance helper's multiplier.

## What works

- Dressing payouts are species-specific catalog calculations: feedlot at 62% of `graded-carcass`, swine at 74% of `pork`, broiler at 72% of `meat-chicken`, layer at `spent-hens` per head, otherwise `cull-cow`/sheep value (`src/farmbench/tools/registry/markets.ts:1013-1050`). A caller cannot set these prices.
- Transport condition (`careful` 1.02, `poor` 0.9, `standard` 1) is validated at `:1051-1072` and combined with the acceptance price multiplier at `:1112-1116`.
- The welfare score comes from `herdWelfare(state, herd).score` (`:991,1073`) and is passed through `processorDeliveryAcceptance` (`livestock-processing.ts:556-569`), then echoed in the result along with `publishedWelfareMultiplier` (`markets.ts:1189-1203`). [[lat.md/livestock-systems#Welfare and husbandry]]
- The resulting `welfareAdjustedPayoutCents` is the receivable amount (`:1135-1145`) and the ledger debit (`:1146-1162`).

## What is broken or missing for an AI agent

- `avgWeightKg` falls back to species constants (500/100/2/0 kg, `:1017-1025`) when herd state lacks it, so dressing value can be based on a placeholder rather than a measured weight.
- There is no pre-sale dressed-value quote in observation (stage 1); the factors are only visible after the call.
- `publishedWelfareMultiplier` (`welfarePremiumMultiplier`) and `welfareMultiplier` (`acceptance.priceMultiplier × transportMultiplier`) are two different numbers in the same result (`:1194-1195`), which can confuse an agent reasoning about which one was paid. The paid one is `welfareMultiplier`.

## How to fix

- Expose both multipliers with explicit names (`paidWelfareMultiplier`, `referenceWelfareBandMultiplier`) and a `weightSource` field.
- Publish the projected dressed value in `get_observation` before the call.

## Evidence

- `src/farmbench/tools/registry/markets.ts:1013-1050,1051-1072,1073-1116,1135-1145,1189-1203`; `src/farmbench/engine/livestock-processing.ts:535-570`; `src/farmbench/engine/livestock-welfare.ts#herdWelfare`. [[lat.md/livestock#Herd composition]]
- Probe availability: `--seed 1` blocked by EIO; no payout figure is claimed.
