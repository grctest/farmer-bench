# 08 — Settlement and evidence

**Question.** Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Answer.** Value lands in cash and NAV and moves buyer standing within a single turn — the sale is not cosmetic. A full 365-day season was **not** evidenced: the probe was capped at 15 Night ticks, so the long-horizon claim remains a gap.

## What works

- **Cash lands immediately.** `manage_livestock action:sell` seed-1 probe: ledger cash +262,735 for a 5-head dairy cull (gross 371,840, commission 7,437, 11% transport shrink on `poor`/12 h).
- **Buyer standing moves.** `getBuyerStanding(state, 'livestock_buyer')`: `score 50 → 54`, `priceMultiplier 1 → 1.004`, `termsMultiplier 1 → 1.008` after the sales in the seasonal probe.
- **NAV reflects the change.** `computeNav` after the sale shows `cash: 10328235` and `livestock: 158400` with `receivables: 0`; the sold book value left the `livestock` bucket and the proceeds reached `cash`.
- **Ledger balances** (`assertLedgerBalanced`) after both the direct sale and the capped season.
- **Daily tick is stable.** A capped 15-day season probe (Night ticks only, seed 1) stepped day 1 → day 16 without an invariant failure; cash moved by −179,306 from ordinary feeding/care costs on an unsold herd.
- **No cosmetic notice-only path:** every rejection returns `code` + `enablingTool` with unchanged state; a successful sale returns `netRevenueCents`, `herdValueRemovedCents`, `welfareDelta`, `welfareViolation` and the ledger delta matches.

## What is broken or missing

- **365-day season is not evidenced (`F-10`, gap).** The audit instruction forbade a full 365-day tick loop (would exceed the probe budget). The capped probe only ran 15 days; a full-year cull-sale season (calving/condition drift, market cycles, repeated culls, standstill events across four seasons) remains unverified. Record as a blocker/gap, not a pass.
- **The per-day operating drain exceeds one cull.** In the 15-day capped probe the herd cost −179,306¢ cash before any sale; a single cull sale (+262,735¢) covers about 22 days of that burn on this seed. A full-year run must show repeated culls keep up; not verified.
- **Standing reward is tiny and shared.** `recordSaleReputation` moved standing by +4 over two sales (2 per ~300k¢ sale), which projects to a small annual drift — the economic relevance of standing in this lens is marginal (source-verified: `reputationPriceMultiplier` is 1.004 at score 54).
- **The two-outlet divergence makes "what the season earned" ambiguous (`F-01`).** Any fixed-seed year measured through `cull_livestock` would over-report revenue by ~66% versus the curve authority. A seasonal probe must pin the outlet.

## Status

- Evidence class: `runtime-probed (seed 1, capped 15-day)` + `gap` for the 365-day season
- Outcome: **partial** — value flow is real on the authoritative outlet; full-year season unproven; duplicate outlet makes the evidence outlet-dependent.
