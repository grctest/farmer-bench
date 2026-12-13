# Stage 9 - Profit, invariants and repeatability

Verdict: **Not verifiable** for economics/repeatability (source-only; no fixed-seed run).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Balanced ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | Pass |
| Invariants post-invoke | `src/farmbench/runner/dispatcher.ts` -> `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Premium and margin post once | `open_option` single posting; `settle_option` `status` guard | source-verified | Pass |
| NAV includes margin once | `src/farmbench/engine/scoring.ts#collectRawSums` (`futuresMarginAssetCents`) | source-verified | Pass |
| NAV includes open option value/liability | missing (`OP-1`) | source-verified | **Fail** |
| Second-year persistence | positions, marks, margin are persisted | source-only | Not verified |
| 365-day terminal state | no run | - | Not verified |
| Economics | no run | - | Not established |

## Economics

Source-derived: premium is intrinsic + sqrt-of-time value floored at the catalog percentage, times a standing factor within ±10%; long pays it and short receives it while posting 20% maintenance margin. Since a long cannot close at the mark, its expected value can only be realised through exercise or expiry. Whether a season profits is not established.

## Repeatability

Positions expire within the year and a new position can be opened the same or next day. No runtime repeat was executed.
