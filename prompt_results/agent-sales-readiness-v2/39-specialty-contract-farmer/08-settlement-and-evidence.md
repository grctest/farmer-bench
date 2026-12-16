# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Settlement posts a real cash premium (capped) through a balanced ledger entry and consumes the lot (`markets-specialty.ts:1379-1384`, `:1745-1800`), so NAV moves via cash and inventory. It is reachable in one season: sign, file documents, sample, settle.
- **source-verified** A failed gate or missing document prevents any cash; the only discounted outlet is canola feed diversion at commodity minus 40 c/bu (`:1167-1216`).
- **committed-artifact** A paired lens exists: `marketLens('39-specialty-contract-farmer', 'market.corn specialty price', 570, 300, ['contracted','spot-only'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1373-1379`).
- **committed-artifact** `lat.md/compliance-trade.md#Specialty contracts and identity preservation` documents the gate and cap.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the cash claim is traced from the settlement code.
- **source-verified** Buyer standing is not affected by specialty settlement (only cash/crop_sales and a processor slot), so the "standing" leg is absent by design.

Verdict: real cash premium with real gates; evidence quality (self-certified isolation) is the weak point.
