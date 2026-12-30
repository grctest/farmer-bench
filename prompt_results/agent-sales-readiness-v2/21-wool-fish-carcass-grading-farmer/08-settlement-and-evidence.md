# 08 — Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What settles (seed-1 probes, `runtime-probed`)

- **Cash and ledger.** Every sale posts a balanced ledger entry and moves `finance.cashCents`:
  - Wool grade B 1 lb: `revenueCents 106`, `cashCents` rises, remaining lot 399 lb.
  - Wool 100 lb A/B/C: 11,741 / 10,598 / 8,416c.
  - Fish 371 lb grade A: 204,050c; 100 lb A/B/C: 55,000 / 50,000 / 42,500c.
  - Pork 816 lb grade C: revenue 45,959c, book value 44,064c, `netRevenueCents 45,844c` after 115c friction.
- **Inventory.** Each sale decrements the lot; partial sales keep the remaining lot at its stamped grade and residual book value (wool 400 → 399 lb, `valueCents 40,680 → 40,578`).
- **Receivables.** Wool and fish settle as cash. `send_to_processing` books a **scheduled receivable** for the pickup day (`scheduledId PROC-0-8-1`, pickup/due day 22), so carcass value lands in receivables then and buyer standing moves at the same time (`processorStandingScore 50 → 52`, terms multiplier 1.0).
- **Buyer standing.** `send_to_processing` updates the processor standing; no standing exists for the sole-outlet fish lane; wool uses the generic `sell_product` path with no standing/gate readout.
- **NAV.** Grade/standing premiums are realized as cash on top of the lot's carried book value; the sale swaps inventory book value for cash minus friction, as documented in `lat.md/enterprise-economics.md`.
- **Caller price authority.** `sell_product` rejects a caller price with `INVALID_SALE`; `grade`/`weight` labels are echoed as ignored. `sell_fish` ignores extra price keys instead of rejecting them.

## The 365-day question

**Not completed in this pass.** Measured on 2026-12-29:

- 4 engine ticks (one full day) took **31.7 s** (default run; 28.7 s with `gridEnabled:false`).
- A bare 365-day / 1,460-tick year is therefore **≈3.2 hours** of engine time before dispatcher overhead.

Targeted fixed-seed `--seed 1` dispatcher probes were used instead to verify the settlement boundary of every stage (wool clip → sale, fish pond → harvest → sale, carcass processing → sale, processor acceptance → receivable). No full-season cash/NAV curve is asserted.

## What a real season would need

1. Fix the animal-lot observation defects (0/1c quote, `sell_spot` hint, 4-lot cap, budget pruning) so the agent can even see what it is selling.
2. Decide the fish catalog route (`sell_fish` only) and surface it in discovery.
3. Make the sheep processor branch use the same dressing/catalog basis as `process_livestock`.
4. Re-run a scripted fixed-seed year with a faster tick harness and compare realized animal-product cash/NAV across grades and dressing yields.

## Evidence classes

- `runtime-probed`: fixed seed `1` probes `probe-wool`, `probe-fish`, `probe-carcass`, `probe-carcass2`, `probe-dressing`, `probe-obs3` (all executed 2026-12-29).
- `source-verified`: caller chains cited in stages 01–07.
- Blocker: no full 1,460-tick season completed (~3.2 h).
