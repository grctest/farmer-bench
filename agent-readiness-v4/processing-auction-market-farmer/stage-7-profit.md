# Stage 7 — Profit (v4)

**Intended behavior (lat.md).** A fixed-seed season should reward best-net-price routing and punish wrong routing through cash (`lat.md/scoring.md`).

**Works now.** Both raw-animal exits are functional and engine-priced; the auction cash-mint is closed, so a net-price comparison now reflects real fee economics. The published baseline improved from v3's −5,634,594 c to seed 1 `profitCents: -478835, profitable: false`, with seeds 2/3 positive (`docs/reference/scripted-year-baseline.json`); `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` is enforced (`scripts/check-reference-year.ts:13`).

**Broken / missing.** Seed 1 is still below the floor, and no `outlet_only` reference driver isolates routing net from household/fixed-cost burn. A 365-day outlet-discipline A/B was **not re-executed** in v4; the strategy's payoff remains unproven. The starter layer herd's attrition (out of scope here) also limits how much sale-ready stock exists.

**Exact fix.** Requires external economic data on fixed-cost/yield calibration; after calibration add an outlet-only reference driver and a net-per-head comparison fixture.
