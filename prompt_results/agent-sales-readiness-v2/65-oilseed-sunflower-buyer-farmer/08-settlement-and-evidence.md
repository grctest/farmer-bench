# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What the committed evidence actually exercises

- **Persona lens:** `proxyLens(marketLens('65-oilseed-sunflower-buyer-farmer',
  'sunflower oil manufacturer quote (priced proxy)', 560, 300))`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1601-1608`). `marketLens`
  always stocks a **corn** lot (`productId: 'corn'`, unit `bu`) and patches the **corn**
  price (`:718-743`). The committed result is `deltaCents: 13948` on seed 3
  (`docs/reference/scripted-year-baseline.json:1490-1496`, `pass: true`). The lens never
  touches sunflower, pounds or the oil channel.
- No committed scenario harvests sunflower, sells pounds through `oil_crush`, or attempts
  the bunch-channel rejection.
- The unit math itself (stage 2) is source-verified with live callers, but there is no
  end-to-end cash evidence for this lens.

## What is missing for an AI agent

- The agent cannot rely on committed evidence that a sunflower pound lot settles at the
  oil buyer for the catalog ¢/lb basis, nor that a bunch channel rejects it. The lens
  would stay green if `MARKET_PRICE_UNITS.sunflower` were deleted or the oil channel
  removed.
- A full 365-day replay was **not** run: the project's tick cost is seconds per phase,
  hours per year, and the operator's compute constraint forbids it. Season-level claims
  here are source-verified only.

## Fix

- Add a scripted sales-mechanic scenario: harvest a sunflower lot, sell pounds through
  `oil_crush`, then attempt the same lot on `florist_direct` and assert the named
  unit/crop refusal with unchanged balances. Record cash, inventory and standing deltas
  in the baseline.

Evidence: committed-artifact (`lifecycle-drivers-environmental.ts`,
`scripted-year-baseline.json`); source-verified.
