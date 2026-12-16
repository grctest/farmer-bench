# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** A direct sale posts cash (channel price plus certification premium minus labour), consumes the lot through `sellSpotLot`, writes the capacity counter and updates standing (`market-channels.ts:1180-1375`), so cash, inventory and standing all move in-season.
- **source-verified** Capacity and certification refusals leave state unchanged (`preAuditState` on refusal).
- **committed-artifact** `lat.md/marketing-channels.md#Direct channels` documents the standing-scaled premium, labour charge and standing deltas.
- **committed-artifact** A paired lens exists: `marketLens('38-direct-channel-farmer', 'market.corn direct price', 560, 300, ['direct','elevator-only'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1370-1375`).

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the cash/standing movement is traced from the handler.
- **source-verified** The animal-product branch's unscaled premium (stage 2) means the doc's "standing scaling" claim is only true for crops.

Verdict: real and reachable for crops; partially inconsistent for animal products.
