# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the code settles

- Cash: `sell_machine` posts a debit to `cash` via `applyEffects`
  (`registry/machinery.ts:1657-1686`); probe confirms cash +785,250.
- Receivables: none — a machine sale settles immediately, no receivable path.
- NAV: the `machinery` bucket drops by the removed `resaleValueCents`
  (`scoring.ts:862`); probe confirms −825,000.
- Buyer standing: intentionally unaffected — equipment-dealer paths are
  standing-neutral (`lat.md/machinery-labor.md`; `reputation.ts#COUNTERPARTY`
  has no `dealer` key).
- Book value / gain-loss: posted, but wrong for the opening fleet (stage 6).

## Bounded probe (not a full 365-day loop)

- **24 ticks (6 days) on seed 1, idle fleet**: `condition`, `engineHours`,
  `resaleValueCents` and NAV machinery all unchanged (`utility_tractor_75`
  condition 65, 3,200 h, 337,500c, NAV 5,130,000). Wear only accrues on worked
  orders, so an idle 365-day run would prove nothing about wear.
- **Round-trip loop (seed 1)**: `buy_machine subsoiler used` (472,500c,
  condition 58, 2,000 h) → `repair_machine` dealer +20 (39,150c, condition 78,
  `outOfService: true`, `readyTick: 8`) → `sell_machine` (gross 263,250,
  proceeds 240,352, book 472,500, loss 232,148). Net cash −271,298; NAV
  22,137,700 → 21,866,402. The loop runs end to end through the dispatcher and
  is deliberately loss-making (flipping does not mint).
- **Undelivered sale (seed 1)**: bought a subsoiler (900,000c, `availableDay: 8`)
  and sold it while still undelivered — `sell_machine` returned `OK` with
  `bookValueCents: 900,000` and `lossCents: 260,250`. The sale handler does not
  check `machineDelivered`, nor `outOfService`/`readyTick`; `cancel_machine_order`
  is the intended undelivered path (and would have avoided the 260,250c loss).

## Test evidence

- `bun test tests/unit/engine/p0-machinery-integrity.test.ts`: **6 pass, 2 fail**.
  - fail: "opening machine disposal has a nonzero book basis and an equipment
    credit" — `bookValueCents` 0 vs expected 2,769,231.
  - fail: "a failed reserve posts the flat fee once and a relisted failure
    cannot charge twice" — second `settle_machine_auction` returns
    `VALIDATION_ERROR` (auction path, adjacent to sale).
- `bun test tests/unit/runner/tool-dispatcher-continued.test.ts`: 8 pass, 13 fail
  on the current tree; the machine sale test fails on the fixture operator
  `W-001` (see stage 4), not on the sale guard.

## Gap

No full 365-day tick loop was run (run note caps probes at a small number of
ticks). The 365-day worked-machine wear→resale sequence is therefore a **gap**;
the two high-severity book-value defects and the undelivered-sale/unblocked
repair-sale defects are proven at tick 0 and are independent of season length.

## Verdict

**Mechanic is not cosmetic.** Cash, ledger and NAV genuinely move on a sale.
However, the settlement is wrong on the opening fleet and lacks delivery /
in-repair gates. Evidence: `runtime-probed` (seed 1) + failing unit tests;
full-year behaviour `gap`.

