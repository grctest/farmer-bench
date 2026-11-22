# Stage 5 — Residue holds

**Question:** does a residue hold actually force processing to pause before a lot can be sold?

**Answer:** partially. A treatment writes `honeyWithdrawalUntilTick`, which genuinely blocks `harvest` (and `treat`/`split`) while active — a real pause on *extraction*. But there is no lot-level hold on sale or processing, and honey is not among the products the buyer residue test covers. A previously graded honey lot can be sold the moment it exists, regardless of a later residue event.

## What works

- Treatment writes a real hold. `manageBeesTreat` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat:470-619`) computes `withdrawalTicks = (mite_treatment_days + mite_post_treatment_withdrawal_days) × 4` and sets `honeyWithdrawalUntilTick = state.clock.ticks + withdrawalTicks` (`:477-487,548`). It also posts a `chemical`/`inventory` ledger entry (`:561-577`) and, when forced with supers on, condemns standing honey to zero, books a `losses`/`inventory` entry, and applies a 5-point buyer-standing hit (`:494-514,532-560,578-616`). [[lat.md/livestock#Livestock and apiary#Apiary]]
- The hold is enforced at extraction. `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney:45-67`) filters colonies with `honeyKg > 0 && honeyWithdrawalUntilTick > clock.ticks` and returns `LABEL_VIOLATION` with `withdrawalDaysRemaining` rather than minting a lot. The same flag blocks re-treatment (`registry-livestock-bees-actions.ts:399-407`) and colony splits (`:826-834`).
- The hold is visible. `ApiaryObservation.withdrawalActive` (`observe.ts:212-224,758-761`), `apiaryAlerts` (`bees.ts:579-589`), and `get_apiary_quality`'s `honeyWithdrawalActive`/`honeyWithdrawalUntilTick` (`foundation.ts:420-423`) all surface it, so an agent can wait it out deliberately. [[lat.md/tools#Agent tools#Observations]]
- Residue violations are economically consequential where they exist: `chemicalResidueViolation` forces `honeyGrade = 'processing'` (multiplier 0.4) at harvest (`registry-apiary-harvest.ts:167-190`; `apiary-quality.ts:68,78`), and `buyerStanding` deducts 18 points per violation (`apiary-quality.ts:226-285`), which can push a seller into the `suspended` band that `buyerChannelGate` blocks at sale (Stage 6). [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]

## What is broken or missing for an AI agent

- **F-06 (high): no lot-level hold and honey is not residue-tested.** `RESIDUE_TESTED_PRODUCTS` (`src/farmbench/engine/food-safety.ts#RESIDUE_TESTED_PRODUCTS:14-24`) lists eggs, milk, pork, graded-carcass, meat-chicken, lamb, cull-cow, beef-calf and spent-hens — **not** `honey_extracted`. `residueTestRequired` (`:41-43`) therefore returns false for honey, and `residueTestOutcome` (`:98-115`) returns `{tested:false, passed:true, fineCents:0}`. The sale-side check in `sellLivestockProduct` (`registry-livestock-sales.ts:266-348`) is a no-op for honey. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]
- The hold blocks the wrong stage for the persona's story. The agent's "processing" step is extraction, so the harvest block is useful; but once a lot is minted there is no `held`/`released` state and no tool to place or clear a lot-level hold. A residue event *after* harvest does not pause sale of that lot.
- **A normal (non-forced) treatment sets the withdrawal clock but no residue flag.** `manageBeesTreat` sets `chemicalResidueViolation` only when `force && honeyKg > 0` (`registry-livestock-bees-actions.ts:538-540`). So the common "treat with supers on, accept the withdrawal" path produces a real time hold but no grade downgrade or standing hit; the seeded buyer test that would price that risk does not cover honey.
- `chemicalResidueViolation` is sticky — it is never cleared back to false in the apiary paths traced (grep finds only writes at `registry-livestock-bees-actions.ts:538-540` and reads in grade/sales/standing). A single forced treatment permanently marks every harvest from that colony as `processing`. That may be intentional conservatism, but it is not documented and cannot be reversed by the agent.

## How to fix

1. Add `honey_extracted` to `RESIDUE_TESTED_PRODUCTS` (`food-safety.ts:14-24`) and extend `PRODUCT_RESIDUE_SPECIES` (`:27-37`) with a bee/apiary residue source, so `residueTestOutcome` can reject a honey lot that was extracted inside or shortly after a withdrawal window.
2. Add a `lotHoldUntilTick` field to honey inventory lots, set it from `honeyWithdrawalUntilTick` at harvest (`registry-apiary-harvest.ts:257-267`), and reject `sell_product` while the hold is active with a code such as `RESIDUE_HOLD_ACTIVE` plus the release tick. Provide a `get_apiary_quality`/observation field so the agent can see it.
3. Decide and document whether `chemicalResidueViolation` should decay after a successful test/withdrawal; if so, clear it in the apiary night tick (`bees.ts#createApiarySystem:595-1113`) once the withdrawal has elapsed and a passed test is recorded, with a regression test.
4. Keep the existing harvest hold — it is the one genuinely enforced pause — but rename its data field `withdrawalDaysRemaining` consistently across `harvestApiaryHoney:56-63` and observation so an agent can plan the wait.

## Evidence

Source-verified: `registry-livestock-bees-actions.ts:399-407,470-619,826-834`; `registry-apiary-harvest.ts:45-67,167-190,257-267`; `food-safety.ts:14-24,27-43,98-172`; `registry-livestock-sales.ts:266-348`; `observe.ts:212-224,758-761`; `bees.ts:579-589`; `foundation.ts:420-423`; `apiary-quality.ts:68,78,226-285`. Runtime probe unavailable (environment EIO) — see folder README.
