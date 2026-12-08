# Stage 5 — Profit

Does a blight year settle a worse price once, with a fixed-seed counterfactual
showing the protected field earns more?

## Evidence matrix

| Capability | Status | Source | Evidence class |
| --- | --- | --- | --- |
| Grade discount reaches lot/sale value | Yes | `src/farmbench/engine/crop-quality.ts:23`, `crop-completion-harvest.ts:1394-1409` | source-verified |
| One-shot settlement (no double count) | Yes | harvest stamps lot grade once; Night shrink uses storability | source-verified |
| Fixed-seed protected-vs-unprotected counterfactual harness | Not found for this lens (generic lens harness exists at `src/farmbench/runner/lifecycle-drivers-environmental.ts:1611`; no potato-blight lens registered) | repo-wide | source-verified (absence) |
| Runtime-probed economic comparison | Not run | fixed evidence setup | not re-probed |

## Per-stage trace

- **Tool/schema:** `sell_spot` / harvest settlement.
- **Registration/availability:** market tools registered.
- **Handler:** market-system sale and harvest grade stamping.
- **Engine mutation:** lot `grade`, `valueCents`.
- **Scheduler/Night caller:** market-system Night shrink.
- **Persisted state/invariants:** lot value non-negative.
- **Observation/alert:** market quotes.
- **Ledger/NAV:** sale posting and `computeNav`.
- **Source symbol:** `potatoBlightTimingAdjustment`
  (`src/farmbench/engine/crop-quality.ts:1996`) → `GRADE_DISCOUNTS`.
- **Evidence class:** source-verified for the path; economics not re-probed.

## Assessment

The *path* from blight to worse price exists. The *claim* that a protected field
earns more cannot be settled without running two fixed-seed seasons, which was
not authorized here. Source arithmetic can show a grade discount is applied, but
cannot prove a dispatcher path succeeds or that protection nets a profit after
spray cost. Verdict: not verifiable. Recorded as FB-PLB-03 (Low).
