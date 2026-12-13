# Verification

Run: unattended source-only audit under `prompt_results/_rerun/RULES.md`.

## Verified from source

- `standingRating` derives a `good|watch|poor` band from the farm's cash, debt and
  operating line (`engine/advisories.ts:38-51`).
- `advisorAdvice` has a live caller in `get_advice` (`tools/registry/info-advice.ts:378-390`)
  and uses `STANDING_WEIGHT` only in the qualifier text (`engine/advisories.ts:53-91`).
- `get_standing` returns the farm band plus reputation/community reports
  (`tools/registry/observe.ts:1413-1436`).
- `AdviceObservation` omits `truth` (`engine/info-network.ts:419-432`), and the
  `pendingAdvice` projection omits `groundedValue` (`engine/observe.ts:3509-3524`), while
  `groundedValue` is persisted in state (`engine/market-advice.ts:121-122`, `350-353`).
- `reputationPriceMultiplier` is a live settlement input (`engine/reputation.ts:109-112`;
  `engine/market-sale-paths.ts:621`; `engine/buyer-standing.ts:87`, `144-147`).

## Not verified

- **Runtime behavior: not re-probed.** No dispatcher probe or season was run (batch rules
  forbid runtime probes and the full check chain), and no model provider was invoked.
  Claims about what a band change would alter are derived from the call graph above.
- No 365-day season was played; the display-only conclusion is a structural argument (no
  consumer of `standingWeight` outside the payload).

## Environment

- No I/O (EIO) errors were encountered on the paths read.
- Commands used: file reads and source scans only.
