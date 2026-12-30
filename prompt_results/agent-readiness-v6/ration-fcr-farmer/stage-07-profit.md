# Stage 7 — Profit

**Verdict: Not verifiable for economic viability (source-verified only).**

## Accounting trace

| Money / asset leg | Source symbol | Behaviour | Evidence |
|---|---|---|---|
| Feed purchase | `order_input` → `placeInputOrder` (`registry/inputs.ts:157-470`) | catalog-priced, ledger cash/inventory | source-verified |
| Feed consumption | `finalizeHerdTick` (`livestock-tick.ts:681-701`) | posts `feed` debit / `inventory` credit for consumed reserve value each tick; ¼-day need per tick so no double book | source-verified |
| Winter forage top-up | `topUpWinterReserve` (`livestock-tick.ts:1369-1395`) | unconsumed top-up stays in reserve; only consumed value charged | source-verified |
| Storage loss | `serveInventory`/storage run | inventory lot value reduced on consumption; NAV reads `lot.valueCents` (`scoring.ts:806, 854`) | source-verified |
| Treatment cost | `postLedgerEntry` veterinary/cash (`registry-livestock.ts:770-795`, `livestock-followups.ts:820-845`) | booked to vet account; copper vet cost `COPPER_POISONING_VET_*` | source-verified |
| Herd value / mortality | `settleHerdBookValue`, `livestockNavValueCents` (`livestock.ts`; `scoring.ts:698-710, 892`) | head loss writes down `valueCents`; mortality ledger write-off posted (`livestock.ts:657-668`) | source-verified |
| Feed reserve NAV | `scoring.ts:854-858` | `feedReserveValueCents` carried in the inventory bucket (not double-counted with lot value) | source-verified |
| Product / cull settlement | `livestockSaleGate`, `sell_product`, `cull_livestock` | gate before cash; `procedureAdjustedSaleCents` applies persisted procedure history at listed outlets | source-verified |
| NAV | `computeNav` (`scoring.ts:1141`) / `navCore` | sums cash, inventory, livestock, structures, receivables, less liabilities, with holding + forced-liquidation marks | source-verified |
| Invariants | `assertStateInvariants` (`state/invariants.ts`) | unique ids, finite bounds (`livestock.${id}.feedReserveValueCents` at `:1764`), livestock state invariants (`invariants-livestock.ts:536-562`) | source-verified |

## What was and was not done

- **Not done:** no fixed-seed 365-day run, no `bun test`, no full check chain, no live provider, no dispatcher probe. Therefore no profitability claim can be made.
- **Source-only economic observations:**
  - The loop conserves value across the purchase → reserve → consumption → NAV chain: feed is an asset transferred from inventory to `feedReserveValueCents`, expensed on consumption, and not counted twice.
  - The 4×-per-day tick divides the daily requirement by four (`livestock-tick.ts:404-405, 1345, 1370`), so a day's rations are not consumed four times.
  - Ration incompleteness and hazards produce output multipliers that lower gain/yield and raise health cost, so the economic downside is real in source.
  - **RF-03** means the advisory feed/water cover the agent sees is not the species need, which could mislead ration planning decisions; that is an economic decision-quality risk even though settlement math is state-driven.
- **Second feeding cycle:** no code path resets or reuses a feed lot after its quantity reaches zero; a fresh `mix_tmr`/`order_input` starts a new lot with a new id. Repeatability is plausible from source but not runtime-probed.

## Stage verdict

The accounting chain is single-source and consistent across ledger, NAV and invariants by source inspection. Economic viability is **not verifiable** without a fixed-seed 365-day run.
