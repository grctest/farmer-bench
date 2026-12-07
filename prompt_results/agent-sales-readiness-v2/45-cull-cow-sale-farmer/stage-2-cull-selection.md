# Stage 2 — Cull selection

Can the agent identify a cullable animal and read back the attributes the price depends on?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Cull class from state | `livestock-cohorts.ts#cullClassForHerd` | source-verified | Works |
| Per-animal weight read | `liveSaleListedPriceCentsPerHead` (registry-livestock.ts:2484-2533) | source-verified | Works |
| Quote helper | `cullQuoteForHerd` (registry-livestock.ts:2539-2574) | source-verified | Works |
| Attributes echoed | `cullClass`, `monthsLate`, `reason`, `priceCentsPerHead` | source-verified | Works |
| Caller class cannot upgrade | registry-livestock.ts:2703-2724 (`CULL_CLASS_DISCOUNT`) | source-verified | Works |

## Trace

`cullQuoteForHerd` derives class and lateness from herd state, prices individual weights when `animalIds` are named, and applies the procedure multiplier. In `sellLivestock`, a caller `cullClass`/`monthsLate` is accepted only if it is *more* discounted than the state value; otherwise it is echoed in `rejectedCullArgs` (2705-2724).

## Agent view

- **Works:** the agent can select specific animals by id, and cannot mint value by asserting a premium class.
- **Broken:** the selection surface inherits stage 1's omission of prime herds; the quote returned by the read helper excludes welfare/commission.
- **Fix:** share one quote function between observation and settlement; keep the downgrade-only caller-class rule.
