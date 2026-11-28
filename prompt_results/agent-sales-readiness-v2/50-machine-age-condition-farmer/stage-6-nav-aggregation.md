# Stage 6 — NAV aggregation

`collectRawSums` consumes the live resale field, so a bad condition write reaches scored NAV immediately.

**Verified `[SV]`.** `engine/scoring.ts:549-552` sums `machine.resaleValueCents` into the machinery bucket; `assembleNav` at `:753` folds it into both NAV bases. There is no purchase-cost fallback in the machinery bucket, so the field written by `withRecomputedResale` is authoritative.

**Runtime `[RP]`.** The seed-1 repair probe showed a −1,332,692c field change, which necessarily flows into the machinery bucket; the tool's +129,808c readout therefore disagrees with scoring.

**Validity boundary `[SV]`.** `evaluateValidityGates` (`validity/gates.ts:190`) evaluates publication evidence (V1–V10) and has no machine-valuation verifier. The prompt's suspected "age/condition helpers gated advisory-only by validity" is not present in current source — marked resolved, not a finding.
