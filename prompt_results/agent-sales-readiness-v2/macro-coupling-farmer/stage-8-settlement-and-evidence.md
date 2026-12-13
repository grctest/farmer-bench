# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the adjusted cost landing in cash,
receivables, NAV or buyer standing, or is the coupling cosmetic?

**Verdict: Functional for cash/inventory; not re-probed economically.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Cash at order | prepaid expense debit, cash credit for the macro-derived `costCents` | `src/farmbench/engine/input-market.ts:914-929` |
| Inventory at delivery | scheduled `input_delivery` lot arrives on the morning tick | `src/farmbench/engine/input-market.ts:930-960`, `:1080-1130` |
| Supplier standing | standing updated per settled order | `src/farmbench/engine/input-market.ts:980-990` |
| NFT/NAV | inventory lot carries the delivered quantity; cash reduced by the price | `lat.md/enterprise-economics.md#Ancillary income` (settlement pattern) |

## Trace

The coupled unit price is the price that posts: `costCents` derives from
`unitPriceCents` (macro-adjusted) times fulfilled quantity. The cash movement is
a balanced ledger posting, and the delivered lot enters inventory. The effect
is therefore real, not a notice. What is absent is the energy half of the
coupling (stage 2); the commodity half settles.

No dispatcher probe was run in this environment (`--seed 1` run is not
authorized here and the audit is source-only per the batch rules), so the
365-day cash/NAV delta is **not re-probed**. The arithmetic is pinned by
existing unit tests instead.

## What works

- Macro-adjusted cost reaches cash and inventory through balanced postings.
- Supplier standing settles on the same order.

## What is broken

- Any energy-driven cost change is unreachable by construction, so a
  diesel-heavy year cannot hedge energy through the coupling.

## Fix

Wire the energy leg, then re-run a fixed-seed season with a dispatcher probe
to confirm the price delta appears in cash and NAV.

## Evidence class

source-verified (runtime effect not re-probed).
