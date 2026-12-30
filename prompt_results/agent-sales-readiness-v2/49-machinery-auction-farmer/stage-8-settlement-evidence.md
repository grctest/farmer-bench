# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Verdict

**Real at the settlement boundary; the full 365-day season is not evidenced in this
pass.** Every auction action mutates persisted state immediately (ledger, cash,
`machinery.machines`, `machineAuctions`, `notices`), and the next `computeNav` reads
the change. There is no nightly completion pass that could make the mechanic
cosmetic. Budget prevented a full-year loop; the gap is recorded below.

## What actually moves (runtime probe, `--seed 1`, day 1–2)

Starting state: cash 10,000,000c; NAV total 22,137,700c; `machinery` bucket
5,130,000c; 10 machines; `equipment` ledger 0; `machineAuctions` absent.

Failed reserve (`planter_8row`, reserve 900,000):

- `contractor_expense` 7,500c debit / `cash` 7,500c credit; cash
  10,000,000 → 9,992,500.
- Listing persisted `not_sold` with `relistCostCents: 7500`.

Relist (reserve 0), then settle:

- Cash +698,605c; listing `sold`; machine removed from
  `state.machinery.machines`; `NOTICE-MACHINE-AUCTION-SOLD-...` emitted.
- `computeNav`: total 22,130,200 → 22,078,805 (−51,395c);
  `machinery` 5,130,000 → 4,380,000 (−750,000c); cash +698,605c.
- The difference (−51,395c) is exactly commission (22,070) + transport (15,000)
  + negative noise on the gross.

Purchased machine (`M-1`, 900,000 book, bought in-run):

- Gross 661,568, proceeds 626,721, `lossCents: 273,279`,
  `equipment` ledger 900,000 → 0, cash +626,721c. The disposal leg balances.

## Evidence classes

| Channel | Evidence |
|---|---|
| Cash | `runtime-probed` — exact deltas above on seed 1 |
| Ledger | `runtime-probed` — balanced postings; `equipment` credit only for bought kit |
| NAV | `runtime-probed` — `computeNav` drops by the machinery mark, rises by net proceeds |
| Receivables | none — auction pays cash immediately (by design) |
| Buyer standing | `source-verified` — no standing/reputation write in `machinery-auction.ts`; docs state dealer paths are standing-neutral |
| 365-day season | **gap** — no full-year fixed-seed loop was run |

## Season gap

The operating note caps probes at a few ticks, so no 365-day loop was executed. The
settlement code is not tick-gated (there is no night auction system; the only nightly
touch is unrelated machinery wear), and the seed-1 replay to day 2 showed the hammer
re-drawing on the next calendar day. A full-year claim is therefore unsupported by
this report rather than contradicted by it.

## Fixes

No change is needed to the value landing itself. The accounting defects in stage 4
(opening-fleet book value = 0, gain = proceeds) and the observation delivery in
stage 1 are the blockers to a trustworthy year-long auction strategy.

