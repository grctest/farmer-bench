# Stage: Profit, invariants and repeatability

Verdict: **Partially functional**

Block state is invariant-checked and persists, but the scored year has no apple revenue.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| block fields validated | `invariants-extra.ts#assertCropAnimalCareState` (421, 485-505) | Settled | source-verified |
| invariant pass runs | `invariants.ts` (131) | Settled | source-verified |
| persisted in FarmState fields | `state/field-state.ts` (228) | Settled | source-verified |
| payable asset in NAV | `scoring.ts#computeNav` (584-592); `FORCED_LIQUIDATION_HAIRCUTS` structures 0.5 (801) | Settled | source-verified |
| second-year persistence | block record survives ticks; prune/thin/harvest keyed by yearIndex | Settled | source-verified |

Trace: the invariant pass rejects a bad crop id, training system, day outside 1..365, crop load outside 0..100, more than four yield records or a score outside 0..1, so a malformed orchard cannot reach settlement. Technical support: all synchronous tools exist and mutate persisted state; the multi-year bearing gate is honest. Economic support inside the fixed 365-day run: none for apple, because bearing needs 4 years; the only in-horizon plays are hold-for-NAV (no P&L, but the structure wears 0.5 condition/month, so NAV declines) or establish-then-remove (cash returns the worn resale, so a round trip loses the accumulated wear - see CH-06 in the cherry-orchard audit). Per-acre gross realizable value at bearing is 900,000c against 1,800,000c establishment (about 2.00 bearing-years of gross revenue), and prune/thin add 24,000/32,000c/ac per year. A second year cannot be executed here and no seed was run, so profitability is not inferred; runtime is not re-probed.
