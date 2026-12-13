# Stage 12 - Profit and repeatability

Verdict: **Not established.** No fixed-seed measurement was performed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cost is 50,000c per read | source row | source-verified |
| Settlement upside is capped at 1% of the sale quote | `ADVICE_SALE_PRICE_CAP_BPS` | source-verified |
| A second request is possible with a new lag | request key includes day | source-verified |
| Low-accuracy reports are possible | noisy observation | source-verified |
| One seed would not establish profitability | prompt requirement; no run | historical |

## What would be needed

A fixed-seed season comparing a sale with and without a price signal, including a low-accuracy draw, recording fee, realized multiplier and NAV. No run was performed.

## Notes

- Source arithmetic: a 50,000c fee needs a sale large enough that a ≤1% price move exceeds the fee (over 5,000,000c of sale value at the cap), before accounting for the chance the signal points the wrong way. That sketch is not an economic result.
