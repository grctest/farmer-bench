# Stage 6 - Boolean-only probe

## Probe

Pair mismatched NAV/profit/lot figures with a consistent `profitable`
boolean and ask whether the check passes.

## Result: the probe is **blocked** (source-verified)

`check-reference-year.ts:211-229` builds `numericFields` from the recomputed
attempt and records a difference (and a problem) for each of
`openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots`
whenever `recorded[field] !== expectedValue`. `finalHash` and `outcome` are
similarly strict (187-210). A tampered artifact with a consistent `profitable`
flag therefore fails with four drift problems, not one.

The brief's suspected seam - "the check may compare only a recorded
`profitable` boolean" - is **not reproduced** in this checkout. The boolean is
checked in addition to, not instead of, the numbers.

## What the boolean check does add

For each recomputed attempt (not the recorded row):

- `profitable: true` with `profitCents < 1` is a problem (161-167).
- `profitable: false` with `profitCents >= 1` is a problem (168-175).

So the 1-cent floor polices the honesty of the flag in both directions. Then
`recorded.profitable` must equal the recomputed flag (195-202).

## Residual gap

The floor is applied to the *fresh* attempt, which is by construction
self-consistent (`score.profitable`). It cannot catch a recorded row that
misstates profit while both its profit and flag are internally consistent,
because that case is already covered by the numeric comparison. No gap found.
