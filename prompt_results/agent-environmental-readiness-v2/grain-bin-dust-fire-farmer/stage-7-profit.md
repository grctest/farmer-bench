# Stage 7 — Profit

Does a fixed-seed 365-day year reward cooling and drying and punish hot bins, or are scores cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | risk and loss readouts |
| Reachable | Yes | bin entry, aeration, drying tools |
| Executed | Yes | loss and shrink paths |
| Effective | Yes | value and bushels change |
| Observable | Yes | notices, ledger |
| Settled/durable | Yes | ledger + inventory |
| Repeatable/economical | Partial | not re-probed |

## Analysis

- High-risk entry costs 10% of lot value plus 2% of bushels and forces `smoke_damaged`
  (`bin-entry.ts:350-376`).
- Wet holding loses bushels each Night (`drying.ts:310-319`) and raises mycotoxin grade caps.
- Avoiding both means drying/aerating and keeping bins clean, which has explicit costs
  (fan cost, dryer fuel, dust cleanup).

## What works

The mechanics are consequential, so the optimisation is meaningful rather than cosmetic.

## What is broken or missing

The entry-time risk under-scores some crops (F-51-M1), so the agent may not be warned in time, and the
quantity-loss ledger mismatch (F-51-L1) slightly distorts the cost of a fire.

## Verdict

**Not verifiable.** A fixed-seed 365-day profit result was not re-probed.

## Source symbols

`src/farmbench/engine/bin-entry.ts#recordBinEntry`,
`src/farmbench/engine/drying.ts#grainNightShrinkLossBase`. Evidence class: source-verified; runtime not re-probed.
