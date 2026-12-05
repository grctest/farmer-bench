# 14 Stage 7 — Profit and repeatability
Source-only; seed 1 frame, 365 d, runtime not re-probed.

## Source arithmetic (per acre, at caps)
- Capital: 400,000 c/acre (`POND_CAPITAL_CENTS_PER_ACRE` animal-enterprises.ts:52), booked as equipment/structure with resale = capital (stage 2) → NAV-neutral if structure resale is counted in both NAV bases (prompt-cited `computeDetailedNav`/`detailedNavSync`; exact bucket line-read Not verifiable, no contrary evidence).
- Stocking cost: 500 fingerlings/acre × (200+100) c = 150,000 c/acre.
- Revenue at maturity, grade A: survivors S × 1.5 lb × 500 c × 1.1. Break-even on stocking alone: S > 150,000/825 ≈ 182 fish (≈64% mortality tolerated) — matches the engine comment :58-60 ("even after roughly 45% mortality" at grade A with care costs excluded).
- Daily mortality 0.5%×(1+stress) over 120 d → ≈45% loss at stress 0 (0.995^120≈0.55), worse with stress, floored survival 40% — margin is thin by design and care-cost dependent (500 c/visit).
- Season fit: stock early + 120 growth-days + harvest/sell fits 365 d; second cycle in same year only if stocked in first ~120 days and harvested by ~day 240, then restock (harvest strips stocked fields :1400-1462, pond reusable; `stockFishPond` strips maturity fields :1267-1282) — restocking path source-verified.

## Settlement trace
Build debit equipment/credit cash → stock debit livestock/credit cash → care/aerate/treat/repair small debits → Night mortality disposal charge (stage 4) → harvest mints lot with stamped value (no cash) → `sellFish` single cash posting (stage 6). Each handler resyncs `finance.cashCents` from the ledger — exactly-once pattern source-verified per handler read.

## Verdicts
- Technical repeatability: pass in source (restock + second 120-d cycle arithmetically fits; invariants asserted each tick tick.ts:116-118).
- **Economic: Not verifiable** — provisional price (catalog-backed but unverified provenance per `FISH_PROVISIONAL_PRICE.limitation` :75-76), no run executed, capital recovery depends on NAV structure treatment not line-verified. Technical ≠ profitable; reported separately per prompt.
