# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash/receivables/NAV, or is it cosmetic?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Cash/receivable posting | registry-livestock-sales.ts:1343-1376 | source-verified | Real in source |
| Weaned premium NAV | `livestock-value.ts#weanedHerdNavCents` (274-290) | source-verified | Works |
| 365-day landing | not re-probed | not re-probed | Unverifiable here |

## Trace

Source shows every sale posts real money and that weaned young stock is carried in NAV through `weanedHerdNavCents`. A fixed-seed run was not executed under the brief's constraints.

## Agent view

- **Works:** no cosmetic seam found.
- **Broken:** runtime outcome unverified.
- **Fix:** run an authorised seed-42 probe selling one `beef-calf` and one `piglet` lot and diff cash and NAV.
