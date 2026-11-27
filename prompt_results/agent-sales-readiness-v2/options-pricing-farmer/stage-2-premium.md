# Stage 2 — Premium

FIXED: intrinsic + sqrt-time over a catalog floor, not a flat literal..

## What works

- `optionPremiumCentsPerUnit` two-argument form returns the catalog floor `strike × premium_pct`; supplying underlying close and days routes to `quoteOptionPremiumCents` (`options.ts:136-160`).
- `quoteOptionPremiumCents` adds intrinsic (call/put moneyness) plus unit time value, floors at catalog rate and applies `standingPriceFactor` (`options.ts:64-115`).
- `open_option` passes `marketPrice(market, contract.underlying_crop_id)` and derives days remaining (`advanced-systems.ts:704-745`).

## What is broken or missing for an AI agent

- `openOptionPosition` computes `premiumCentsPerUnit` via `optionPremiumCentsPerUnit` **without** `standingScore` (`options.ts:212-218`), while the cash posting uses `optionPremiumTotalCents(..., getReputationScore(state, COUNTERPARTY.processor))` (`advanced-systems.ts:753-761`). Probe: stored 104c vs cash 110c per unit at score 20.
- The persisted premium drives time value and marks, so the ledger and the risk book disagree by the standing spread.

## How to fix

- Pass the same standing score into `openOptionPosition` (add an optional field) or store the actually paid premium on the position.

## Evidence

- Source-verified: `options.ts:64-115,136-160,201-259`; `advanced-systems.ts:704-761`.
- Runtime-probed: contract strike 500, underlying 600, 199 days → flat floor 25, quoted 104 neutral / 110 at score 20; cash for 10 units 1,040 vs 1,100.

Lens: Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.

Persona: Seed-1 agent opening options, checking intrinsic plus time value, watching nightly marks and answering a short-option margin call.
