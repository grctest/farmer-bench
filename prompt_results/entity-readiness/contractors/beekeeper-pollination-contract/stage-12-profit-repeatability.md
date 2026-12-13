# Stage 12 - Profit and repeatability

Verdict: **Not established** (no seeded run).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fixed-seed reconciliation of the fee vs yield gain | not performed: no run allowed; no probe authorised | runtime-probed: none |
| Second year gets fresh offers | offer year is the current year (or next when a contract exists); ids embed the year | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:136-165` |
| One-contract-per-year rule holds | offer year bumping and `DUPLICATE_YEAR` | source-verified: `registry-apiary-contracts.ts:155-165,330-380` |
| Opportunity cost counted | rented colonies are excluded from on-farm contribution during the window | source-verified: `src/farmbench/engine/bees.ts:816-840` |
| Economic inference avoided | no scripted reference or single seed used | source-verified: n/a |

## Notes

- The fee is income (rent-out) under `custom_work`, not a cost, so "profit" is income minus lost on-farm pollination/honey and colony opportunity cost. No run measures that.
