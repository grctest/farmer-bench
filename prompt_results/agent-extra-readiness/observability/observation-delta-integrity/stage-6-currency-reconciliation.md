# Stage 6 - Currency reconciliation

Does `financeDelta` equal the before/after `buildObservation` finance fields exactly?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| cash delta | exact difference | `observe.ts:3568-3572` | source-verified |
| debt delta | exact difference | `:3573-3577` | source-verified |
| operating-line delta | exact difference | `:3578-3585` | source-verified |
| NAV delta | only when both sides are numbers | `:3586-3590` | source-verified |
| `navCents ?? 0` fallback | **Absent** | no such expression in `observe.ts` | source-verified |
| Suppression when unchanged | zero fields omitted | conditional spreads | source-verified |

## Trace

- Each finance delta is a plain subtraction of the same fields the full observation publishes, so when present it reconciles exactly.
- The suspected `navCents ?? 0` fabrication does **not** exist here (the only `navCents ?? 0` in the tree is a competitor-arena projection, unrelated). Instead, NAV is omitted when either side is not a number. Because `buildObservation` always computes NAV, this only bites a caller that feeds a hand-built partial observation (F-11-03, Low).
- Unchanged fields are omitted rather than reported as zero, which is the intended "only real changes" behaviour.

No phantom currency movement found.
