# Findings and fixes — 59-florist-direct-bunch-farmer

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## F-01 — Channel readout premium does not match settlement premium (Medium)

**Evidence (source-verified):** `src/farmbench/tools/registry/quotes.ts:335` computes `effectivePremiumPct = catalog premium + defaults`; settlement uses `directSalePriceCents(base, channelPremiumPct, standing)` and `settledLotPriceCents` at `src/farmbench/tools/registry/market-channels.ts:928-944`.

**Fix:** Report the standing-scaled premium actually used by settlement in `get_market_channels`, sourced from `directPremiumPct` and buyer standing.

## F-02 — Committed florist evidence is a priced proxy (Medium)

**Evidence (source-verified):** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1465-1471` marks lens 59 `proxy: true`; baseline `deltaCents 7947`, `seed 3`, `metric cash`.

**Fix:** Add a lane selling a graded flower lot through `sell_direct` to `florist_direct`, asserting cash, labour debit, standing and capacity increments.

## F-03 — Prompt premise of missing florist channel is stale (Info)

**Evidence (source-verified):** `src/farmbench/catalog/data/markets/markets.json` contains `florist_direct` with `capacity_unit: "bunch"` and accepted flower grades; `src/farmbench/engine/grade-discounts.ts:64` has cull; `src/farmbench/engine/flower-quality.ts:53-65` stamps grades.

**Fix:** Correct the audit prompt; no code fix required.

## F-04 — No fixed-seed or second-seed probe could be executed (Low)

**Evidence (environment):** No bun; Node cannot load TS CLI; prompt success criteria require two seeds.

**Fix:** Run both seed runs, diff cash/receivables/NAV/standing/inventory, and attach results.

## Fix order
1. F-02 (real florist lane). 2. F-01 (readout parity). 3. F-04 (two-seed probe). 4. F-03 (prompt correction).
