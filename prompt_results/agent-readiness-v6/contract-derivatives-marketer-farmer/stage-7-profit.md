# Stage 7 — Profit

Whether the 365-day year rewards locked prices and punishes shortfalls,
defaults, rolls, cancellations and adverse hedges through real postings.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Rewards locked price | Pass (mechanism) | source-verified | contract price fixed at signing `marketing-contracts.ts:542-583` |
| Punishes shortfall | Pass (mechanism) | source-verified | buyback at spot + adder `:1584-1587` |
| Punishes default | Pass (mechanism) | source-verified | blacklist + appeal path `:479-490` |
| Punishes rolls/cancels | Pass (mechanism) | source-verified | roll fee / cancel fee `:1517,1584-1594` |
| Punishes adverse hedge | Pass (mechanism) | source-verified | signed intrinsic/time value `options.ts:264-317` |
| Second cycle | Not verified | — | no runtime probe |
| Terminal ledger/receivables/margin/NAV | Not verified at runtime | source-verified invariants | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

## Separation

- Technical: contract and option rails are live; hedge constraint unenforced.
- Economic: unknown; seed 42 alone would not prove it.

Stage verdict: **not verifiable** economically; **partially functional**
technically.
