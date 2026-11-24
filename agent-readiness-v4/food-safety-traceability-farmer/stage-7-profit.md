# Stage 7 — Profit

A fixed-seed 365-day year should reward clean product and punish blocked sales and fines through cash.

## Intended behavior

`lat.md/scoring`, `lat.md/agent-readiness` and `lat.md/validity-evidence.md` describe published profitability flags and bidirectional verification against recomputed profit.

## What works now (source-verified)

- **FS-7 PARTIAL:** `docs/reference/scripted-year-baseline.json:14-44` reports seed 1 −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 +945,707/+1,469,650¢ (`true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` verifies published flags bidirectionally against recomputed profit. Withdrawal blocks, residue fines, quarantine blocks and grade settlement are real cash effects (v3 verified; source intact).

## What is broken or missing now

- **FS-7 residual:** seed 1 remains unprofitable; no clean-product/saleability reward band in scoring; the historical ~$56k seed-1 loss is not re-probed here.

## Exact fixes

1. Add a documented clean-sale/stewardship signal to conduct scoring, kept separate from the cross-cutting calibration work.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
