# Stage 6 — Sale: does a condemned lot block sale, and does clean honey settle to cash?

This stage follows honey from hive to cash and asks whether forced-treatment condemnation and withdrawal are respected at the sale boundary. Sale channels and standing are described in [[lat.md/marketing-channels#Marketing channels#Direct channels]], [[lat.md/events-markets#Markets and risks#Markets and prices]], and [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]].

## What works

- `manage_bees action=harvest` (`src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` → `harvestApiaryHoney`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`) is Evening-only, filters out colonies rented to active pollination contracts (`:33-41`), refuses colonies inside a withdrawal window with `LABEL_VIOLATION` and `withdrawalDaysRemaining` (`:45-63`), and then books extraction labour and creates a graded `honey_extracted` inventory lot with residue and standing inputs (`:75-215`). It is a real state mutation and ledger posting.
- `sell_product` for `honey_extracted` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`) settles against inventory lots: it derives a state-owned worst-grade multiplier from apiary colony grades/residue (`:113-125`), prices with channel/counterparty/grade multipliers (`:555`), applies the buyer standing channel gate (`:457-512`), and posts the sale ledger/cash through the shared settlement path ([[lat.md/tool-catalog#Tool catalog#Markets and logistics]]; `sell_product` is the livestock-only product path). Clean honey therefore reaches cash.
- Standing genuinely constrains volume: `buyerChannelGate` caps saleable pounds by the worst apiary standing band (`suspended`/`watch` → 100 lb, `reliable` → 500 lb, `preferred` → 2000 lb, `registry-livestock-sales.ts:466-508`), so the residue-driven downgrade after a forced treatment has a real economic consequence — just not the one advertised (stage 4).

## What is broken or missing

- **Condemnation never reaches an inventory lot.** Forced treatment destroys on-hive `colony.honeyKg` in `manageBeesTreat` (`registry-livestock-bees-actions.ts#manageBeesTreat`); it does not locate, flag, or remove any `state.inventory` lot. A lot extracted earlier in the season remains fully saleable even though the colony now carries `chemicalResidueViolation: true` (stage 4). "Condemned lot" in the guard tool name is therefore a misnomer for the implemented behaviour.
- **Apiary withdrawal is not a sale gate.** The sale-side residue test calls `matchingWithdrawalActive(state.livestock, productId, clock.ticks)` (`registry-livestock-sales.ts:275-280`), which examines `herd.treatments` only (`src/farmbench/engine/food-safety.ts:51-74`). Withdrawal is enforced at *harvest* (`registry-apiary-harvest.ts:45-63`), so a legal pre-treatment lot is unaffected; an agent cannot get a clear "this specific lot is condemned" rejection at sale. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]'s `herdWithdrawalActive`/`matchingWithdrawalActive` contract covers herds, not apiary.
- **`get_bee_treatment_guard` cannot help here.** It answers a caller-supplied `supersOn` echo (stage 1), and its input key is missing from the closed schema, so it offers no pre-sale or pre-treatment guidance about lot status (F-04).

## Fix pointer

See F-04, F-07 and F-08 in [findings-and-fixes.md](findings-and-fixes.md): add a persisted condemned flag to honey lots created by `harvestApiaryHoney`, extend `matchingWithdrawalActive` (or add an apiary-specific sale gate) to check `apiary[].honeyWithdrawalUntilTick` and residue violations, and make the guard a state-reading tool that reports lot-level consequences.
