# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/25-identity-preserved-contract-grain-farmer.md` §3.1 asks for contract offers, `get_profit_levers`, seed SKU/refuge info, `get_crop_guide`, malting N guidance and contractor rate.

## Current state

**Works (source-verified, runtime not re-probed).** `get_profit_levers` exposes the `specialty_sale` lever gated on real grain lots (F-08/F-13); `get_malting_n_guidance` publishes the N rate band and response surface (F-09); `get_specialty_terms`, `get_crop_guide`, `get_contractor_rate` and `get_contractor_market` are registered. The `specialty_ip_malting_sale` mechanic scenario exercises the guidance→sale path with a balanced ledger (`docs/reference/scripted-year-baseline.json:145-174`).

**Broken/missing.** N-03: a signed contract's premium/tolerance/delivery terms are opaque strings (`src/farmbench/tools/registry/markets-specialty.ts:48-56`), and specialty deadlines are absent from observation (`src/farmbench/engine/observe-alerts.ts:333-359` reads only `state.market.contracts`). The agent cannot see a dated specialty obligation.

## Fix

Quantify and expose contract terms; include specialty contracts in the deadline scan. Exact fix in `findings-and-fixes.md`.

## Verdict

Orientation tools are registered and guidance is real; the contract calendar is not observable.
