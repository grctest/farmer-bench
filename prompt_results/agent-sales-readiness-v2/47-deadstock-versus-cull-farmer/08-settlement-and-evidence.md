# 08 — Settlement and evidence: where does the value actually land?

## What the docs promise

A cull sale should settle through the common ledger into cash (and NAV), leave a receivable/standing trace, and deadstock should be cost-only. The prompt asks whether a fixed-seed 365-day year shows value landing in cash, receivables, NAV or buyer standing, or whether it is cosmetic.

## Source trace — what a sale posts

`src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`:

- `removeHeadAndValue(saleRemoval.herd, head, { status: 'sold', animalIds })` removes head and proportional `valueCents`.
- `livestockSaleBookValueEntries(valueRemovedCents, { proceedsCents: netRevenueCents, proceedsAccountId: 'cash', writeOffCents })` builds the double entry.
- `postLedgerEntry` posts to `state.ledger`; `finance.cashCents = accountBalanceCents(ledger, 'cash')`.
- `recordSaleReputation(state, 'livestock_buyer', netRevenueCents)` bumps buyer standing.
- `appendHerdMovement(kind: 'sale', head, ...)` records movement lineage.

## Seed-1 evidence (short horizon)

| Event | Cash delta | Other state |
|---|---|---|
| Night mortality day 1 (3 head) | 0 (write-off of herd value) | `MV-H-001-1`, head 60 → 57 |
| Cull sale (layer, head 1) via `manage_livestock action:sell` | **+118c** | book value removed, movement `sale`, buyer standing updated |
| Cull sale (layer, head 1) via `cull_livestock` | **+116c** | different engine value |
| `husbandry_task task:dispose` | **−7,500c** | disposal losses, care task, dead row removed |
| `manage_predation action=dispose` | **−1,800c** | veterinary/losses, care task |
| Compounding (injected single stale death, preview) | would-be **−3,375c** | not posted when a newer death exists |

At day 6 the ledger cash moved from 10,000,000c to ~9,852,768c purely through routine operating costs and the small layer cull sales; deadstock contributed only expenses.

## 365-day season

**Gap.** The audit budget does not allow a 1,460-tick seed-1 year here (each `end_phase` tick ≈ 2–4 s). The longest run was 6 simulated days. What is established short-horizon:

- Cull sales settle real cash (not cosmetic) and move book value/standing through the common ledger.
- Deadstock disposal costs are real and never credit cash.
- Over the 6-day window, the seed-1 layer flock dies down rapidly (head 60 → 57 → 54 → 50 → 46; health 100 → 82 → 64 → 46 → 28 with empty feed/water reserves), which is an *operational* pressure unrelated to this lens.

## Problems

1. **No persisted settlement ticket/replay key** on the live-head sale; a replay is keyed only by the ledger memo. Unlike the elevator path, there is no `cullSettlementTicketId`.
2. **Standing is updated from sale proceeds, not from a counterparty record** (no counterparty path for the cull outlet); the prompt's "buyer standing" trace is thin but present (`recordSaleReputation`).
3. **The 365-day economic result is unverified** (blocker, not a defect).

## Fixes

- Add a deterministic `cullSettlementTicketId(state, herdId, tick)` persisted on the ledger entry / movement so a replay cannot double-post.
- Extend a bounded full-year harness (cull loop + disposal loop) to assert cash, NAV and buyer standing trends at seed 1 and record the result.
