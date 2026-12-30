# 07 — Settlement ticket

## Scope

Trace cash or receivable posting and any buyer-standing effect for each species.

## Source trace

The sale ticket is built inside `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1420-1700`):

1. **Revenue** — `baseRevenueCents = round(settledUnitCents * quantity * settlementStageMultiplier)`; for young stock `settlementStageMultiplier` folds in certification, welfare, honey and egg stages (all `1` here) so it equals the grade-adjusted catalog price (`registry-livestock-sales.ts:1391-1418`).
2. **Book value** — the lot value (which includes `weanedPremiumCents`) is removed from `inventory`; `weanedPremiumCentsFromLot` allocates it proportionally (`registry-livestock-sales.ts:1425-1458`, `livestock-value.ts:294`).
3. **Posting** — `livestockSaleBookValueEntries` (`src/farmbench/engine/livestock-value.ts:351`) produces one balanced entry:
   - debit `cash` (or `receivables` when a processor pickup is scheduled),
   - credit `inventory` for the lot book value (including weaned premium),
   - credit `livestock` for any live-head value removed,
   - debit `losses` when proceeds < book value,
   - credit `livestock_sales` for the margin when proceeds > book value.
   `sellLivestockProduct` always uses `proceedsAccountId: 'cash'` for a normal spot sale (`registry-livestock-sales.ts:1567-1571`).
4. **Buyer standing** — `recordSaleReputation(state, 'processor', revenueCents)` (`src/farmbench/engine/reputation.ts:252`) grants `+2` reputation when revenue ≥ 50,000¢ and `+1` otherwise. It is applied for every accepted sale, regardless of species. A residue failure instead records a violation and drops `counterpartyStanding.livestock_buyer` by 10 (`registry-livestock-sales.ts:880-940`).
5. **Residue test** — `residueTestAcrossLots` runs for every raw product sale and the result is persisted on the lot; a passed test adds `{ tested: true, passed: true, reason: 'OK' }` to the response.

`lat.md/enterprise-economics.md#Chains and sale paths` and `lat.md/livestock-systems.md#Weaning and young-stock sale` both describe a once-only settlement that removes the weaned premium with the sold units.

## Runtime evidence (`fixture-probed`, seed 1)

`probes/probe-loop.ts` (full 6-head beef-calf + 10-head piglet sale):

| Sale | Price/unit | Revenue | Book value | Weaned premium | Cash delta |
|---|---|---|---|---|---|
| `beef-calf` ×6 | 150,000¢/head | 900,000¢ | 930,000¢ | 30,000¢ | (batch) 947,625¢ |
| `piglet` ×10 | 5,000¢/head | 50,000¢ | 51,400¢ | 1,400¢ | (batch) |

- Gross revenue 950,000¢; net cash after `spotSaleFrictionCents` 947,625¢.
- The `beef-calf` sale posted a 30,000¢ loss (`930,000 - 900,000`) to `losses` because the weaned premium raised the lot's carrying value above the flat catalog price — the `revenue < book value` branch.
- Both sales returned `residueTested: true`, `residueTest.passed: true`, and `lotLineage` naming the source herd id.
- `recordSaleReputation` moved the `processor` score on both sales.
- The sale settled directly to **cash** (no receivable; no processor pickup was requested).

## What works

- Cash lands in the ledger, the lot book value is removed once, the weaned premium is consumed proportionally and does not linger after the lot hits zero.
- Buyer standing moves; failed residue tests penalise standing instead of paying.
- The beef-calf lot's weaned premium correctly flows into the loss branch rather than disappearing silently.

## What is broken or missing for an AI agent

- **The weaned premium is economically loss-making at the flat catalog price for beef-calf** (30,000¢ premium on a 900,000¢ book value vs the 900,000¢ catalog revenue): the agent pays cash for 6 calves at 150,000¢ each and gets exactly 150,000¢ back at grade A, so the premium cannot be recovered unless grade/weight lifts the quote. This is a calibration finding, not a wiring defect, but it means the "young-stock premium" is cosmetic in cash terms at seed 1. Record as **F-08 (Medium, calibration)**.
- **Receivables are not exercised** — young-stock sales via `sell_product` always post cash because the `schedulePickup` / `channel: processor` path is documented but not required; a `sell_product { product: 'beef-calf', channel: 'processor' }` posts cash unless `schedulePickup: true` is set and a live head is removed (`registry-livestock-sales.ts:597-620`). There is no discoverable way to settle a young-stock lot to receivables without scheduling a pickup.
- **The lot grade is not disabled by the revenue<book branch**; only the grade ladder matters.

## Fix

- Revisit the `weanedHeadPremiumCents` basis (`src/farmbench/engine/livestock-growth.ts:356`: `weanWeightKg * head * 20`): 250 kg × 6 × 20 = 30,000¢ for beef-calf is booked on top of the herd value while `beef-calf` sells at a flat 150,000¢/head. Either price the weaned lot into the catalog base (so the premium is recovered) or stop adding the premium to book value when selling at a flat per-head price.
- Document the `channel: 'processor'` cash-vs-receivable behaviour in `lat.md/enterprise-economics.md`.

## Status

- Evidence class: `source-verified` + `fixture-probed`
- Outcome: **pass on cash settlement and buyer standing**; calibration of the weaned premium is a defect.
